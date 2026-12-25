import mongoose from "mongoose";
import Order from "../models/Order.js";
import OrderNotification from "../models/OrderNotification.js";
import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import { hasAdminPermission } from "../utils/adminSecurity.js";
import {
  quote,
  placeOrder,
  changeOrderStatus,
  publicOrder,
} from "../utils/perfumeCheckout.js";
import {
  normalizeCheckout,
  fail,
  transitions,
} from "../utils/checkoutRules.js";

const statuses = Object.keys(transitions);

const BUSINESS_TIME_ZONE = process.env.BUSINESS_TIME_ZONE || "Asia/Karachi";

const orderFilterStatuses = {
  pending: ["placed", "confirmed"],
  preparing: ["preparing", "out_for_delivery"],
  delivered: ["delivered"],
  cancelled: ["cancelled"],
};

const datePartsInTimeZone = (date, timeZone) =>
  Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(date)
      .filter(({ type }) => type !== "literal")
      .map(({ type, value }) => [type, Number(value)]),
  );

const timeZoneOffsetMinutes = (date, timeZone) => {
  const offset =
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "longOffset",
    })
      .formatToParts(date)
      .find(({ type }) => type === "timeZoneName")?.value || "GMT";

  const match = offset.match(/^GMT([+-])(\d{1,2})(?::?(\d{2}))?$/);

  if (!match) return 0;

  const minutes = Number(match[2]) * 60 + Number(match[3] || 0);

  return match[1] === "+" ? minutes : -minutes;
};

const zonedMidnight = ({ year, month, day }, timeZone) => {
  const utcMidnight = new Date(Date.UTC(year, month - 1, day));

  return new Date(
    utcMidnight.getTime() -
      timeZoneOffsetMinutes(utcMidnight, timeZone) * 60 * 1000,
  );
};

const todayRange = () => {
  let timeZone = BUSINESS_TIME_ZONE;
  let parts;

  try {
    parts = datePartsInTimeZone(new Date(), timeZone);
  } catch {
    timeZone = "UTC";
    parts = datePartsInTimeZone(new Date(), timeZone);
  }

  const start = zonedMidnight(parts, timeZone);

  const nextUtcDate = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day + 1),
  );

  const end = zonedMidnight(
    {
      year: nextUtcDate.getUTCFullYear(),
      month: nextUtcDate.getUTCMonth() + 1,
      day: nextUtcDate.getUTCDate(),
    },
    timeZone,
  );

  return { $gte: start, $lt: end };
};

const orderFilter = ({ status, filter = "all" }) => {
  if (status && !statuses.includes(status)) return null;

  if (filter !== "all" && filter !== "today" && !orderFilterStatuses[filter]) {
    return null;
  }

  const query = status ? { orderStatus: status } : {};

  if (filter === "today") {
    query.createdAt = todayRange();
  }

  if (orderFilterStatuses[filter]) {
    query.orderStatus = { $in: orderFilterStatuses[filter] };
  }

  return query;
};

const orderRelations = [
  { path: "user", select: "name email" },
  { path: "assignedRider", select: "name email phone isActive" },
];

const withOrderRelations = (query) => query.populate(orderRelations);

const populateOrderRelations = (order) => order.populate(orderRelations);

const emitOrderEvent = (req, event, order) =>
  req.app
    .get("io")
    ?.to("admin-orders")
    .emit(event, { order: order.toObject() });

const unreadOrderIdsForAdmin = async (adminId) => {
  const notifications = await OrderNotification.find({
    admin: adminId,
    isRead: false,
  })
    .select("order")
    .sort({ createdAt: -1 })
    .lean();

  return notifications
    .map((notification) => notification.order?.toString())
    .filter(Boolean);
};

const orderPayloadWithReadState = (order, unreadSet) => {
  const payload = order.toObject ? order.toObject() : order;

  return {
    ...payload,
    isUnread: unreadSet.has(payload._id.toString()),
  };
};

export const getMyOrders = asyncHandler(async (req, res) => {
  res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }));
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await withOrderRelations(Order.findById(req.params.id));

  if (!order) {
    return res.status(404).json({ message: "Order not found" });
  }

  if (
    String(order.user?._id || order.user || "") !== String(req.user._id) &&
    !hasAdminPermission(req.user, "orders:manage")
  ) {
    return res.status(403).json({
      message: "Insufficient permissions",
    });
  }

  res.json(order);
});

