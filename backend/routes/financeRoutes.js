import express from "express";
import Order from "../models/Order.js";
import PaymentAttempt from "../models/PaymentAttempt.js";
import ReturnCase from "../models/ReturnCase.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { requirePermission } from "../middleware/permissionMiddleware.js";
import { hasAdminPermission } from "../utils/adminSecurity.js";
import asyncHandler from "../utils/asyncHandler.js";
import { fail, objectId } from "../utils/checkoutRules.js";
import { publicPayment } from "../utils/paymentRules.js";
import { publicReturn, returnWindowDays } from "../utils/returnRules.js";
import { paymentConfig } from "../services/easypaisa.js";
import {
  startPayment,
  reconcilePayment,
  cancelUnstarted,
  resolvePaymentReview,
} from "../services/paymentService.js";
import { createReturn, updateReturn } from "../services/returnService.js";

const router = express.Router();
router.use(protect);
router.get("/options", (_req, res) => {
  let easypaisa = false,
    environment = "";
  try {
    environment = paymentConfig().environment;
    easypaisa = true;
  } catch {
    /* Disabled configuration stays private. */
  }
  res.json({
    easypaisa,
    environment,
    currency: "PKR",
    returnWindowDays: returnWindowDays(),
  });
});
router.use(
  "/:id",
  asyncHandler(async (req, _res, next) => {
    if (!objectId(req.params.id)) fail("Invalid order reference");
    const order = await Order.findById(req.params.id).lean();
    if (
      !order ||
      (String(order.user) !== String(req.user._id) &&
        !hasAdminPermission(req.user, "orders:manage"))
    )
      fail("Order not found", 404);
    req.financeOrder = order;
    next();
  }),
);
router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const order = req.financeOrder;
    const payment = await PaymentAttempt.findOne({ order: order._id });
    const returns = await ReturnCase.find({ order: order._id }).sort({
      createdAt: -1,
    });
    const paidAmount = Number(
      order.paidAmount ||
        (["paid", "refunded"].includes(order.paymentStatus) ? order.total : 0),
    );
    res.json({
      payment: publicPayment(payment),
      returns: returns.map(publicReturn),
      paidAmount,
      refundedAmount: order.refundAmount || 0,
      netReceived: Math.max(
        0,
        Math.round((paidAmount - (order.refundAmount || 0)) * 100) / 100,
      ),
      paymentReview: !!order.paymentReview,
      returnWindowDays: returnWindowDays(),
      deliveredAt: order.deliveredAt || null,
    });
  }),
);
const ownerOnly = (req, _res, next) => {
  if (String(req.financeOrder.user) !== String(req.user._id))
    fail("Only the customer can initiate this payment", 403);
  next();
};
router.post(
  "/:id/payment/start",
  ownerOnly,
  asyncHandler(async (req, res) =>
    res.json(await startPayment(req.params.id, req.user._id, req.body?.mobile)),
  ),
);
router.post(
  "/:id/payment/check",
  asyncHandler(async (req, res) =>
    res.json(await reconcilePayment(req.params.id)),
  ),
);
router.post(
  "/:id/payment/resolve",
  authorize("admin"),
  requirePermission("orders:manage"),
  asyncHandler(async (req, res) =>
    res.json(
      await resolvePaymentReview(
        req.params.id,
        req.user._id,
        req.body?.confirmed,
      ),
    ),
  ),
);
router.post(
  "/:id/payment/cancel",
  ownerOnly,
  asyncHandler(async (req, res) =>
    res.json(await cancelUnstarted(req.params.id, req.user._id)),
  ),
);
router.post(
  "/:id/returns",
  ownerOnly,
  asyncHandler(async (req, res) =>
    res
      .status(201)
      .json(await createReturn(req.params.id, req.user._id, req.body || {})),
  ),
);
router.post(
  "/:id/admin-returns",
  authorize("admin"),
  requirePermission("orders:manage"),
  asyncHandler(async (req, res) =>
    res
      .status(201)
      .json(
        await createReturn(req.params.id, req.user._id, req.body || {}, true),
      ),
  ),
);
router.post(
  "/:id/returns/:returnId",
  authorize("admin"),
  requirePermission("orders:manage"),
  asyncHandler(async (req, res) => {
    if (!objectId(req.params.returnId)) fail("Invalid return reference");
    res.json(
      await updateReturn(
        req.params.id,
        req.params.returnId,
        req.user._id,
        req.body || {},
      ),
    );
  }),
);
router.use((error, _req, res, _next) => {
  if (error.code === 11000)
    return res
      .status(409)
      .json({
        message:
          "This return or refund reference already exists. Refresh to recover its result",
      });
  if (error.statusCode >= 400 && error.statusCode < 500)
    return res.status(error.statusCode).json({ message: error.message });
  console.error("Finance operation failed", error.name || "Error");
  return res
    .status(503)
    .json({
      message:
        "Finance service is temporarily unavailable. Retry the same action to recover its result",
    });
});
export default router;
