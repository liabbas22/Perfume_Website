import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import AccountToken from "../models/AccountToken.js";
import EmailJob from "../models/EmailJob.js";
import RecoveryRate from "../models/RecoveryRate.js";
import { issueEmailAction, consumeEmailAction } from "../services/accountRecovery.js";
import { digestToken, decryptMail } from "../services/emailSecurity.js";
import { takeQuota } from "../middleware/recoveryLimit.js";
import { forgotPassword, resetPassword } from "../controllers/recoveryController.js";

function setup(t) {
  process.env.EMAIL_ENABLED = "true"; process.env.EMAIL_ENCRYPTION_KEY = "ab".repeat(32); process.env.STOREFRONT_URL = "https://shop.example";
  const session = { withTransaction: async work => work(), endSession: async () => {} };
  t.mock.method(mongoose, "startSession", async () => session);
  t.after(() => { t.mock.restoreAll(); process.env.EMAIL_ENABLED = "false"; });
  return session;
}
const user = { _id: new mongoose.Types.ObjectId(), name: "Buyer", email: "buyer@example.com", tokenVersion: 2 };
test("issue stores a digest, binds version and queues encrypted email in the transaction", async t => {
  const session = setup(t); let saved, job;
  t.mock.method(User, "findOne", () => ({ session: async () => user }));
  t.mock.method(AccountToken, "findOneAndUpdate", async (filter, update, opts) => { saved = update.$set; assert.equal(opts.session, session); assert.equal(filter.purpose, "reset"); });
  t.mock.method(EmailJob, "updateOne", async (filter, update, opts) => { job = update.$setOnInsert; assert.equal(opts.session, session); });
  await issueEmailAction(user.email, "reset");
  const message = decryptMail(job.payload); const raw = message.text.match(/#token=([a-f0-9]{64})/)[1];
  assert.equal(saved.digest, digestToken(raw)); assert.equal(saved.tokenVersion, 2); assert.equal(saved.email, user.email);
  assert.ok(saved.expiresAt > new Date()); assert.ok(saved.expiresAt - Date.now() <= 30 * 60 * 1000);
  assert.equal(job.actionDigest, saved.digest);
});
test("unknown or blocked account creates no token and no email", async t => {
  setup(t); t.mock.method(User, "findOne", filter => { assert.deepEqual(filter.isActive, { $ne: false }); return { session: async () => null }; });
  const save = t.mock.method(AccountToken, "findOneAndUpdate", async () => {});
  await issueEmailAction("unknown@example.com", "reset"); assert.equal(save.mock.callCount(), 0);
});
test("reset atomically consumes unexpired token, hashes once and revokes old sessions", async t => {
  setup(t); const raw = "a".repeat(64); let update;
  t.mock.method(AccountToken, "findOneAndDelete", async filter => {
    assert.equal(filter.digest, digestToken(raw)); assert.equal(filter.purpose, "reset"); assert.ok(filter.expiresAt.$gt instanceof Date);
    return { user: user._id, email: user.email, tokenVersion: 2, digest: filter.digest };
  });
  t.mock.method(User, "findOneAndUpdate", async (filter, change) => {
    assert.equal(filter.tokenVersion, 2); assert.equal(filter.email, user.email); update = change; return user;
  });
  const remove = t.mock.method(AccountToken, "deleteMany", async () => {});
  t.mock.method(EmailJob, "updateOne", async () => {});
  await consumeEmailAction(raw, "reset", "new-secret-password");
  assert.ok(await bcrypt.compare("new-secret-password", update.$set.password));
  assert.equal(update.$inc.tokenVersion, 1); assert.equal(remove.mock.callCount(), 1);
});
test("used/expired token and password-version mismatch fail without success", async t => {
  setup(t);
  t.mock.method(AccountToken, "findOneAndDelete", async () => null);
  await assert.rejects(consumeEmailAction("a".repeat(64), "verify"), /invalid or expired/);
  t.mock.method(AccountToken, "findOneAndDelete", async () => ({ user: user._id, email: user.email, tokenVersion: 2 }));
  t.mock.method(User, "findOneAndUpdate", async () => null);
  await assert.rejects(consumeEmailAction("a".repeat(64), "verify"), /invalid or expired/);
});
test("verification changes verification state without changing the password or role", async t => {
  setup(t);
  t.mock.method(AccountToken, "findOneAndDelete", async () => ({ user: user._id, email: user.email, tokenVersion: 2 }));
  t.mock.method(User, "findOneAndUpdate", async (_filter, change) => { assert.deepEqual(Object.keys(change.$set), ["emailVerifiedAt"]); return user; });
  await consumeEmailAction("a".repeat(64), "verify");
});
test("persistent rate quota hashes identifiers and enforces its limit", async t => {
  process.env.JWT_SECRET = "test-only-rate-secret"; let count = 0;
  t.mock.method(RecoveryRate, "findOneAndUpdate", async (filter, update) => { assert.match(filter._id, /^[a-f0-9]{64}$/); assert.ok(update.$setOnInsert.expiresAt instanceof Date); return { count: ++count }; });
  t.after(() => t.mock.restoreAll());
  assert.equal(await takeQuota("reset", "buyer@example.com", 2), true);
  assert.equal(await takeQuota("reset", "buyer@example.com", 2), true);
  assert.equal(await takeQuota("reset", "buyer@example.com", 2), false);
});
test("forgot-password responses do not disclose account existence", async t => {
  setup(t); let record = null;
  t.mock.method(User, "findOne", () => ({ session: async () => record }));
  t.mock.method(AccountToken, "findOneAndUpdate", async () => {}); t.mock.method(EmailJob, "updateOne", async () => {});
  const response = () => ({ status(code) { this.code = code; return this; }, json(body) { this.body = body; } });
  const unknown = response(), known = response();
  await forgotPassword({ body: { email: "unknown@example.com" } }, unknown);
  record = user; await forgotPassword({ body: { email: user.email } }, known);
  assert.equal(known.code, 202); assert.deepEqual(known.body, unknown.body); assert.ok(!JSON.stringify(known.body).includes("token"));
});
test("reset endpoint handles missing body without leaking internals", async () => {
  const res = { status(code) { this.code = code; return this; }, json(body) { this.body = body; } };
  await resetPassword({}, res); assert.equal(res.code, 400); assert.match(res.body.message, /invalid or expired/);
});