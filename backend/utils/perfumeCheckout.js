import PaymentAttempt from "../models/PaymentAttempt.js";
import { paymentConfig } from "../services/easypaisa.js";
import { assertFulfillment } from "./paymentRules.js";
import { queueOrderConfirmation } from "../services/emailQueue.js";
import mongoose from "mongoose";
import ShippingSettings from "../models/ShippingSettings.js";
import { shippingTotals, assertOrderUpdate } from "./shippingRules.js";
import { validatePerfumeCoupon, reservePerfumeCoupon } from "./perfumeCoupons.js";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Order from "../models/Order.js";
import DeliverySettings from "../models/DeliverySettings.js";
import OrderNotification from "../models/OrderNotification.js";
import User from "../models/User.js";
import { hasAdminPermission } from "./adminSecurity.js";
import {
  fail,
  normalizeCheckout,
  checkoutKey,
  requestHash,
  priceLines,
  moneyMinor,
  validateTransition,
} from "./checkoutRules.js";

// Registers Category for populate when this service runs independently.
void Category;

export async function quote(input, session = null, userId = null) {
  if (input.paymentMethod === "easypaisa") paymentConfig();
  const products = await Product.find({
    _id: { $in: input.items.map((item) => item.productId) },
  })
    .session(session)
    .populate({
      path: "category",
      select: "isActive",
      options: { session },
    })
    .lean();

  const items = priceLines(input.items, products);

  const settings = await DeliverySettings.findOne({
    key: "delivery",
  })
    .session(session)
    .lean();

  const shipping = await ShippingSettings.findOne({ key: "courier" }).session(session).lean();
  const priced = { items, ...shippingTotals(items, input.deliveryAddress, shipping, settings, process.env.PERFUME_DELIVERY_CITIES) };
  if (input.couponCode) {
    const { snapshot, discount } = await validatePerfumeCoupon({
      code: input.couponCode, subtotal: priced.subtotal, userId, session,
    });
    priced.coupon = snapshot;
    priced.discount = discount;
    priced.total = (moneyMinor(priced.subtotal) - moneyMinor(discount) + moneyMinor(priced.deliveryFee)) / 100;
  }
  return priced;
}

export async function transaction(work) {
  const session = await mongoose.startSession();

  try {
    return await session.withTransaction(
      () => work(session),
      {
        readConcern: { level: "snapshot" },
        writeConcern: { w: "majority" },
        readPreference: "primary",
      },
    );
  } catch (error) {
    if (error.code === 20 || error.codeName === "IllegalOperation") {
      fail(
        "Checkout requires a MongoDB replica set or sharded cluster with transaction support",
        503,
      );
    }

    throw error;
  } finally {
    await session.endSession();
  }
}

export function publicOrder(order) {
  const result = order.toObject ? order.toObject() : { ...order };

  delete result.checkoutKey;
  delete result.requestHash;

  return result;
}

export function replay(order, hash) {
  if (order.requestHash !== hash) {
    fail(
      "This Idempotency-Key already belongs to a different checkout. Use a new key for a new order",
      409,
    );
  }

  return {
    order: publicOrder(order),
    replayed: true,
  };
}

export function stockMutation(item, restoring = false) {
  const quantity = item.quantity * (restoring ? 1 : -1);

  const filter = {
    _id: item.product,
  };

  const update = {
    $inc: {
      stock: quantity,
      inventoryVersion: 1,
    },
  };

  if (!restoring) {
    Object.assign(filter, {
      status: "active",
      isAvailable: true,
      stock: { $gte: item.quantity },
    });
  }

  if (item.variantId) {
    filter.variants = {
      $elemMatch: {
        _id: item.variantId,
        ...(!restoring
          ? {
              isAvailable: true,
              stock: { $gte: item.quantity },
            }
          : {}),
      },
    };

    update.$inc["variants.$.stock"] = quantity;
  } else {
    filter["variants.0"] = { $exists: false };
  }

  return { filter, update };
}

