import test from "node:test";
import assert from "node:assert/strict";
import EmailJob from "../models/EmailJob.js";
import AccountToken from "../models/AccountToken.js";
import User from "../models/User.js";
import { queueOrderConfirmation } from "../services/emailQueue.js";
import { deliverNext, retryDelay } from "../services/emailWorker.js";
import { encryptMail } from "../services/emailSecurity.js";

test("order queue uses the existing checkout session and a stable per-order job ID", async t => {
  process.env.EMAIL_ENABLED = "true"; process.env.EMAIL_ENCRYPTION_KEY = "ab".repeat(32); process.env.STOREFRONT_URL = "https://shop.example";
  const session = {}, calls = [];
  t.mock.method(User, "findById", () => ({ select: () => ({ session: async value => { assert.equal(value, session); return { email: "u@example.com", name: "User" }; } }) }));
  t.mock.method(EmailJob, "updateOne", async (filter, update, options) => { calls.push(filter._id); assert.equal(options.session, session); assert.ok(update.$setOnInsert); });
  const order = { _id: "a".repeat(24), user: "b".repeat(24), orderNumber: "PF-1", items: [], subtotal: 0, total: 0, deliveryFee: 0 };
  await queueOrderConfirmation(order, session); await queueOrderConfirmation(order, session);
  assert.deepEqual(calls, [`order-${order._id}`, `order-${order._id}`]);
  t.mock.restoreAll(); process.env.EMAIL_ENABLED = "false";
});
for (const outcome of ["sent", "retry", "failed", "expired"]) test(`email worker handles ${outcome} and updates only its owned lease`, async t => {
  process.env.EMAIL_ENCRYPTION_KEY = "ab".repeat(32);
  let claimed, updated, sends = 0;
  t.mock.method(EmailJob, "findOneAndUpdate", (filter, update) => {
    assert.ok(filter.$or.some(row => row.status === "sending" && row.leaseUntil.$lte));
    claimed = update.$set.leaseId;
    return { select: async () => ({ _id: "order-test", leaseId: claimed, attempts: outcome === "failed" ? 8 : 1, deadline: outcome === "expired" ? new Date(0) : null, payload: encryptMail({ to: "u@example.com", text: "Test" }) }) };
  });
  t.mock.method(EmailJob, "updateOne", async (filter, update) => { assert.equal(filter.leaseId, claimed); updated = update; });
  t.mock.method(AccountToken, "exists", async () => false);
  t.mock.method(console, "error", () => {});
  t.after(() => t.mock.restoreAll());
  await deliverNext(async message => { sends += 1; assert.equal(message.to, "u@example.com"); if (["retry", "failed"].includes(outcome)) throw new Error("private SMTP detail"); });
  assert.equal(updated.$set.status, outcome === "retry" ? "pending" : outcome);
  assert.equal(sends, outcome === "expired" ? 0 : 1);
  assert.ok(!JSON.stringify(updated).includes("private SMTP detail"));
  if (outcome === "sent") assert.ok(updated.$unset.payload);
});
test("retry delays increase and are capped", () => { assert.equal(retryDelay(1), 15000); assert.ok(retryDelay(2) > retryDelay(1)); assert.equal(retryDelay(20), 3600000); });