export const getOrders = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const filter = orderFilter(req.query);

  if (!filter) {
    return res.status(400).json({
      message: "Invalid order filter",
    });
  }

  if (
    ![page, limit].every(
      (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0,
    )
  ) {
    return res.status(400).json({
      message: "Invalid pagination",
    });
  }

  const currentPage = Math.max(Number(page), 1);
  const pageSize = Math.min(Math.max(Number(limit), 1), 100);

  const [orders, total, unreadOrderIds] = await Promise.all([
    withOrderRelations(
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip((currentPage - 1) * pageSize)
        .limit(pageSize),
    ),
    Order.countDocuments(filter),
    unreadOrderIdsForAdmin(req.user._id),
  ]);

  const unreadSet = new Set(unreadOrderIds);

  res.json({
    orders: orders.map((order) => orderPayloadWithReadState(order, unreadSet)),
    pagination: {
      page: currentPage,
      limit: pageSize,
      total,
      pages: Math.max(1, Math.ceil(total / pageSize)),
    },
    unreadOrderIds,
    unreadCount: unreadOrderIds.length,
  });
});

export const markOrderRead = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).select("_id");

  if (!order) {
    return res.status(404).json({ message: "Order not found" });
  }

  await OrderNotification.findOneAndUpdate(
    { admin: req.user._id, order: order._id },
    { $set: { isRead: true, readAt: new Date() } },
    { new: true },
  );

  const unreadOrderIds = await unreadOrderIdsForAdmin(req.user._id);

  res.json({
    orderId: order._id,
    unreadOrderIds,
    unreadCount: unreadOrderIds.length,
  });
});

export const quoteCheckout = asyncHandler(async (req, res) => {
  res.json(await quote(normalizeCheckout(req.body), null, req.user._id));
});

export const checkout = asyncHandler(async (req, res) => {
  const result = await placeOrder(
    req.user._id,
    req.body,
    req.get("Idempotency-Key"),
  );

  if (!result.replayed) {
    try {
      const populated = await withOrderRelations(
        Order.findById(result.order._id),
      );

      if (populated) {
        emitOrderEvent(req, "order:created", populated);
      }
    } catch (error) {
      console.error(
        "Order committed; realtime notification failed",
        error.message,
      );
    }
  }

  res.setHeader("Idempotency-Replayed", String(result.replayed));

  res.status(result.replayed ? 200 : 201).json(result.order);
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await changeOrderStatus(req.params.id, req.body);

  try {
    await populateOrderRelations(order);
    emitOrderEvent(req, "order:updated", order);
  } catch (error) {
    console.error("Order updated; realtime notification failed", error.message);
  }

  res.json(publicOrder(order));
});

export const assignRider = asyncHandler(async (req, res) => {
  if (!Object.hasOwn(req.body, "riderId")) {
    fail("Rider selection is required");
  }

  const riderId = req.body.riderId;

  if (riderId) {
    if (!mongoose.isValidObjectId(riderId)) {
      fail("Invalid rider ID");
    }

    if (
      !(await User.exists({
        _id: riderId,
        role: "rider",
        isActive: { $ne: false },
      }))
    ) {
      fail("Active rider not found", 404);
    }
  }

  const order = await Order.findOneAndUpdate(
    {
      _id: req.params.id,
      checkoutVersion: 3,
      paymentReview: { $ne: true },
      $and: [
        { $or: [{ shipmentId: null }, { shipmentStatus: "cancelled" }] },
        {
          $or: [
            { paymentMethod: { $ne: "easypaisa" } },
            { paymentStatus: "paid" },
          ],
        },
      ],
      orderStatus: {
        $in: ["placed", "confirmed", "preparing", "out_for_delivery"],
      },
    },
    {
      $set: {
        assignedRider: riderId || null,
        assignedAt: riderId ? new Date() : null,
      },
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!order) {
    fail("Order is missing, legacy or already closed", 409);
  }

  try {
    await populateOrderRelations(order);
    emitOrderEvent(req, "order:updated", order);
  } catch (error) {
    console.error(
      "Rider assigned; realtime notification failed",
      error.message,
    );
  }

  res.json(order);
});
