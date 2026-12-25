const nextStatuses = {
  placed: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: [],
};
export const orderStatusOptions = (order) => [
  order.orderStatus,
  ...(order.checkoutVersion === 3 && !order.paymentReview && (order.paymentMethod !== "easypaisa" || order.paymentStatus === "paid") && (!order.shipmentStatus || order.shipmentStatus === "cancelled") ? (nextStatuses[order.orderStatus] || []).filter(value => value !== "cancelled" || order.paymentMethod !== "easypaisa") : []),
];
export const paymentStatusOptions = (order) =>
  order.checkoutVersion === 3 &&
  (order.paymentMethod || "cash_on_delivery") === "cash_on_delivery" &&
  order.orderStatus === "delivered" &&
  order.paymentStatus === "pending"
    ? ["pending", "paid"]
    : [order.paymentStatus];