export async function placeOrder(userId, body, rawKey) {
  const input = normalizeCheckout(body);
  const key = checkoutKey(rawKey);
  const expectedTotal = moneyMinor(body.expectedTotal, "expectedTotal");

  const hash = requestHash({
    ...input,
    expectedTotal,
  });

  const lookup = {
    user: userId,
    checkoutKey: key,
  };

  // Committed retries still succeed after stock or prices change.
  const existing = await Order.findOne(lookup).select("+requestHash");

  if (existing) {
    return replay(existing, hash);
  }

  try {
    return await transaction(async (session) => {
      const previous = await Order.findOne(lookup)
        .select("+requestHash")
        .session(session);

      if (previous) {
        return replay(previous, hash);
      }

      if (input.paymentMethod === "easypaisa") {
        // Serialize reservations across concurrent tabs for the same customer.
        const owner = await User.updateOne({ _id: userId }, { $inc: { __v: 1 } }, { session });
        if (owner.matchedCount !== 1) fail("Account not found", 404);
        const open = await Order.countDocuments({ user: userId, paymentMethod: "easypaisa", orderStatus: "placed", paymentStatus: "pending" }).session(session);
        if (open >= 3) fail("Resolve or cancel an existing unpaid order before reserving another", 409);
      }
      const priced = await quote(input, session, userId);

      if (moneyMinor(priced.total) !== expectedTotal) {
        fail(
          "The total changed. Request a fresh quote and confirm it before checkout",
          409,
        );
      }

      if (input.paymentMethod === "easypaisa" && priced.total <= 0) fail("Choose cash on delivery for a zero-value order");
      if (input.couponCode) {
        await reservePerfumeCoupon({ code: input.couponCode, subtotal: priced.subtotal, userId, session });
      }

      for (const item of priced.items) {
        const { filter, update } = stockMutation(item);

        const result = await Product.updateOne(filter, update, {
          session,
        });

        if (result.modifiedCount !== 1) {
          fail(`Stock changed for ${item.name}. Refresh your cart`, 409);
        }
      }

      const id = new mongoose.Types.ObjectId();

      const [order] = await Order.create(
        [
          {
            _id: id,
            orderNumber: `PF-${id.toString().toUpperCase()}`,
            checkoutVersion: 3,
            user: userId,
            checkoutKey: key,
            requestHash: hash,
            items: priced.items,
            deliveryAddress: input.deliveryAddress,
            paymentMethod: input.paymentMethod,
            subtotal: priced.subtotal,
            discount: priced.discount,
            coupon: priced.coupon || null,
            deliveryFee: priced.deliveryFee,
            shippingQuote: priced.shippingQuote || null,
            total: priced.total,
          },
        ],
        { session },
      );

      if (input.paymentMethod === "easypaisa") {
        const config = paymentConfig();
        await PaymentAttempt.create([{ order: id, user: userId, reference: `EP${id.toString()}`,
          amountMinor: moneyMinor(priced.total), environment: config.environment,
          storeId: config.storeId, accountNum: config.accountNum,
        }], { session });
      }
      const admins = await User.find({
        role: "admin",
        isActive: { $ne: false },
      })
        .select("_id role adminRole permissions")
        .session(session);

      const notifications = admins
        .filter((admin) => hasAdminPermission(admin, "orders:manage"))
        .map((admin) => ({
          admin: admin._id,
          order: order._id,
        }));

      if (notifications.length) {
        await OrderNotification.insertMany(notifications, { session });
      }

      // Store the email job in the SAME transaction as stock and order creation.
      if (input.paymentMethod === "cash_on_delivery") await queueOrderConfirmation(order, session);

      // A newer cart must not be erased by an older checkout retry.
      return {
        order: publicOrder(order),
        replayed: false,
      };
    });
  } catch (error) {
    if (error.code === 11000) {
      const committed = await Order.findOne(lookup).select("+requestHash");

      if (committed) {
        return replay(committed, hash);
      }
    }

    throw error;
  }
}

export async function changeOrderStatus(id, body = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    fail("Invalid order update body");
  }

  return transaction(async (session) => {
    const order = await Order.findById(id).session(session);

    if (!order) {
      fail("Order not found", 404);
    }

    if (order.checkoutVersion !== 3) {
      fail(
        "Legacy restaurant orders are read-only in this phase; reconcile them before migration",
        409,
      );
    }

    const next = body.orderStatus || order.orderStatus;

    assertFulfillment(order, next);
    assertOrderUpdate(order, next);
    validateTransition(order.orderStatus, next);

    if (
      body.paymentStatus !== undefined &&
      body.paymentStatus !== order.paymentStatus &&
      !(
        order.paymentMethod === "cash_on_delivery" &&
        body.paymentStatus === "paid" &&
        next === "delivered" &&
        order.paymentStatus === "pending"
      )
    ) {
      fail("COD payment can only be marked paid at or after delivery", 409);
    }

    if (
      (body.refundStatus !== undefined &&
        body.refundStatus !== "not_required") ||
      (body.refundAmount !== undefined && body.refundAmount !== 0) ||
      body.refundReference
    ) {
      fail("Use the returns panel to manage refunds", 409);
    }

    if (next === "cancelled" && order.orderStatus !== "cancelled") {
      if (order.paymentStatus !== "pending") {
        fail(
          "A collected payment requires the returns/refund workflow",
          409,
        );
      }

      if (
        ![
          "customer_request",
          "duplicate_order",
          "unavailable_items",
          "delivery_issue",
          "payment_issue",
          "other",
        ].includes(body.cancellationReason)
      ) {
        fail("Choose a valid cancellation reason");
      }

      if (
        body.cancellationNote !== undefined &&
        (
          typeof body.cancellationNote !== "string" ||
          body.cancellationNote.length > 500
        )
      ) {
        fail("Cancellation note must be at most 500 characters");
      }

      if (!order.stockRestored) {
        for (const item of order.items) {
          const { filter, update } = stockMutation(item, true);

          const result = await Product.updateOne(filter, update, {
            session,
          });

          if (result.modifiedCount !== 1) {
            fail(
              "Original inventory identity is missing. Resolve this product before cancelling",
              409,
            );
          }
        }

        order.stockRestored = true;
        order.stockRestoredAt = new Date();
      }

      order.cancelledAt = new Date();
      order.cancellationReason = body.cancellationReason;
      order.cancellationNote = body.cancellationNote?.trim() || "";
    }

    if (next === "delivered" && order.orderStatus !== "delivered") order.deliveredAt = new Date();
    order.orderStatus = next;

    if (body.paymentStatus !== undefined) {
      if (body.paymentStatus === "paid" && order.paymentStatus !== "paid") {
        order.paidAmount = order.total; order.paidAt = new Date();
      }
      order.paymentStatus = body.paymentStatus;
    }

    await order.save({ session });

    return order;
  });
}