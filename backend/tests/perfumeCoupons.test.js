import test from "node:test";
import assert from "node:assert/strict";
import ShippingSettings from "../models/ShippingSettings.js";
import Coupon from "../models/Coupon.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import DeliverySettings from "../models/DeliverySettings.js";
import { normalizeCheckout, requestHash } from "../utils/checkoutRules.js";
import { perfumeCouponDiscount } from "../utils/perfumeCouponRules.js";
import {
  validatePerfumeCoupon,
  reservePerfumeCoupon,
} from "../utils/perfumeCoupons.js";
import { quote, placeOrder } from "../utils/perfumeCheckout.js";
import { orderEmail } from "../services/emailTemplates.js";

const now = new Date("2026-10-01T10:00:00Z");
const coupon = (changes) => ({
  _id: "d".repeat(24),
  code: "WELCOME10",
  isActive: true,
  discountType: "percentage",
  value: 10,
  minimumOrder: 100,
  maxDiscount: null,
  startsAt: new Date(0),
  expiresAt: null,
  usageLimit: 0,
  perUserLimit: 1,
  usedCount: 0,
  ...changes,
});
const body = (changes) => ({
  items: [{ productId: "a".repeat(24), quantity: 1 }],
  deliveryAddress: {
    fullName: "Customer",
    phone: "03001234567",
    line1: "Street 1",
    city: "Karachi",
  },
  paymentMethod: "cash_on_delivery",
  ...changes,
});
test("percentage rounds to paisa and caps; fixed coupons cannot discount shipping", () => {
  assert.equal(
    perfumeCouponDiscount(coupon({ value: 12.5 }), 100.04, 0, now),
    12.51,
  );
  assert.equal(
    perfumeCouponDiscount(coupon({ maxDiscount: 15 }), 1000, 0, now),
    15,
  );
  assert.equal(
    perfumeCouponDiscount(
      coupon({ discountType: "fixed", value: 500 }),
      100,
      0,
      now,
    ),
    100,
  );
});
test("minimum is inclusive and expiry exclusive at the exact boundary", () => {
  assert.equal(
    perfumeCouponDiscount(coupon({ startsAt: now }), 100, 0, now),
    10,
  );
  assert.throws(
    () => perfumeCouponDiscount(coupon(), 99.99, 0, now),
    /minimum item subtotal/,
  );
  assert.throws(
    () => perfumeCouponDiscount(coupon({ expiresAt: now }), 100, 0, now),
    /expired/,
  );
});
for (const [changes, usage, pattern] of [
  [{ isActive: false }, 0, /inactive/],
  [{ startsAt: new Date("2026-10-02") }, 0, /not active yet/],
  [{ usageLimit: 2, usedCount: 2 }, 0, /usage limit/],
  [{ perUserLimit: 1 }, 1, /allowed number/],
  [{ value: 101 }, 0, /settings/],
  [{ usedCount: 0.1 }, 0, /settings/],
])
  test(`invalid/ineligible coupon: ${JSON.stringify(changes)}`, () => {
    assert.throws(
      () => perfumeCouponDiscount(coupon(changes), 100, usage, now),
      pattern,
    );
  });
