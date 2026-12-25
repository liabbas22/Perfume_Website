import mongoose from "mongoose";

const schema = new mongoose.Schema({
  _id: { type: String },
  kind: { type: String, enum: ["reset", "verify", "order", "password-changed"], required: true },
  payload: { type: String, required: true, select: false },
  actionDigest: { type: String, default: null },
  status: { type: String, enum: ["pending", "sending", "sent", "failed", "expired"], default: "pending" },
  attempts: { type: Number, default: 0 },
  availableAt: { type: Date, default: Date.now },
  leaseUntil: { type: Date, default: null },
  leaseId: { type: String, default: null },
  deadline: { type: Date, default: null },
  sentAt: { type: Date, default: null },
  lastError: { type: String, default: "" },
  purgeAt: { type: Date, default: null },
}, { timestamps: true });
schema.index({ status: 1, availableAt: 1, leaseUntil: 1 });
schema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });
export default mongoose.models.EmailJob || mongoose.model("EmailJob", schema);