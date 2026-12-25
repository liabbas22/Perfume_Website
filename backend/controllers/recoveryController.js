import { setTimeout as delay } from "node:timers/promises";
import { randomInt } from "node:crypto";
import { issueEmailAction, consumeEmailAction } from "../services/accountRecovery.js";
import { normalizeEmail, validEmail } from "../services/emailSecurity.js";
import { emailEnabled } from "../services/emailTransport.js";

const generic = "If an active account exists for that email, a reset link will be sent. Please check your inbox and spam folder.";
export async function forgotPassword(req, res) {
  const started = Date.now();
  if (!emailEnabled()) return res.status(503).json({ message: "Email recovery is not configured yet. Please contact the store." });
  const email = normalizeEmail(req.body?.email);
  if (!validEmail(email)) return res.status(400).json({ message: "Enter a valid email address." });
  try { await issueEmailAction(email, "reset"); }
  catch { console.error("Password recovery could not queue an email."); }
  await delay(Math.max(0, 1000 + randomInt(0, 200) - (Date.now() - started)));
  res.status(202).json({ message: generic });
}
export async function resendVerification(req, res) {
  if (!emailEnabled()) return res.status(503).json({ message: "Email verification is not configured yet. Please contact the store." });
  if (req.user.emailVerifiedAt) return res.json({ message: "Your email address is already verified." });
  try {
    await issueEmailAction(req.user.email, "verify");
    res.status(202).json({ message: "Verification email queued. Please check your inbox and spam folder." });
  } catch {
    res.status(503).json({ message: "Unable to send a verification email right now. Please try again later." });
  }
}
async function consume(req, res, purpose) {
  try {
    await consumeEmailAction(req.body?.token, purpose, req.body?.password);
    res.json({ message: purpose === "reset" ? "Password changed. Please sign in with your new password." : "Your email address has been verified." });
  } catch (error) {
    res.status(error.statusCode === 400 ? 400 : 503).json({ message: error.statusCode === 400 ? error.message : "Account service is temporarily unavailable. Please try again." });
  }
}
export const resetPassword = (req, res) => consume(req, res, "reset");
export const verifyEmail = (req, res) => consume(req, res, "verify");