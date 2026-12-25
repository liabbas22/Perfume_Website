import { createHmac } from "node:crypto";
import RecoveryRate from "../models/RecoveryRate.js";
import { normalizeEmail } from "../services/emailSecurity.js";

export async function takeQuota(scope, identifier, limit, now = Date.now()) {
  const windowMs = 15 * 60 * 1000, window = Math.floor(now / windowMs);
  const id = createHmac("sha256", process.env.JWT_SECRET).update(`${scope}:${identifier}:${window}`).digest("hex");
  const update = { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 2) * windowMs) } };
  let row;
  try { row = await RecoveryRate.findOneAndUpdate({ _id: id }, update, { upsert: true, new: true }); }
  catch (error) {
    if (error.code !== 11000) throw error;
    row = await RecoveryRate.findOneAndUpdate({ _id: id }, { $inc: { count: 1 } }, { new: true });
  }
  return !!row && row.count <= limit;
}
export const recoveryLimit = mode => async (req, res, next) => {
  try {
    res.set("Cache-Control", "no-store");
    const ipAllowed = await takeQuota(`${mode}:ip`, req.ip || "unknown", mode === "consume" ? 30 : 20);
    const email = normalizeEmail(req.user?.email || req.body?.email);
    const emailAllowed = !email || await takeQuota(`${mode}:email`, email.slice(0, 254), 3);
    if (!ipAllowed || !emailAllowed) {
      res.set("Retry-After", "900");
      return res.status(429).json({ message: "Too many attempts. Please try again in 15 minutes." });
    }
    next();
  } catch {
    res.status(503).json({ message: "Account service is temporarily unavailable. Please try again later." });
  }
};