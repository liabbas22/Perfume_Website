import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import PaymentAttempt from "../models/PaymentAttempt.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import ReturnCase from "../models/ReturnCase.js";
import {
  paymentConfig,
  inquiryVerdict,
  initiateMA,
  walletNumber,
} from "../services/easypaisa.js";
import {
  applyInquiry,
  cancelUnstarted,
  startPayment,
} from "../services/paymentService.js";
import {
  netLineAmounts,
  requestedLines,
  assertCustomerReturn,
  publicReturn,
} from "../utils/returnRules.js";
import {
  canFulfill,
  assertFulfillment,
  publicPayment,
} from "../utils/paymentRules.js";
import { createReturn, updateReturn } from "../services/returnService.js";

const oid = "a".repeat(24),
  uid = "b".repeat(24),
  rid = "c".repeat(24),
  key = "d".repeat(32);
const env = {
  EASYPAISA_ENABLED: "true",
  EASYPAISA_PROTOCOL: "rest_v4_without_rsa",
  EASYPAISA_STORE_ID: "43",
  EASYPAISA_ACCOUNT_NUMBER: "merchant-test",
  EASYPAISA_USERNAME: "test-user",
  EASYPAISA_PASSWORD: "test-only",
};
const config = paymentConfig(env);
const attempt = () => ({
  _id: rid,
  order: oid,
  user: uid,
  reference: `EP${oid}`,
  amountMinor: 125050,
  state: "pending",
  environment: "sandbox",
  storeId: "43",
  accountNum: "merchant-test",
  checkCount: 0,
  save: async () => {},
});
const inquiry = () => ({
  responseCode: "0000",
  orderId: `EP${oid}`,
  storeId: 43,
  accountNum: "merchant-test",
  transactionAmount: "1250.50",
  paymentMode: "MA",
  transactionStatus: "PAID",
});
function fakeSession(t) {
  const session = {
    withTransaction: async (work) => work(),
    endSession: async () => {},
  };
  t.mock.method(mongoose, "startSession", async () => session);
  return session;
}
function setupApply(t, order, payment) {
  fakeSession(t);
  t.mock.method(Order, "findById", () => ({ session: async () => order }));
  t.mock.method(PaymentAttempt, "findOne", () => ({
    select: () => ({ session: async () => payment }),
  }));
}
const orderFixture = () =>
  new Order({
    _id: oid,
    user: uid,
    checkoutVersion: 3,
    orderStatus: "delivered",
    paymentStatus: "paid",
    paymentMethod: "cash_on_delivery",
    deliveredAt: new Date(),
    items: [{ product: rid, name: "Perfume", quantity: 3, price: 10 }],
    subtotal: 30,
    discount: 1,
    deliveryFee: 5,
    total: 34,
    deliveryAddress: {
      fullName: "Test",
      phone: "03000000000",
      line1: "Test road",
      city: "Karachi",
    },
    paidAmount: 34,
  });

