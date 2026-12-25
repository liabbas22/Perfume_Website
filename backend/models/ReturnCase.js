import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    kind: {
      type: String,
      enum: [
        "customer_return",
        "cancel_before_dispatch",
        "courier_return",
        "payment_refund",
      ],
      required: true,
    },
    status: {
      type: String,
      enum: [
        "requested",
        "approved",
        "rejected",
        "refund_pending",
        "completed",
      ],
      default: "requested",
    },
    reason: { type: String, required: true, maxlength: 500 },
    note: { type: String, default: "", maxlength: 500 },
    lines: [
      {
        _id: false,
        index: Number,
        quantity: Number,
        amountMinor: Number,
        restocked: { type: Boolean, default: false },
      },
    ],
    shippingMinor: { type: Number, default: 0 },
    amountMinor: { type: Number, required: true, min: 0 },
    revision: { type: Number, default: 0 },
    actionKey: { type: String, required: true, select: false },
    actionHash: { type: String, required: true, select: false },
    refundReference: { type: String, default: "" },
    refundIdentity: { type: String, select: false },
    receivedAt: Date,
    refundedAt: Date,
    events: [
      {
        _id: false,
        action: String,
        at: Date,
        actor: mongoose.Schema.Types.ObjectId,
        key: String,
        hash: String,
        note: String,
      },
    ],
  },
  { timestamps: true },
);
schema.index({ order: 1, actionKey: 1 }, { unique: true });
schema.index({ refundIdentity: 1 }, { unique: true, sparse: true });
schema.index({ order: 1, createdAt: -1 });
export default mongoose.models.ReturnCase ||
  mongoose.model("ReturnCase", schema);
