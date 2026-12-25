import mongoose from "mongoose";
const citySchema = new mongoose.Schema(
  {
    city: { type: String, required: true, trim: true, maxlength: 80 },
    isActive: { type: Boolean, default: true },
    deliveryFee: { type: Number, required: true, min: 0 },
    minimumOrder: { type: Number, default: 0, min: 0 },
    freeDeliveryAbove: { type: Number, default: 0, min: 0 },
    minDays: { type: Number, required: true, min: 1, max: 60 },
    maxDays: { type: Number, required: true, min: 1, max: 60 },
  },
  { _id: false },
);
const schema = new mongoose.Schema(
  {
    key: { type: String, default: "courier", unique: true, immutable: true },
    mode: { type: String, enum: ["legacy", "courier"], default: "legacy" },
    isEnabled: { type: Boolean, default: true },
    revision: { type: Number, default: 0, min: 0 },
    cities: { type: [citySchema], default: [] },
  },
  { timestamps: true },
);
export default mongoose.models.ShippingSettings ||
  mongoose.model("ShippingSettings", schema);
