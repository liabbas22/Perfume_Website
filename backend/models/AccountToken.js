import mongoose from "mongoose";

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, required: true, ref: "User" },
  purpose: { type: String, enum: ["reset", "verify"], required: true },
  digest: { type: String, required: true },
  email: { type: String, required: true },
  tokenVersion: { type: Number, required: true },
  expiresAt: { type: Date, required: true },
}, { timestamps: true });
schema.index({ user: 1, purpose: 1 }, { unique: true });
schema.index({ digest: 1, purpose: 1 }, { unique: true });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export default mongoose.models.AccountToken || mongoose.model("AccountToken", schema);