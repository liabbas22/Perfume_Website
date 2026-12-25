import { fail } from "./checkoutRules.js";
export const online = order => order.paymentMethod === "easypaisa";
export const canFulfill = order => !order.paymentReview && (!online(order) || order.paymentStatus === "paid");
export function assertFulfillment(order, next) {
  if (next !== order.orderStatus && next !== "cancelled" && !canFulfill(order)) fail("Easypaisa payment must be verified before fulfillment", 409);
  if (online(order) && next === "cancelled" && order.orderStatus !== "cancelled") fail("Use the payment cancellation or return/refund workflow", 409);
}
export function publicPayment(attempt) {
  if (!attempt) return null;
  return { reference: attempt.reference, state: attempt.state, amount: attempt.amountMinor / 100,
    currency: attempt.currency, environment: attempt.environment, issue: attempt.issue,
    lastCheckedAt: attempt.lastCheckedAt || null, providerStatus: attempt.providerStatus,
    canStart: attempt.state === "not_started" };
}