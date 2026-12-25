import { fail, moneyMinor } from "./checkoutRules.js";

// Work in paisa and integer basis points, including percentage rounding.
export function perfumeCouponDiscount(coupon, subtotal, userUsage = 0, now = new Date()) {
  if (!coupon) fail("This coupon code is not valid.", 422);
  if (!coupon.isActive) fail("This coupon is currently inactive.", 422);
  if (coupon.startsAt && new Date(coupon.startsAt) > now) fail("This coupon is not active yet.", 422);
  if (coupon.expiresAt && new Date(coupon.expiresAt) <= now) fail("This coupon has expired.", 422);
  for (const field of ["usageLimit", "perUserLimit", "usedCount"]) {
    if (!Number.isSafeInteger(coupon[field]) || coupon[field] < 0)
      fail("Coupon settings need an administrator update.", 422);
  }
  if (coupon.usedCount >= Number.MAX_SAFE_INTEGER) fail("Coupon usage capacity reached.", 422);
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit)
    fail("This coupon has reached its usage limit.", 422);
  if (coupon.perUserLimit > 0 && userUsage >= coupon.perUserLimit)
    fail("You have already used this coupon the allowed number of times.", 422);
  const amount = moneyMinor(subtotal);
  if (amount <= 0) fail("Coupon cannot be applied to an empty order.", 422);
  if (amount < moneyMinor(coupon.minimumOrder, "Coupon minimum order"))
    fail(`This coupon requires a minimum item subtotal of Rs. ${coupon.minimumOrder}.`, 422);
  const value = moneyMinor(coupon.value, "Coupon value");
  if (!value || !["percentage", "fixed"].includes(coupon.discountType) ||
      (coupon.discountType === "percentage" && value > 10000))
    fail("Coupon settings need an administrator update.", 422);
  let discount = coupon.discountType === "percentage"
    ? Math.floor((amount * value + 5000) / 10000)
    : value;
  if (coupon.discountType === "percentage" && coupon.maxDiscount != null)
    discount = Math.min(discount, moneyMinor(coupon.maxDiscount, "Coupon maximum discount"));
  discount = Math.min(amount, discount);
  if (discount <= 0) fail("This coupon does not reduce this order total.", 422);
  return discount / 100;
}