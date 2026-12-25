import Coupon from "../models/Coupon.js";
import Order from "../models/Order.js";
import { fail } from "./checkoutRules.js";
import { perfumeCouponDiscount } from "./perfumeCouponRules.js";

export async function validatePerfumeCoupon({ code, subtotal, userId, session = null }) {
  if (!userId) fail("Sign in to use a coupon.", 401);
  if (typeof code !== "string" || !/^[A-Z0-9_-]{3,24}$/.test(code)) fail("Invalid coupon code.", 422);
  const coupon = await Coupon.findOne({ code }).session(session).lean();
  if (!coupon) fail("This coupon code is not valid.", 422);
  // Includes historical and cancelled orders; never resets previous usage.
  // Sequential operations are required inside a MongoDB transaction.
  const historical = await Order.countDocuments({ "coupon.code": code }).session(session);
  coupon.usedCount = Math.max(coupon.usedCount ?? 0, historical);
  const userUsage = coupon.perUserLimit > 0
    ? await Order.countDocuments({ user: userId, "coupon.code": code }).session(session)
    : 0;
  const discount = perfumeCouponDiscount(coupon, subtotal, userUsage);
  return { coupon, discount, snapshot: {
    code: coupon.code, discountType: coupon.discountType, value: coupon.value, discount,
  } };
}

export async function reservePerfumeCoupon(input) {
  if (!input.session?.inTransaction()) throw new Error("Coupon reservation requires an active checkout transaction");
  const { coupon } = await validatePerfumeCoupon(input);
  const now = new Date();
  const result = await Coupon.updateOne({
    _id: coupon._id, isActive: true,
    $and: [
      { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
      { $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] },
    ],
  }, { $set: { usedCount: coupon.usedCount + 1 } }, { session: input.session });
  if (result.modifiedCount !== 1) fail("This coupon changed. Review your order again.", 409);
  // Every redemption writes this same Coupon document. Concurrent transactions
  // conflict and retry with a fresh snapshot, including per-customer order counts.
  // Order creation, inventory, usage and the Phase 5 email job commit together.
}