test("zero limits mean unlimited; zero-value and malformed amounts fail closed", () => {
  assert.equal(
    perfumeCouponDiscount(
      coupon({ perUserLimit: 0, usedCount: 20 }),
      100,
      20,
      now,
    ),
    10,
  );
  for (const value of [0, -1, 1.001, NaN, Infinity])
    assert.throws(() => perfumeCouponDiscount(coupon({ value }), 100, 0, now));
});
test("normalization preserves old hashes and binds coupon to new checkout intent", () => {
  const old = normalizeCheckout(body());
  assert.deepEqual(normalizeCheckout(body({ couponCode: " " })), old);
  assert.equal(
    normalizeCheckout(body({ couponCode: " welcome10 " })).couponCode,
    "WELCOME10",
  );
  assert.notEqual(
    requestHash(old),
    requestHash(normalizeCheckout(body({ couponCode: "WELCOME10" }))),
  );
  for (const code of [null, {}, [], 1, "A", "a".repeat(25), "SALE!"])
    assert.throws(() => normalizeCheckout(body({ couponCode: code })));
});
function mockCouponReads(t, sample, total = 0, personal = 0, session = null) {
  t.mock.method(Coupon, "findOne", (filter) => {
    assert.equal(filter.code, "WELCOME10");
    return {
      session: (actual) => {
        assert.equal(actual, session);
        return { lean: async () => ({ ...sample }) };
      },
    };
  });
  t.mock.method(Order, "countDocuments", (filter) => ({
    session: async (actual) => {
      assert.equal(actual, session);
      assert.equal(filter["coupon.code"], "WELCOME10");
      assert.equal(filter.orderStatus, undefined);
      return filter.user ? personal : total;
    },
  }));
}
test("legacy orders cannot bypass total or customer limits", async (t) => {
  mockCouponReads(t, coupon({ usageLimit: 2 }), 2);
  await assert.rejects(
    validatePerfumeCoupon({ code: "WELCOME10", subtotal: 100, userId: "u" }),
    /usage limit/,
  );
  t.mock.restoreAll();
  mockCouponReads(t, coupon(), 1, 1);
  await assert.rejects(
    validatePerfumeCoupon({ code: "WELCOME10", subtotal: 100, userId: "u" }),
    /allowed number/,
  );
});
test("reservation requires a transaction and shares its session with all reads/writes", async (t) => {
  await assert.rejects(reservePerfumeCoupon({}), /active checkout transaction/);
  const session = { inTransaction: () => true };
  mockCouponReads(t, coupon({ usedCount: 2 }), 3, 0, session);
  t.mock.method(Coupon, "updateOne", async (filter, update, options) => {
    assert.equal(options.session, session);
    assert.equal(filter._id, "d".repeat(24));
    assert.equal(filter.isActive, true);
    assert.equal(update.$set.usedCount, 4);
    assert.equal(filter.$and.length, 2);
    return { modifiedCount: 1 };
  });
  await reservePerfumeCoupon({
    code: "WELCOME10",
    subtotal: 100,
    userId: "u",
    session,
  });
});
test("unavailable coupon at final reservation aborts checkout", async (t) => {
  const session = { inTransaction: () => true };
  mockCouponReads(t, coupon(), 0, 0, session);
  t.mock.method(Coupon, "updateOne", async () => ({ modifiedCount: 0 }));
  await assert.rejects(
    reservePerfumeCoupon({
      code: "WELCOME10",
      subtotal: 100,
      userId: "u",
      session,
    }),
    (e) => e.statusCode === 409,
  );
});
test("quote prices catalog items on server, retains delivery and does not reserve usage", async (t) => {
  const previous = process.env.PERFUME_DELIVERY_CITIES;
  process.env.PERFUME_DELIVERY_CITIES = "Karachi";
  t.after(() => {
    if (previous === undefined) delete process.env.PERFUME_DELIVERY_CITIES;
    else process.env.PERFUME_DELIVERY_CITIES = previous;
  });
  mockCouponReads(t, coupon(), 0, 0);
  t.mock.method(Coupon, "updateOne", () =>
    assert.fail("Quote must not reserve coupon"),
  );
  t.mock.method(Product, "find", () => ({
    session: () => ({
      populate: () => ({
        lean: async () => [
          {
            _id: "a".repeat(24),
            name: "Oud",
            price: 200,
            stock: 2,
            variants: [],
            status: "active",
            isAvailable: true,
            category: { isActive: true },
          },
        ],
      }),
    }),
  }));
  t.mock.method(DeliverySettings, "findOne", () => ({
    session: () => ({
      lean: async () => ({
        isDeliveryEnabled: true,
        minimumOrder: 0,
        deliveryFee: 50,
        freeDeliveryAbove: 0,
      }),
    }),
  }));
  const input = normalizeCheckout(
    body({ couponCode: "WELCOME10", subtotal: 1, discount: 199, total: 1 }),
  );
  t.mock.method(ShippingSettings, "findOne", () => ({
    session: () => ({ lean: async () => null }),
  }));
  const priced = await quote(input, null, "u");
  assert.equal(priced.subtotal, 200);
  assert.equal(priced.discount, 20);
  assert.equal(priced.total, 230);
  assert.deepEqual(priced.coupon, {
    code: "WELCOME10",
    discountType: "percentage",
    value: 10,
    discount: 20,
  });
  assert.equal(priced.coupon.usedCount, undefined);
});
test("coupon checkout replay succeeds without checking expiry or spending another use", async (t) => {
  const input = body({ couponCode: "WELCOME10", expectedTotal: 90 });
  const hash = requestHash({
    ...normalizeCheckout(input),
    expectedTotal: 9000,
  });
  t.mock.method(Order, "findOne", () => ({
    select: async () => ({
      requestHash: hash,
      total: 90,
      coupon: { code: "WELCOME10" },
    }),
  }));
  t.mock.method(Coupon, "findOne", () =>
    assert.fail("A committed replay must not validate coupons again"),
  );
  assert.equal(
    (await placeOrder("u", input, "01234567-abcd-1234")).replayed,
    true,
  );
});
test("confirmation email includes coupon discount and escapes display data", () => {
  const email = orderEmail({
    email: "test@example.com",
    name: "<img>",
    url: "https://example.com",
    order: {
      items: [],
      orderNumber: "PF-1",
      subtotal: 100,
      discount: 10,
      coupon: { code: "WELCOME10" },
      deliveryFee: 50,
      total: 140,
    },
  });
  assert.match(email.text, /Discount \(WELCOME10\):/);
  assert.match(email.html, /&lt;img&gt;/);
});
