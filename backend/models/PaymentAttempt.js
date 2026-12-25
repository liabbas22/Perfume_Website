import mongoose from "mongoose";
const schema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  reference: { type: String, required: true, unique: true },
  amountMinor: { type: Number, required: true, min: 1 },
  currency: { type: String, default: "PKR", enum: ["PKR"] },
  state: { type: String, default: "not_started", enum: ["not_started", "checking", "pending", "paid", "failed", "cancelled", "review"] },
  environment: { type: String, required: true, enum: ["sandbox", "live"] },
  storeId: { type: String, required: true, select: false },
  accountNum: { type: String, required: true, select: false },
  startedAt: Date, lastCheckedAt: Date, nextCheckAt: Date,
  initiationCode: { type: String, default: "" },
  providerStatus: { type: String, default: "" },
  lastVerdict: { type: String, default: "" },
  reviewResolutions: [{ _id: false, actor: mongoose.Schema.Types.ObjectId, at: Date }],
  providerTransactionId: { type: String, default: "" },
  issue: { type: String, default: "" },
  checkLease: { type: Date, default: () => new Date(0) },
  checkOwner: { type: String, default: "", select: false },
  checkCount: { type: Number, default: 0 },
}, { timestamps: true });
schema.index({ state: 1, nextCheckAt: 1 });
export default mongoose.models.PaymentAttempt || mongoose.model("PaymentAttempt", schema);