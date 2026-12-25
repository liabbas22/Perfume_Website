import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import {
  normalizeItems,
  normalizeCheckout,
  moneyMinor,
  calculateTotals,
  priceLines,
  requestHash,
  checkoutKey,
  validateTransition,
} from "../utils/checkoutRules.js";
import {
  stockMutation,
  replay,
  transaction,
  publicOrder,
  placeOrder,
  changeOrderStatus,
} from "../utils/perfumeCheckout.js";
import { saveInventoryProduct } from "../utils/inventoryProduct.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import Cart from "../models/Cart.js";
const p = "a".repeat(24),
  v = "b".repeat(24),
  user = "c".repeat(24);
const line = { productId: p, variantId: v, quantity: 2 };
const product = () => ({
  _id: p,
  name: "Oud",
  status: "active",
  isAvailable: true,
  category: { isActive: true },
  variants: [
    {
      _id: v,
      name: "Oud",
      size: "30 ml",
      sku: "OUD-30",
      price: 100.25,
      stock: 3,
      isAvailable: true,
    },
  ],
});
const body = () => ({
  items: [line],
  deliveryAddress: {
    fullName: "A Customer",
    phone: "03001234567",
    line1: "Street 1",
    city: "Karachi",
  },
  paymentMethod: "cash_on_delivery",
});
const settings = {
  isDeliveryEnabled: true,
  deliveryFee: 100,
  minimumOrder: 100,
  freeDeliveryAbove: 500,
};