test("disabled or mismatched gateway configuration fails closed; no arbitrary credential destination", () => {
  assert.throws(() => paymentConfig({}), /not available/);
  assert.throws(
    () => paymentConfig({ ...env, EASYPAISA_PROTOCOL: "rsa" }),
    /protocol/,
  );
  assert.throws(
    () => paymentConfig({ ...env, EASYPAISA_ENVIRONMENT: "live" }),
    /live URL/,
  );
  for (const url of [
    "https://attacker.invalid/",
    "http://easypay.easypaisa.com.pk/easypay-service/rest/v4/",
    "https://easypay.easypaisa.com.pk/easypay-service/rest/v4/?secret=x",
  ])
    assert.throws(() =>
      paymentConfig({
        ...env,
        EASYPAISA_ENVIRONMENT: "live",
        EASYPAISA_LIVE_BASE_URL: url,
        EASYPAISA_LIVE_APPROVED: "true",
      }),
    );
});
test("wallet validation accepts only a Pakistani mobile account number, never PIN or arbitrary payload", () => {
  assert.equal(walletNumber("03001234567"), "03001234567");
  for (const value of ["1234", "+923001234567", null, {}, "03001234567x"])
    assert.throws(() => walletNumber(value));
});
test("server inquiry verifies identity, exact amount, merchant, payment mode and currency", () => {
  assert.equal(inquiryVerdict(inquiry(), attempt(), config).state, "paid");
  for (const patch of [
    { orderId: "another-order" },
    { storeId: 44 },
    { accountNum: "other" },
    { transactionAmount: "1250.51" },
    { transactionAmount: "1250.501" },
    { transactionAmount: {} },
    { paymentMode: "CC" },
    { currency: "USD" },
  ])
    assert.equal(
      inquiryVerdict({ ...inquiry(), ...patch }, attempt(), config).state,
      "review",
    );
});
test("responseCode success is not payment success; unknown, blocked and reversed do not release stock", () => {
  assert.equal(
    inquiryVerdict({ responseCode: "0000" }, attempt(), config).state,
    "review",
  );
  for (const status of ["BLOCKED", "REVERSED", "NEW_PROVIDER_STATUS"])
    assert.equal(
      inquiryVerdict(
        { ...inquiry(), transactionStatus: status },
        attempt(),
        config,
      ).state,
      "review",
    );
  assert.equal(
    inquiryVerdict(
      { ...inquiry(), transactionStatus: "PENDING" },
      attempt(),
      config,
    ).state,
    "pending",
  );
  assert.equal(
    inquiryVerdict({ responseCode: "0003" }, attempt(), config).state,
    "pending",
  );
  assert.equal(
    inquiryVerdict(
      { responseCode: "0003" },
      { ...attempt(), initiationCode: "0013" },
      config,
    ).state,
    "failed",
  );
  assert.equal(
    inquiryVerdict(
      { responseCode: "0003" },
      { ...attempt(), initiationCode: "0001" },
      config,
    ).state,
    "pending",
  );
  assert.equal(
    inquiryVerdict(
      { ...inquiry(), transactionStatus: "FAILED" },
      attempt(),
      config,
    ).state,
    "failed",
  );
});
test("MA request uses documented endpoint and saved price; timeout and raw errors do not leak credentials", async () => {
  await initiateMA(
    attempt(),
    "03001234567",
    "test@example.test",
    config,
    async (url, options) => {
      assert.equal(
        url.href,
        "https://easypaystg.easypaisa.com.pk/easypay-service/rest/v4/initiate-ma-transaction",
      );
      assert.equal(options.redirect, "error");
      const body = JSON.parse(options.body);
      assert.equal(body.transactionAmount, "1250.50");
      assert.equal(body.transactionType, "MA");
      assert.equal(body.password, undefined);
      assert.equal(
        Buffer.from(options.headers.Credentials, "base64").toString(),
        "test-user:test-only",
      );
      return new Response(JSON.stringify({ responseCode: "0000" }), {
        status: 200,
      });
    },
  );
  await assert.rejects(
    initiateMA(
      attempt(),
      "03001234567",
      "test@example.test",
      config,
      async () => {
        throw new Error("private password test-only");
      },
    ),
    (error) =>
      !error.message.includes("test-only") && /status/.test(error.message),
  );
});
test("public payment and return projections omit merchant credentials and action audit internals", () => {
  const payment = publicPayment(attempt());
  assert.equal(payment.storeId, undefined);
  assert.equal(payment.accountNum, undefined);
  const row = publicReturn({
    _id: rid,
    lines: [],
    amountMinor: 100,
    shippingMinor: 0,
    actionKey: key,
    events: [{ actor: uid }],
  });
  assert.equal(row.actionKey, undefined);
  assert.equal(row.events, undefined);
});
test("unpaid or review online orders cannot be fulfilled, manually cancelled or marked paid through status changes", () => {
  assert.equal(
    canFulfill({ paymentMethod: "easypaisa", paymentStatus: "pending" }),
    false,
  );
  assert.equal(
    canFulfill({
      paymentMethod: "easypaisa",
      paymentStatus: "paid",
      paymentReview: true,
    }),
    false,
  );
  assert.equal(
    canFulfill({ paymentMethod: "cash_on_delivery", paymentStatus: "pending" }),
    true,
  );
  assert.throws(() =>
    assertFulfillment(
      {
        paymentMethod: "easypaisa",
        orderStatus: "placed",
        paymentStatus: "pending",
      },
      "confirmed",
    ),
  );
  assert.throws(() =>
    assertFulfillment(
      {
        paymentMethod: "easypaisa",
        orderStatus: "placed",
        paymentStatus: "pending",
      },
      "cancelled",
    ),
  );
});
test("duplicate paid inquiry preserves one collected payment and does not touch stock", async (t) => {
  const order = {
      _id: oid,
      total: 1250.5,
      paidAmount: 1250.5,
      paidAt: new Date(),
      paymentStatus: "paid",
      orderStatus: "confirmed",
      save: async () => {},
    },
    payment = attempt();
  setupApply(t, order, payment);
  t.mock.method(Product, "updateOne", () =>
    assert.fail("Paid inquiry must not mutate stock"),
  );
  await applyInquiry(oid, "lease", {
    state: "paid",
    status: "PAID",
    issue: "",
  });
  await applyInquiry(oid, "lease", {
    state: "paid",
    status: "PAID",
    issue: "",
  });
  assert.equal(order.paidAmount, 1250.5);
  assert.equal(payment.state, "paid");
});
test("authoritative failure cancels and restores exact inventory only once", async (t) => {
  let restored = 0;
  const order = {
      _id: oid,
      paymentStatus: "pending",
      orderStatus: "placed",
      items: [{ product: rid, variantId: uid, quantity: 2 }],
      save: async () => {},
    },
    payment = attempt();
  setupApply(t, order, payment);
  t.mock.method(Product, "updateOne", async (filter, update) => {
    assert.equal(filter.variants.$elemMatch._id, uid);
    assert.equal(update.$inc["variants.$.stock"], 2);
    restored++;
    return { modifiedCount: 1 };
  });
  await applyInquiry(oid, "lease", { state: "failed", status: "FAILED" });
  await applyInquiry(oid, "lease", { state: "failed", status: "FAILED" });
  assert.equal(restored, 1);
  assert.equal(order.orderStatus, "cancelled");
  assert.equal(order.paymentStatus, "failed");
});
test("late paid notification after stock release records money for refund and never reopens fulfillment", async (t) => {
  const order = {
      _id: oid,
      total: 1250.5,
      orderStatus: "cancelled",
      paymentStatus: "failed",
      stockRestored: true,
      save: async () => {},
    },
    payment = attempt();
  setupApply(t, order, payment);
  await applyInquiry(oid, "lease", { state: "paid", status: "PAID" });
  assert.equal(order.orderStatus, "cancelled");
  assert.equal(order.paymentReview, true);
  assert.equal(order.paidAmount, 1250.5);
  assert.equal(payment.state, "review");
});
test("unknown outcome cannot cancel or release a payment that was already sent", async (t) => {
  fakeSession(t);
  t.mock.method(Order, "findOne", () => ({
    session: async () => ({ _id: oid }),
  }));
  t.mock.method(PaymentAttempt, "findOne", () => ({
    session: async () => attempt(),
  }));
  t.mock.method(Product, "updateOne", () =>
    assert.fail("Unknown payments must retain stock"),
  );
  await assert.rejects(cancelUnstarted(oid, uid), /already been initiated/);
});
test("replaying payment start never dispatches a second debit request", async (t) => {
  for (const [name, value] of Object.entries(env)) {
    const old = process.env[name];
    process.env[name] = value;
    t.after(() => {
      if (old === undefined) delete process.env[name];
      else process.env[name] = old;
    });
  }
  fakeSession(t);
  t.mock.method(User, "findById", () => ({
    select: async () => ({ email: "test@example.test" }),
  }));
  t.mock.method(Order, "findOne", () => ({
    session: async () => ({ _id: oid, orderStatus: "placed" }),
  }));
  t.mock.method(PaymentAttempt, "findOne", () => ({
    select: () => ({ session: async () => attempt() }),
  }));
  t.mock.method(globalThis, "fetch", () => assert.fail("Do not re-initiate"));
  assert.equal((await startPayment(oid, uid, "03001234567")).state, "pending");
});
test("coupon allocation and repeated partial returns conserve every paisa", () => {
  const order = orderFixture();
  assert.deepEqual(netLineAmounts(order), [2900]);
  const first = requestedLines(order, [{ index: 0, quantity: 1 }]);
  const second = requestedLines(
    order,
    [{ index: 0, quantity: 1 }],
    [{ status: "completed", lines: first }],
  );
  const third = requestedLines(
    order,
    [{ index: 0, quantity: 1 }],
    [{ status: "completed", lines: [...first, ...second] }],
  );
  assert.equal(
    first[0].amountMinor + second[0].amountMinor + third[0].amountMinor,
    2900,
  );
  assert.throws(
    () =>
      requestedLines(
        order,
        [{ index: 0, quantity: 2 }],
        [{ status: "approved", lines: [...first, ...second] }],
      ),
    /exceeds/,
  );
  assert.throws(() =>
    requestedLines(order, [
      { index: 0, quantity: 1 },
      { index: 0, quantity: 1 },
    ]),
  );
});
test("customer returns enforce delivery date and window; updatedAt is never a substitute", () => {
  assertCustomerReturn(orderFixture());
  const order = orderFixture();
  order.deliveredAt = null;
  assert.throws(() => assertCustomerReturn(order), /older order/);
  order.deliveredAt = new Date(Date.now() - 100 * 86400000);
  assert.throws(() => assertCustomerReturn(order), /ended/);
});
test("return create owner check prevents access to another customer's order", async (t) => {
  fakeSession(t);
  t.mock.method(Order, "findOne", (filter) => {
    assert.equal(filter.user, uid);
    return { session: async () => null };
  });
  await assert.rejects(
    createReturn(oid, uid, {
      actionKey: key,
      reason: "Wrong product",
      lines: [{ index: 0, quantity: 1 }],
    }),
    /not found/,
  );
});
test("refund completion requires receipt and confirmation; duplicate action never doubles money", async (t) => {
  fakeSession(t);
  const order = orderFixture();
  order.save = async () => {};
  const row = new ReturnCase({
    _id: rid,
    order: oid,
    user: uid,
    kind: "customer_return",
    status: "refund_pending",
    amountMinor: 1000,
    reason: "Test return",
    lines: [{ index: 0, quantity: 1, amountMinor: 1000 }],
    revision: 0,
    actionKey: key,
    actionHash: "hash",
    events: [],
  });
  row.save = async () => {};
  t.mock.method(Order, "findById", () => ({ session: async () => order }));
  t.mock.method(ReturnCase, "findOne", () => ({ session: async () => row }));
  const body = {
    actionKey: key,
    action: "refund_complete",
    revision: 0,
    note: "Refund verified against receipt",
    reference: "REF-123456",
    confirmed: true,
  };
  await assert.rejects(
    updateReturn(oid, rid, uid, { ...body, confirmed: false }),
    /Confirm/,
  );
  await updateReturn(oid, rid, uid, body);
  await updateReturn(oid, rid, uid, body);
  assert.equal(order.refundAmount, 10);
  assert.equal(order.paymentStatus, "paid");
  assert.equal(row.events.length, 1);
  await assert.rejects(
    updateReturn(oid, rid, uid, { ...body, reference: "OTHER-123" }),
    /different update/,
  );
});
test("receipt restocks selected quantities once and stale revision cannot repeat it", async (t) => {
  fakeSession(t);
  const order = orderFixture();
  order.save = async () => {};
  const row = new ReturnCase({
    _id: rid,
    order: oid,
    user: uid,
    kind: "customer_return",
    status: "approved",
    amountMinor: 966,
    reason: "Test",
    lines: [{ index: 0, quantity: 1, amountMinor: 966 }],
    revision: 0,
    actionKey: key,
    actionHash: "h",
    events: [],
  });
  row.save = async () => {};
  t.mock.method(Order, "findById", () => ({ session: async () => order }));
  t.mock.method(ReturnCase, "findOne", () => ({ session: async () => row }));
  let count = 0;
  t.mock.method(Product, "updateOne", async (_filter, update) => {
    count++;
    assert.equal(update.$inc.stock, 1);
    return { modifiedCount: 1 };
  });
  const body = {
    actionKey: key,
    action: "receive",
    revision: 0,
    note: "Sealed and inspected",
    confirmed: true,
    restock: [true],
  };
  await updateReturn(oid, rid, uid, body);
  await updateReturn(oid, rid, uid, body);
  assert.equal(count, 1);
  assert.equal(row.status, "refund_pending");
  await assert.rejects(
    updateReturn(oid, rid, uid, { ...body, actionKey: "e".repeat(32) }),
    /changed/,
  );
});
