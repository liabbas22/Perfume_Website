export const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
const money = value => new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR" }).format(Number(value || 0));
function message(to, subject, text, url) {
  return { to, subject, text, html: `<div style="font-family:Arial,sans-serif;max-width:640px;margin:auto;line-height:1.7"><h2>${escapeHtml(subject)}</h2><div style="white-space:pre-wrap">${escapeHtml(text)}</div>${url ? `<p><a href="${escapeHtml(url)}">Open secure link</a></p>` : ""}</div>` };
}
export function actionEmail({ email, name, purpose, url }) {
  const reset = purpose === "reset";
  return message(email, reset ? "Reset your password" : "Verify your email address",
    `Hello ${name},\n\n${reset ? "Use this link to choose a new password. It expires in 30 minutes." : "Confirm your email address using this link. It expires in 24 hours."}\n\n${url}\n\nThe link can be used once. If you did not request this, you can ignore this email.`, url);
}
export function orderEmail({ email, name, order, url }) {
  const lines = order.items.map(item => `${item.name}${item.optionName ? ` (${item.optionName})` : ""} × ${item.quantity} — ${money(item.price * item.quantity)}`).join("\n");
  return message(email, `Order received — ${order.orderNumber}`,
    `Hello ${name},\n\nWe have received your order ${order.orderNumber}.\n\n${lines}\n\nSubtotal: ${money(order.subtotal)}\n${Number(order.discount) > 0 ? `Discount${order.coupon?.code ? ` (${order.coupon.code})` : ""}: -${money(order.discount)}\n` : ""}Delivery: ${money(order.deliveryFee)}\nTotal: ${money(order.total)}\nPayment method: ${order.paymentMethod === "easypaisa" ? "Easypaisa (payment verified)" : "Cash on delivery (payment not yet collected)"}.\n\nView your order after signing in:\n${url}\n\nThank you for shopping with us.`, url);
}
export function passwordChangedEmail(email, name) {
  return message(email, "Your password has been changed", `Hello ${name},\n\nYour account password was changed and previous sessions have been signed out. If you did not make this change, use Forgot password to secure your account and contact the store.`);
}