test("duplicate lines merge without silently accepting excessive quantity", () => {
  assert.equal(normalizeItems([line, line])[0].quantity, 4);
  assert.throws(
    () =>
      normalizeItems([
        { ...line, quantity: 60 },
        { ...line, quantity: 60 },
      ]),
    /Combined/,
  );
});
test("cart rejects invalid IDs, decimals, zero and string quantities", () => {
  for (const quantity of [0, -1, 1.1, "2", NaN, Infinity, 100])
    assert.throws(() => normalizeItems([{ ...line, quantity }]));
  assert.throws(() => normalizeItems([{ ...line, productId: {} }]));
  assert.throws(() => normalizeItems([{ ...line, variantId: "default" }]));
  assert.deepEqual(normalizeItems([], true), []);
});
test("checkout strips client prices and normalizes address", () => {
  const input = body();
  input.items[0] = { ...line, price: 1 };
  input.deliveryAddress.city = " Karachi ";
  const result = normalizeCheckout(input);
  assert.equal(result.deliveryAddress.city, "Karachi");
  assert.equal(result.items[0].price, undefined);
});
test("unsupported card, malformed coupon and malformed address are rejected", () => {
  assert.throws(
    () => normalizeCheckout({ ...body(), paymentMethod: "card" }),
    /Only/,
  );
  assert.throws(
    () => normalizeCheckout({ ...body(), couponCode: { $ne: null } }),
    /Coupon/,
  );
  assert.throws(
    () => normalizeCheckout({ ...body(), deliveryAddress: {} }),
    /Invalid/,
  );
});
test("fingerprints are stable across line ordering and change with checkout intent", () => {
  const a = body(),
    b = body();
  a.items = [line, { ...line, variantId: null }];
  b.items = [...a.items].reverse();
  assert.equal(
    requestHash(normalizeCheckout(a)),
    requestHash(normalizeCheckout(b)),
  );
  b.deliveryAddress.city = "Lahore";
  assert.notEqual(
    requestHash(normalizeCheckout(a)),
    requestHash(normalizeCheckout(b)),
  );
});
test("idempotency key bounds reject missing and unsafe header values", () => {
  assert.equal(checkoutKey("01234567-abcd-1234"), "01234567-abcd-1234");
  for (const key of [undefined, "short", " ".repeat(20), "a".repeat(129)])
    assert.throws(() => checkoutKey(key));
});
test("prices come from exact selected variant and include immutable display snapshot", () => {
  const [priced] = priceLines([line], [product()]);
  assert.equal(priced.price, 100.25);
  assert.equal(priced.sku, "OUD-30");
  assert.equal(priced.optionName, "Oud / 30 ml");
});
test("missing/disabled variants, stock and inactive categories block checkout", () => {
  assert.throws(() => priceLines([{ ...line, variantId: null }], [product()]));
  for (const modify of [
    (p) => (p.category.isActive = false),
    (p) => (p.variants[0].stock = 1),
    (p) => (p.variants[0].isAvailable = false),
    (p) => (p.status = "archived"),
    (p) => (p.options = [{ name: "Legacy" }]),
  ]) {
    const sample = product();
    modify(sample);
    assert.throws(() => priceLines([line], [sample]));
  }
});
test("money conversion never accepts NaN, string, negative or third decimal", () => {
  assert.equal(moneyMinor(0.29), 29);
  for (const value of [-1, NaN, Infinity, "100", 1.001])
    assert.throws(() => moneyMinor(value));
});
test("shipping uses integer minor units, allowed city and configured threshold", () => {
  const totals = calculateTotals(
    [{ price: 100.25, quantity: 2 }],
    settings,
    "Karachi",
    "Karachi,Lahore",
  );
  assert.equal(totals.total, 300.5);
  assert.equal(
    calculateTotals(
      [{ price: 250, quantity: 2 }],
      settings,
      "Karachi",
      "Karachi",
    ).deliveryFee,
    0,
  );
  assert.throws(
    () =>
      calculateTotals(
        [{ price: 10, quantity: 1 }],
        settings,
        "Karachi",
        "Karachi",
      ),
    /minimum/,
  );
  assert.throws(
    () => calculateTotals([], settings, "Islamabad", "Karachi"),
    /unavailable/,
  );
  assert.throws(
    () => calculateTotals([], settings, "Karachi", ""),
    /Configure/,
  );
});
test("order state machine disallows backwards moves and restock after dispatch", () => {
  validateTransition("placed", "confirmed");
  validateTransition("confirmed", "cancelled");
  validateTransition("cancelled", "cancelled");
  for (const [from, to] of [
    ["cancelled", "placed"],
    ["delivered", "cancelled"],
    ["out_for_delivery", "cancelled"],
    ["placed", "delivered"],
    ["confirmed", "placed"],
  ])
    assert.throws(() => validateTransition(from, to));
});
test("stock update binds ID, availability and sufficient stock to one variant", () => {
  const mutation = stockMutation({ product: p, variantId: v, quantity: 2 });
  assert.deepEqual(mutation.filter.variants.$elemMatch, {
    _id: v,
    isAvailable: true,
    stock: { $gte: 2 },
  });
  assert.deepEqual(mutation.update.$inc, {
    stock: -2,
    inventoryVersion: 1,
    "variants.$.stock": -2,
  });
});
test("restock restores exact identity even if archived; simple inventory cannot hit variants", () => {
  const restore = stockMutation(
    { product: p, variantId: v, quantity: 2 },
    true,
  );
  assert.deepEqual(restore.filter.variants.$elemMatch, { _id: v });
  assert.equal(restore.update.$inc.stock, 2);
  assert.deepEqual(
    stockMutation({ product: p, quantity: 1 }).filter["variants.0"],
    { $exists: false },
  );
});
test("replay protects ownership of checkout intent and hides internal keys", () => {
  assert.throws(
    () => replay({ requestHash: "old" }, "new"),
    /different checkout/,
  );
  const result = replay(
    { _id: "id", requestHash: "same", checkoutKey: "secret" },
    "same",
  );
  assert.equal(result.replayed, true);
  assert.equal(result.order.requestHash, undefined);
  assert.equal(result.order.checkoutKey, undefined);
  assert.equal(
    publicOrder({ toObject: () => ({ total: 3, checkoutKey: "hidden" }) })
      .total,
    3,
  );
});
test("transaction requests snapshot/majority, forwards session and always closes", async (t) => {
  let closed = false;
  const session = {
    withTransaction: async (work, options) => {
      assert.equal(options.writeConcern.w, "majority");
      assert.equal(options.readConcern.level, "snapshot");
      return work();
    },
    endSession: async () => {
      closed = true;
    },
  };
  t.mock.method(mongoose, "startSession", async () => session);
  assert.equal(
    await transaction((actual) => {
      assert.equal(actual, session);
      return 7;
    }),
    7,
  );
  assert.equal(closed, true);
});
test("unsupported transactions fail closed with no unsafe fallback", async (t) => {
  let closed = false;
  t.mock.method(mongoose, "startSession", async () => ({
    withTransaction: async () => {
      throw Object.assign(new Error("standalone"), { code: 20 });
    },
    endSession: async () => {
      closed = true;
    },
  }));
  await assert.rejects(
    transaction(() => assert.fail("must not run")),
    (error) => error.statusCode === 503,
  );
  assert.equal(closed, true);
});
test("order has partial unique user/key index and variant snapshot schema", async () => {
  const index = Order.schema.indexes().find(([fields]) => fields.checkoutKey);
  assert.equal(index[1].unique, true);
  assert.deepEqual(index[1].partialFilterExpression, {
    checkoutKey: { $type: "string" },
  });
  const doc = new Order({
    user,
    checkoutVersion: 3,
    items: priceLines([line], [product()]),
    deliveryAddress: body().deliveryAddress,
    subtotal: 200.5,
    total: 300.5,
    deliveryFee: 100,
  });
  await doc.validate();
  assert.equal(String(doc.items[0].variantId), v);
});
test("legacy carts can be distinguished from explicitly migrated carts", () => {
  const legacy = Cart.hydrate({
    _id: new mongoose.Types.ObjectId(),
    user,
    items: [],
  });
  assert.equal(legacy.$isDefault("catalogVersion"), true);
  legacy.catalogVersion = 3;
  assert.equal(legacy.$isDefault("catalogVersion"), false);
  assert.equal(
    new Cart({ user, catalogVersion: 3 }).$isDefault("catalogVersion"),
    false,
  );
});
test("stale admin version fails before a database write", async () => {
  const doc = Product.hydrate({ _id: p, inventoryVersion: 2, variants: [] });
  await assert.rejects(
    saveInventoryProduct(doc, 1),
    (error) => error.statusCode === 409,
  );
});
test("existing variants cannot disappear during admin save", async (t) => {
  const doc = Product.hydrate({ _id: p, inventoryVersion: 2, variants: [] });
  t.mock.method(Product, "findById", () => ({
    lean: async () => ({ inventoryVersion: 2, variants: [{ _id: v }] }),
  }));
  await assert.rejects(saveInventoryProduct(doc, 2), /cannot be removed/);
});
test("committed checkout replay does not read current stock or pricing", async (t) => {
  const input = { ...body(), expectedTotal: 300.5 };
  const hash = requestHash({
    ...normalizeCheckout(input),
    expectedTotal: 30050,
  });
  t.mock.method(Order, "findOne", (filter) => {
    assert.equal(filter.user, user);
    return {
      select: async () => ({ _id: "saved", requestHash: hash, total: 300.5 }),
    };
  });
  t.mock.method(Product, "find", () => assert.fail("Replay must not reprice"));
  const result = await placeOrder(user, input, "01234567-abcd-1234");
  assert.equal(result.replayed, true);
  assert.equal(result.order._id, "saved");
});
test("checkout needs a confirmed total and order updates need an object", async () => {
  await assert.rejects(
    placeOrder(user, body(), "01234567-abcd-1234"),
    /expectedTotal/,
  );
  await assert.rejects(
    changeOrderStatus(p, null),
    (error) => error.statusCode === 400,
  );
});
test("admin atomic save includes version guard and rejects a lost race", async (t) => {
  const doc = Product.hydrate({
    _id: p,
    name: "Oud",
    slug: "oud",
    category: user,
    price: 100,
    stock: 3,
    inventoryVersion: 2,
    variants: [],
  });
  t.mock.method(Product, "findById", () => ({
    lean: async () => ({ inventoryVersion: 2, variants: [] }),
  }));
  t.mock.method(Product, "findOneAndUpdate", async (filter, update) => {
    assert.equal(filter.inventoryVersion, 2);
    assert.equal(update.$inc.inventoryVersion, 1);
    assert.equal(update.$set.stock, 3);
    assert.equal(update.$set._id, undefined);
    return null;
  });
  await assert.rejects(saveInventoryProduct(doc, 2), /while saving/);
});
