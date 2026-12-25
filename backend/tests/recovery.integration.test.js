import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import User from "../models/User.js";
import AccountToken from "../models/AccountToken.js";
import EmailJob from "../models/EmailJob.js";
import RecoveryRate from "../models/RecoveryRate.js";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Order from "../models/Order.js";
import OrderNotification from "../models/OrderNotification.js";
import DeliverySettings from "../models/DeliverySettings.js";
import { issueEmailAction, consumeEmailAction } from "../services/accountRecovery.js";
import { decryptMail, digestToken } from "../services/emailSecurity.js";
import { placeOrder } from "../utils/perfumeCheckout.js";
import { takeQuota } from "../middleware/recoveryLimit.js";

test("replica-set recovery single-use, expiry, rollback and transactional order email", { skip: !process.env.PHASE5_TEST_MONGO_URI, timeout: 120000 }, async t => {
  const database = `perfume_phase5_test_${randomUUID().replaceAll("-", "")}`;
  const keys = ["EMAIL_ENABLED", "EMAIL_ENCRYPTION_KEY", "STOREFRONT_URL", "JWT_SECRET", "PERFUME_DELIVERY_CITIES"];
  const original = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  Object.assign(process.env, { EMAIL_ENABLED: "true", EMAIL_ENCRYPTION_KEY: "ab".repeat(32), STOREFRONT_URL: "https://shop.example", JWT_SECRET: "integration-only", PERFUME_DELIVERY_CITIES: "Karachi" });
  try {
    await mongoose.connect(process.env.PHASE5_TEST_MONGO_URI, { dbName: database, serverSelectionTimeoutMS: 10000 });
    for (const Model of [User, AccountToken, EmailJob, RecoveryRate, Product, Category, Order, OrderNotification, DeliverySettings]) await Model.createIndexes();
    const user = await User.create({ name: "Test Buyer", email: "test@example.com", password: "original-password" });
    const rawToken = async purpose => {
      const action = await AccountToken.findOne({ user: user._id, purpose });
      const job = await EmailJob.findById(`${purpose}-${action.digest}`).select("+payload");
      return decryptMail(job.payload).text.match(/#token=([a-f0-9]{64})/)[1];
    };
    await t.test("resend invalidates previous link and concurrent reset succeeds exactly once", async () => {
      await issueEmailAction(user.email, "reset"); const old = await rawToken("reset");
      await issueEmailAction(user.email, "reset"); const current = await rawToken("reset");
      await assert.rejects(consumeEmailAction(old, "reset", "new-password-123"));
      const results = await Promise.allSettled([consumeEmailAction(current, "reset", "new-password-123"), consumeEmailAction(current, "reset", "new-password-123")]);
      assert.equal(results.filter(result => result.status === "fulfilled").length, 1);
      const updated = await User.findById(user._id); assert.equal(updated.tokenVersion, 1); assert.ok(await updated.comparePassword("new-password-123"));
    });
    await t.test("verification is single use and expiry is enforced before TTL cleanup", async () => {
      await issueEmailAction(user.email, "verify"); const token = await rawToken("verify");
      await consumeEmailAction(token, "verify"); await assert.rejects(consumeEmailAction(token, "verify"));
      assert.ok((await User.findById(user._id)).emailVerifiedAt);
      await issueEmailAction(user.email, "reset"); const expired = await rawToken("reset");
      await AccountToken.updateOne({ digest: digestToken(expired) }, { $set: { expiresAt: new Date(0) } });
      await assert.rejects(consumeEmailAction(expired, "reset", "other-password-123"));
    });
    await t.test("rate limit remains atomic under simultaneous requests", async () => {
      const results = await Promise.all(Array.from({ length: 10 }, () => takeQuota("integration", user.email, 3)));
      assert.equal(results.filter(Boolean).length, 3);
    });
    await t.test("order retry creates one email; queue failure rolls back order and stock", async () => {
      const category = await Category.create({ name: "Test Perfumes", slug: "test-perfumes" });
      const product = await Product.create({ name: "Test Oud", slug: "test-oud", category: category._id, price: 100, stock: 3, status: "active", isAvailable: true });
      await DeliverySettings.create({ key: "delivery", isDeliveryEnabled: true, deliveryFee: 0, minimumOrder: 0, freeDeliveryAbove: 0 });
      const body = { items: [{ productId: product._id.toString(), quantity: 1 }], deliveryAddress: { fullName: "Test Buyer", phone: "03001234567", line1: "Test Street 1", city: "Karachi" }, paymentMethod: "cash_on_delivery", expectedTotal: 100 };
      const result = await placeOrder(user._id, body, randomUUID());
      const key = randomUUID(); const next = await placeOrder(user._id, body, key); const replay = await placeOrder(user._id, body, key);
      assert.equal(replay.replayed, true); assert.equal(await EmailJob.countDocuments({ _id: `order-${next.order._id}` }), 1);
      assert.equal(await EmailJob.countDocuments({ _id: `order-${result.order._id}` }), 1);
      const before = await Order.countDocuments();
      const originalUpdate = EmailJob.updateOne;
      EmailJob.updateOne = async () => { throw new Error("Simulated queue failure"); };
      try { await assert.rejects(placeOrder(user._id, body, randomUUID()), /Simulated queue failure/); }
      finally { EmailJob.updateOne = originalUpdate; }
      assert.equal(await Order.countDocuments(), before); assert.equal((await Product.findById(product._id)).stock, 1);
    });
  } finally {
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === database && /^perfume_phase5_test_[a-f0-9]{32}$/.test(database)) await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
    for (const key of keys) original[key] === undefined ? delete process.env[key] : process.env[key] = original[key];
  }
});