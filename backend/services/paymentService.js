import crypto from "node:crypto";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import PaymentAttempt from "../models/PaymentAttempt.js";
import ReturnCase from "../models/ReturnCase.js";
import { transaction, stockMutation } from "../utils/perfumeCheckout.js";
import { fail } from "../utils/checkoutRules.js";
import { publicPayment } from "../utils/paymentRules.js";
import {
  paymentConfig,
  walletNumber,
  initiateMA,
  inquireMA,
  inquiryVerdict,
} from "./easypaisa.js";
import { queueOrderConfirmation } from "./emailQueue.js";

export async function restoreWholeOrder(order, session) {
  if (order.stockRestored) return;
  for (const item of order.items) {
    const { filter, update } = stockMutation(item, true);
    const result = await Product.updateOne(filter, update, { session });
    if (result.modifiedCount !== 1)
      fail(
        "Original inventory identity is missing; store support must reconcile this order",
        409,
      );
  }
  order.stockRestored = true;
  order.stockRestoredAt = new Date();
}
function sameMerchant(attempt, config) {
  if (
    attempt.environment !== config.environment ||
    attempt.storeId !== config.storeId ||
    attempt.accountNum !== config.accountNum
  )
    fail(
      "Payment belongs to a different merchant configuration; store support must reconcile it",
      409,
    );
}
export async function startPayment(orderId, userId, mobile) {
  const config = paymentConfig();
  walletNumber(mobile);
  const user = await User.findById(userId).select("email");
  if (!user?.email) fail("Your account needs a valid email address");
  const claim = await transaction(async (session) => {
    const order = await Order.findOne({ _id: orderId, user: userId }).session(
      session,
    );
    const attempt = await PaymentAttempt.findOne({
      order: orderId,
      user: userId,
    })
      .select("+storeId +accountNum")
      .session(session);
    if (!order || !attempt) fail("Payment not found", 404);
    sameMerchant(attempt, config);
    if (attempt.state !== "not_started") return { attempt, start: false };
    if (
      order.orderStatus !== "placed" ||
      order.paymentStatus !== "pending" ||
      order.stockRestored
    )
      fail("This order cannot start a payment", 409);
    await User.updateOne({ _id: userId }, { $inc: { __v: 1 } }, { session });
    const recent = await PaymentAttempt.countDocuments({
      user: userId,
      startedAt: { $gt: new Date(Date.now() - 3600000) },
    }).session(session);
    if (recent >= 5)
      fail(
        "Too many payment attempts. Wait before requesting another wallet payment",
        429,
      );
    attempt.state = "checking";
    attempt.startedAt = new Date();
    attempt.nextCheckAt = new Date(Date.now() + 120000);
    attempt.issue =
      "Approve the request in Easypaisa. Do not submit another payment";
    await attempt.save({ session });
    // Serializes initiation against cancellation and return actions.
    order.financeVersion = (order.financeVersion || 0) + 1;
    await order.save({ session });
    return { attempt, start: true };
  });
  if (!claim.start) return publicPayment(claim.attempt);
  // No external request inside a retriable MongoDB transaction. Exactly one
  // initiation is dispatched per persisted order, even after a process crash.
  let code = "",
    transactionId = "";
  try {
    const data = await initiateMA(claim.attempt, mobile, user.email, config);
    if (
      String(data.orderId) === claim.attempt.reference &&
      String(data.storeId) === config.storeId
    ) {
      code = /^\d{4}$/.test(data.responseCode) ? data.responseCode : "";
      transactionId = /^[A-Za-z0-9_-]{1,100}$/.test(
        String(data.transactionId || ""),
      )
        ? String(data.transactionId)
        : "";
    }
  } catch {
    /* Unknown outcome: inquiry is the only recovery action. */
  }
  await PaymentAttempt.updateOne(
    { _id: claim.attempt._id, state: { $in: ["checking", "pending"] } },
    {
      $set: {
        initiationCode: code,
        providerTransactionId: transactionId,
        nextCheckAt: new Date(),
        issue:
          "Checking the payment result. Do not pay again until its status is confirmed",
      },
    },
  );
  return reconcilePayment(orderId);
}
export async function applyInquiry(orderId, leaseOwner, verdict) {
  return transaction(async (session) => {
    const attempt = await PaymentAttempt.findOne({
      order: orderId,
      checkOwner: leaseOwner,
    })
      .select("+checkOwner")
      .session(session);
    if (!attempt) return null; // A newer worker owns this check.
    const order = await Order.findById(orderId).session(session);
    if (!order) fail("Order not found", 404);
    const alreadyCollected = Number(order.paidAmount || 0) > 0;
    attempt.lastVerdict = verdict.state;
    attempt.providerStatus = verdict.status || attempt.providerStatus;
    attempt.lastCheckedAt = new Date();
    attempt.checkCount += 1;
    attempt.issue = verdict.issue;
    if (verdict.state === "paid") {
      order.paidAmount = attempt.amountMinor / 100;
      if (!order.paidAt) order.paidAt = new Date();
      if (order.paymentStatus !== "refunded") order.paymentStatus = "paid";
      const fullyRefunded =
        order.paymentStatus === "refunded" &&
        Math.round((order.refundAmount || 0) * 100) >= attempt.amountMinor;
      const unsafe =
        !fullyRefunded &&
        (order.orderStatus === "cancelled" ||
          order.stockRestored ||
          order.paymentReview);
      if (unsafe) {
        attempt.state = "review";
        order.paymentReview = true;
        attempt.issue =
          "Payment received on an order that needs review. Contact the store; do not pay again";
      } else {
        attempt.state = "paid";
        if (fullyRefunded) {
          order.paymentReview = false;
          attempt.issue = "Refund completion recorded by the store";
        }
        if (!alreadyCollected) await queueOrderConfirmation(order, session);
      }
    } else if (verdict.state === "failed" && !alreadyCollected) {
      if (order.orderStatus !== "cancelled" && order.orderStatus !== "placed") {
        attempt.state = "review";
        order.paymentReview = true;
        attempt.issue = "Payment and fulfillment status need store review";
      } else {
        await restoreWholeOrder(order, session);
        order.paymentStatus = "failed";
        order.orderStatus = "cancelled";
        order.cancelledAt ||= new Date();
        order.cancellationReason = "payment_issue";
        attempt.state = "failed";
      }
    } else if (
      verdict.state === "review" ||
      (alreadyCollected && verdict.state === "failed")
    ) {
      attempt.state = "review";
      order.paymentReview = true;
      attempt.issue ||= "Payment needs store reconciliation";
    } else if (
      !["paid", "failed", "cancelled", "review"].includes(attempt.state)
    ) {
      attempt.state = "pending";
    }
    attempt.nextCheckAt = new Date(
      Date.now() +
        (attempt.state === "pending" || attempt.state === "checking"
          ? 60000
          : 3600000),
    );
    attempt.checkLease = new Date(0);
    attempt.checkOwner = "";
    order.financeVersion = (order.financeVersion || 0) + 1;
    await order.save({ session });
    await attempt.save({ session });
    return publicPayment(attempt);
  });
}
export async function reconcilePayment(orderId) {
  const config = paymentConfig();
  const current = await PaymentAttempt.findOne({ order: orderId }).select(
    "+storeId +accountNum",
  );
  if (!current) fail("Payment not found", 404);
  sameMerchant(current, config);
  if (
    !current.startedAt ||
    (current.lastCheckedAt &&
      Date.now() - current.lastCheckedAt.getTime() < 15000)
  )
    return publicPayment(current);
  const owner = crypto.randomUUID();
  const claimed = await PaymentAttempt.findOneAndUpdate(
    { _id: current._id, checkLease: { $lte: new Date() } },
    { $set: { checkOwner: owner, checkLease: new Date(Date.now() + 90000) } },
    { new: true },
  );
  if (!claimed) return publicPayment(current);
  let verdict;
  try {
    verdict = inquiryVerdict(await inquireMA(current, config), current, config);
  } catch {
    verdict = {
      state: "pending",
      issue:
        "Unable to confirm the payment yet. Do not pay again; check status later",
    };
  }
  return (
    (await applyInquiry(orderId, owner, verdict)) || publicPayment(current)
  );
}
export async function cancelUnstarted(
  orderId,
  userId = null,
  onlyExpired = false,
) {
  return transaction(async (session) => {
    const order = await Order.findOne({
      _id: orderId,
      ...(userId ? { user: userId } : {}),
    }).session(session);
    const attempt = await PaymentAttempt.findOne({ order: orderId }).session(
      session,
    );
    if (!order || !attempt) fail("Payment not found", 404);
    if (attempt.state === "cancelled") return publicPayment(attempt);
    if (attempt.state !== "not_started")
      fail(
        "Payment has already been initiated. Check its status instead of cancelling",
        409,
      );
    if (onlyExpired && Date.now() - attempt.createdAt.getTime() < 1800000)
      return publicPayment(attempt);
    await restoreWholeOrder(order, session);
    attempt.state = "cancelled";
    attempt.issue = "Payment was not started; the order has been cancelled";
    order.orderStatus = "cancelled";
    order.cancelledAt = new Date();
    order.cancellationReason = "payment_issue";
    order.paymentStatus = "failed";
    await order.save({ session });
    await attempt.save({ session });
    return publicPayment(attempt);
  });
}
export async function resolvePaymentReview(orderId, actor, confirmed) {
  if (confirmed !== true)
    fail("Confirm you reviewed the merchant payment record");
  await reconcilePayment(orderId);
  return transaction(async (session) => {
    const order = await Order.findById(orderId).session(session);
    const payment = await PaymentAttempt.findOne({ order: orderId }).session(
      session,
    );
    if (!order || !payment) fail("Payment not found", 404);
    if (!order.paymentReview) return publicPayment(payment);
    if (
      payment.lastVerdict !== "paid" ||
      !payment.lastCheckedAt ||
      Date.now() - payment.lastCheckedAt.getTime() > 60000 ||
      order.paymentStatus !== "paid" ||
      order.orderStatus === "cancelled" ||
      order.stockRestored
    )
      fail(
        "Only a recently verified paid order with reserved inventory can resume fulfillment",
        409,
      );
    if (
      await ReturnCase.exists({
        order: orderId,
        status: { $nin: ["rejected", "completed"] },
      }).session(session)
    )
      fail("Complete the open return first", 409);
    if (payment.reviewResolutions.length >= 20)
      fail("Payment review history limit reached", 409);
    order.paymentReview = false;
    order.financeVersion = (order.financeVersion || 0) + 1;
    payment.state = "paid";
    payment.issue = "Payment verified; store review completed";
    payment.reviewResolutions.push({ actor, at: new Date() });
    await queueOrderConfirmation(order, session);
    await order.save({ session });
    await payment.save({ session });
    return publicPayment(payment);
  });
}
export function startPaymentWorker() {
  if (process.env.EASYPAISA_ENABLED !== "true") return;
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      const expired = await PaymentAttempt.find({
        state: "not_started",
        createdAt: { $lt: new Date(Date.now() - 1800000) },
      })
        .limit(20)
        .select("order")
        .lean();
      for (const row of expired) {
        try {
          await cancelUnstarted(row.order, null, true);
        } catch {
          console.error("Payment reservation needs review", String(row.order));
        }
      }
      const due = await PaymentAttempt.find({
        startedAt: { $exists: true },
        nextCheckAt: { $lte: new Date() },
        checkLease: { $lte: new Date() },
        $or: [
          { state: { $in: ["checking", "pending", "review"] } },
          {
            state: { $in: ["paid", "failed"] },
            createdAt: { $gt: new Date(Date.now() - 7 * 86400000) },
          },
        ],
      })
        .sort({ nextCheckAt: 1 })
        .limit(10)
        .select("order")
        .lean();
      for (const row of due) {
        try {
          await reconcilePayment(row.order);
        } catch {
          console.error(
            "Payment reconciliation needs review",
            String(row.order),
          );
        }
      }
    } catch {
      console.error("Payment worker could not read its queue");
    } finally {
      running = false;
    }
  };
  const timer = setInterval(tick, 30000);
  timer.unref();
  void tick();
}
