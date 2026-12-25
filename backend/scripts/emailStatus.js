import dotenv from "dotenv";
import mongoose from "mongoose";
import EmailJob from "../models/EmailJob.js";
dotenv.config({ quiet: true });
try {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  if (process.argv[2] === "retry") {
    const id = process.argv[3];
    if (!id || !/^(order|changed)-[a-fA-F0-9]{24,64}$/.test(id)) throw new Error("Provide an order-<id> or changed-<digest> job ID");
    const result = await EmailJob.updateOne({ _id: id, status: "failed", kind: { $in: ["order", "password-changed"] } }, {
      $set: { status: "pending", attempts: 0, availableAt: new Date(), lastError: "" }, $unset: { purgeAt: 1 },
    });
    console.log(`Jobs requeued: ${result.modifiedCount}`);
  }
  console.log(await EmailJob.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]));
  console.log(await EmailJob.find({ status: "failed" }).select("_id kind attempts updatedAt lastError").limit(20).lean());
} catch { console.error("Cannot inspect/retry email queue. Check database access and command arguments."); process.exitCode = 1; }
finally { await mongoose.disconnect(); }