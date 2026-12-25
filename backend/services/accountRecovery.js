import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import AccountToken from "../models/AccountToken.js";
import { createToken, digestToken, validToken, validPassword, actionUrl } from "./emailSecurity.js";
import { emailEnabled } from "./emailTransport.js";
import { actionEmail, passwordChangedEmail } from "./emailTemplates.js";
import { queueEmail } from "./emailQueue.js";

const invalid = () => Object.assign(new Error("This link is invalid or expired. Please request a new link."), { statusCode: 400 });
async function inTransaction(work) {
  const session = await mongoose.startSession();
  try { return await session.withTransaction(() => work(session)); }
  finally { await session.endSession(); }
}
export async function issueEmailAction(email, purpose) {
  if (!emailEnabled()) return;
  if (!["reset", "verify"].includes(purpose)) throw new Error("Invalid email action");
  const raw = createToken(), digest = digestToken(raw);
  const expiresAt = new Date(Date.now() + (purpose === "reset" ? 30 * 60 * 1000 : 24 * 60 * 60 * 1000));
  await inTransaction(async session => {
    const user = await User.findOne({ email, isActive: { $ne: false } }).session(session);
    if (!user || (purpose === "verify" && user.emailVerifiedAt)) return;
    await AccountToken.findOneAndUpdate({ user: user._id, purpose }, { $set: {
      digest, email: user.email, tokenVersion: Number(user.tokenVersion || 0), expiresAt,
    } }, { upsert: true, session });
    await queueEmail({ id: `${purpose}-${digest}`, kind: purpose, deadline: expiresAt, actionDigest: digest,
      message: actionEmail({ email: user.email, name: user.name, purpose, url: actionUrl(purpose, raw) }),
    }, session);
  });
}
export async function consumeEmailAction(raw, purpose, password) {
  if (!validToken(raw) || !["reset", "verify"].includes(purpose)) throw invalid();
  if (purpose === "reset" && !validPassword(password)) {
    throw Object.assign(new Error("Use at least 12 characters and no more than 72 UTF-8 bytes."), { statusCode: 400 });
  }
  const passwordHash = purpose === "reset" ? await bcrypt.hash(password, 12) : null;
  return inTransaction(async session => {
    const action = await AccountToken.findOneAndDelete({ digest: digestToken(raw), purpose, expiresAt: { $gt: new Date() } }, { session });
    if (!action) throw invalid();
    const versionFilter = action.tokenVersion === 0 ? { $or: [{ tokenVersion: 0 }, { tokenVersion: { $exists: false } }] } : { tokenVersion: action.tokenVersion };
    const change = purpose === "reset"
      ? { $set: { password: passwordHash, passwordChangedAt: new Date() }, $inc: { tokenVersion: 1 } }
      : { $set: { emailVerifiedAt: new Date() } };
    const user = await User.findOneAndUpdate({ _id: action.user, email: action.email, isActive: { $ne: false }, ...versionFilter }, change, { new: true, session, runValidators: true });
    if (!user) throw invalid();
    if (purpose === "reset") {
      await AccountToken.deleteMany({ user: user._id }, { session });
      if (emailEnabled()) await queueEmail({ id: `changed-${action.digest}`, kind: "password-changed", message: passwordChangedEmail(user.email, user.name) }, session);
    }
    return { id: user._id.toString(), emailVerifiedAt: user.emailVerifiedAt || null };
  });
}