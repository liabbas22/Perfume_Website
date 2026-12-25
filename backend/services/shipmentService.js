import mongoose from "mongoose";
import { canFulfill } from "../utils/paymentRules.js";
import Order from "../models/Order.js";
import Shipment from "../models/Shipment.js";
import { transaction, publicOrder } from "../utils/perfumeCheckout.js";
import { checkoutKey, requestHash, fail, objectId } from "../utils/checkoutRules.js";
import { bookingPayload, eventPayload, assertShipmentTransition, publicShipment } from "../utils/shippingRules.js";

async function orderInSession(id, session) {
  if (!objectId(id)) fail("Invalid order reference");
  const order = await Order.findById(id).session(session);
  if (!order) fail("Order not found", 404);
  if (order.checkoutVersion !== 3) fail("Legacy restaurant orders cannot receive courier bookings", 409);
  return order;
}
const reply = (order, shipment) => ({ order: publicOrder(order), shipment: publicShipment(shipment) });
function replayBooking(existing, hash) {
  if (existing.bookingHash !== hash) fail("This booking key belongs to different booking details", 409);
}
export async function recordBooking(orderId, body, actor) {
  const payload = bookingPayload(body), key = checkoutKey(body.actionKey), hash = requestHash(payload);
  try {
    return await transaction(async session => {
      const order = await orderInSession(orderId, session);
      const previous = await Shipment.findOne({ order: orderId, bookingKey: key }).select("+bookingHash").session(session);
      if (previous) {
        replayBooking(previous, hash);
        return reply(order, previous);
      }
      if (!["confirmed", "preparing"].includes(order.orderStatus) || !canFulfill(order) || !["pending", "paid"].includes(order.paymentStatus))
        fail("Confirm the order and verify any online payment before recording a booking", 409);
      if (order.shipmentId && order.shipmentStatus !== "cancelled") fail("This order already has a shipment. Refresh tracking", 409);
      const id = new mongoose.Types.ObjectId();
      const [shipment] = await Shipment.create([{ _id: id, order: order._id, ...payload, status: "booked",
        bookingKey: key, bookingHash: hash,
        events: [{ status: "booked", note: "Courier booking recorded by the store.", recordedAt: new Date(), actor, actionKey: key, actionHash: hash }],
      }], { session });
      order.shipmentId = id;
      order.shipmentStatus = "booked";
      order.assignedRider = null;
      order.assignedAt = null;
      await order.save({ session });
      return reply(order, shipment);
    });
  } catch (error) {
    if (error.code === 11000) {
      const previous = await Shipment.findOne({ order: orderId, bookingKey: key }).select("+bookingHash");
      if (previous) {
        replayBooking(previous, hash);
        return reply(await Order.findById(orderId), previous);
      }
      fail("That courier and tracking number already belong to a booking", 409);
    }
    throw error;
  }
}
export async function recordTrackingEvent(orderId, shipmentId, body, actor) {
  if (!objectId(shipmentId)) fail("Invalid shipment reference");
  const payload = eventPayload(body), key = checkoutKey(body.actionKey), hash = requestHash(payload);
  return transaction(async session => {
    const order = await orderInSession(orderId, session);
    const shipment = await Shipment.findOne({ _id: shipmentId, order: order._id }).session(session);
    if (!shipment) fail("Shipment not found", 404);
    const previous = shipment.events.find(event => event.actionKey === key);
    if (previous) {
      if (previous.actionHash !== hash) fail("This update key belongs to a different tracking update", 409);
      return reply(order, shipment);
    }
    if (String(order.shipmentId) !== shipmentId || order.shipmentStatus !== shipment.status)
      fail("A different shipment is now current; refresh tracking", 409);
    if (shipment.revision !== payload.revision) fail("Tracking changed while this form was open. Refresh and try again", 409);
    if (["cancelled", "delivered"].includes(order.orderStatus)) fail("This order is already closed", 409);
    if (!canFulfill(order) && !["cancelled", "returning", "returned"].includes(payload.status)) fail("Payment requires review before progressing this shipment", 409);
    assertShipmentTransition(shipment.status, payload.status);
    if (shipment.events.length >= 100) fail("Tracking history limit reached; contact store support", 409);
    shipment.status = payload.status;
    shipment.revision += 1;
    shipment.events.push({ status: payload.status, note: payload.note, recordedAt: new Date(), actor, actionKey: key, actionHash: hash });
    order.shipmentStatus = payload.status;
    if (payload.status === "delivered") { order.orderStatus = "delivered"; order.deliveredAt = new Date(); }
    else if (!["booked", "cancelled"].includes(payload.status)) order.orderStatus = "out_for_delivery";
    // Delivery does not confirm COD collection or remittance. Returns never
    // auto-restock, cancel an order, or issue a refund.
    await shipment.save({ session });
    await order.save({ session });
    return reply(order, shipment);
  });
}