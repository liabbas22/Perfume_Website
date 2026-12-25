import Order from "../models/Order.js";
import Shipment from "../models/Shipment.js";
import ShippingSettings from "../models/ShippingSettings.js";
import asyncHandler from "../utils/asyncHandler.js";
import { hasAdminPermission } from "../utils/adminSecurity.js";
import { fail, objectId } from "../utils/checkoutRules.js";
import { defaultShipping, publicShipment, shippingPayload } from "../utils/shippingRules.js";
import { recordBooking, recordTrackingEvent } from "../services/shipmentService.js";

export const getShippingSettings = asyncHandler(async (_req, res) => {
  res.json(await ShippingSettings.findOne({ key: "courier" }).lean() || defaultShipping());
});
export const updateShippingSettings = asyncHandler(async (req, res) => {
  const payload = shippingPayload(req.body);
  try {
    const settings = await ShippingSettings.findOneAndUpdate(
      { key: "courier", revision: req.body.revision },
      { $set: payload, $inc: { revision: 1 } },
      { new: true, runValidators: true, upsert: req.body.revision === 0 },
    );
    if (!settings) fail("Shipping settings changed. Refresh before saving", 409);
    res.json(settings);
  } catch (error) {
    if (error.code === 11000) fail("Shipping settings changed. Refresh before saving", 409);
    throw error;
  }
});
export const getTracking = asyncHandler(async (req, res) => {
  if (!objectId(req.params.id)) fail("Invalid order reference");
  const order = await Order.findById(req.params.id).lean();
  // Return 404 for another customer's ID, without revealing order existence.
  if (!order || (String(order.user) !== String(req.user._id) && !hasAdminPermission(req.user, "orders:manage"))) fail("Order not found", 404);
  const rows = await Shipment.find({ order: order._id }).sort({ createdAt: -1 }).lean();
  res.json({ orderId: String(order._id), orderNumber: order.orderNumber, orderStatus: order.orderStatus,
    paymentStatus: order.paymentStatus, deliveryFee: order.deliveryFee, shippingQuote: order.shippingQuote || null,
    shipment: publicShipment(rows.find(row => String(row._id) === String(order.shipmentId))),
    previousShipments: rows.filter(row => String(row._id) !== String(order.shipmentId)).map(publicShipment),
  });
});
async function emit(req, order) {
  try {
    const populated = await Order.findById(order._id).populate("user", "name email").populate("assignedRider", "name email phone isActive");
    if (populated) req.app.get("io")?.to("admin-orders").emit("order:updated", { order: populated.toObject() });
  } catch { /* Saved update remains successful if realtime notification fails. */ }
}
export const bookShipment = asyncHandler(async (req, res) => {
  const result = await recordBooking(req.params.id, req.body || {}, req.user._id);
  await emit(req, result.order);
  res.json(result);
});
export const updateTracking = asyncHandler(async (req, res) => {
  const result = await recordTrackingEvent(req.params.id, req.params.shipmentId, req.body || {}, req.user._id);
  await emit(req, result.order);
  res.json(result);
});