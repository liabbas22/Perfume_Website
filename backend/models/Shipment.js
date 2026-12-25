import mongoose from "mongoose";
const eventSchema = new mongoose.Schema({
  status: { type: String, required: true },
  note: { type: String, default: "", maxlength: 300 },
  recordedAt: { type: Date, required: true },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  actionKey: { type: String, required: true },
  actionHash: { type: String, required: true },
}, { _id: false });
const schema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, index: true },
  mode: { type: String, enum: ["manual"], default: "manual" },
  courier: { type: String, required: true, maxlength: 60 },
  courierKey: { type: String, required: true },
  trackingNumber: { type: String, required: true, maxlength: 80 },
  bookingReference: { type: String, default: "", maxlength: 80 },
  service: { type: String, default: "Standard", maxlength: 60 },
  status: { type: String, required: true, enum: ["booked", "picked_up", "in_transit", "out_for_delivery", "delivery_failed", "delivered", "returning", "returned", "cancelled"] },
  revision: { type: Number, default: 0 },
  bookingKey: { type: String, required: true, select: false },
  bookingHash: { type: String, required: true, select: false },
  events: { type: [eventSchema], default: [] },
}, { timestamps: true });
schema.index({ order: 1, bookingKey: 1 }, { unique: true });
// Never reuse a consignment number, even after cancellation/rebooking.
schema.index({ courierKey: 1, trackingNumber: 1 }, { unique: true });
export default mongoose.models.Shipment || mongoose.model("Shipment", schema);
