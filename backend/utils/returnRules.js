import { fail, moneyMinor } from "./checkoutRules.js";
export function returnWindowDays() {
  const days = Number(process.env.RETURN_WINDOW_DAYS || 14);
  if (!Number.isInteger(days) || days < 1 || days > 90) fail("Return policy configuration needs attention", 503);
  return days;
}
export function publicReturn(row) {
  return { _id: String(row._id), kind: row.kind, status: row.status, reason: row.reason, note: row.note,
    lines: row.lines.map(line => ({ index: line.index, quantity: line.quantity, amount: line.amountMinor / 100, restocked: line.restocked })),
    amount: row.amountMinor / 100, shippingRefund: row.shippingMinor / 100,
    revision: row.revision, createdAt: row.createdAt, receivedAt: row.receivedAt,
    refundedAt: row.refundedAt, refundReference: row.refundReference };
}
export function returnText(value, label = "Reason") {
  if (typeof value !== "string" || value.trim().length < 3 || value.trim().length > 500) fail(`${label} must contain 3–500 characters`);
  return value.trim();
}
// Allocate the original discount exactly once, with integer paisa and stable
// largest remainders. Never recalculate from today's prices or coupon rules.
export function netLineAmounts(order) {
  const gross = order.items.map(item => moneyMinor(item.price) * item.quantity);
  const subtotal = gross.reduce((a, b) => a + b, 0), discount = moneyMinor(order.discount || 0);
  if (subtotal !== moneyMinor(order.subtotal) || discount > subtotal) fail("Order totals need reconciliation before a return", 409);
  if (!subtotal) return gross;
  const allocated = gross.map(value => Number(BigInt(discount) * BigInt(value) / BigInt(subtotal)));
  const ranking = gross.map((value, index) => ({ index, remainder: BigInt(discount) * BigInt(value) % BigInt(subtotal) }))
    .sort((a, b) => a.remainder === b.remainder ? a.index - b.index : a.remainder > b.remainder ? -1 : 1);
  const left = discount - allocated.reduce((a, b) => a + b, 0);
  for (let i = 0; i < left; i++) allocated[ranking[i].index]++;
  return gross.map((value, index) => value - allocated[index]);
}
export function requestedLines(order, input, previous = []) {
  if (!Array.isArray(input) || !input.length || input.length > order.items.length) fail("Select at least one returned item");
  const seen = new Set(), net = netLineAmounts(order);
  const used = new Map();
  for (const row of previous.filter(row => row.status !== "rejected")) for (const line of row.lines) used.set(line.index, (used.get(line.index) || 0) + line.quantity);
  return input.map(line => {
    if (!Number.isInteger(line?.index) || !order.items[line.index] || seen.has(line.index)) fail("Invalid or duplicated return item");
    seen.add(line.index);
    const item = order.items[line.index], consumed = used.get(line.index) || 0;
    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity + consumed > item.quantity) fail("Return quantity exceeds the remaining purchased quantity", 409);
    const prefix = quantity => Number(BigInt(net[line.index]) * BigInt(quantity) / BigInt(item.quantity));
    return { index: line.index, quantity: line.quantity, amountMinor: prefix(consumed + line.quantity) - prefix(consumed), restocked: false };
  }).sort((a, b) => a.index - b.index);
}
export function assertCustomerReturn(order, now = Date.now()) {
  if (order.orderStatus !== "delivered" || order.paymentStatus !== "paid" || order.paymentReview) fail("Returns require a delivered, paid order without an unresolved payment review", 409);
  if (!order.deliveredAt) fail("This older order needs store review because its delivery date was not recorded", 409);
  const elapsed = now - new Date(order.deliveredAt).getTime();
  if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed > returnWindowDays() * 86400000) fail("The online return window has ended. Contact the store for assistance", 409);
}