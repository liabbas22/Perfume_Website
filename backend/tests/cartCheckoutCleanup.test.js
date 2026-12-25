import test from "node:test";
import assert from "node:assert/strict";
import Cart from "../models/Cart.js";
import Order from "../models/Order.js";
import { clearCheckedOutCart } from "../controllers/cartController.js";
const id = "a".repeat(24), user = "b".repeat(24), product = "c".repeat(24), variant = "d".repeat(24);
const items = [{ product, variantId: variant, quantity: 2 }];
const invoke = body => new Promise((resolve, reject) => clearCheckedOutCart({ user: { _id: user }, body }, { json: resolve }, reject));
const query = value => ({ select: () => ({ lean: async () => value }), lean: async () => value });
test("cleanup requires an order belonging to the authenticated customer", async t => {
  t.mock.method(Order, "findOne", filter => { assert.deepEqual(filter, { _id: id, user, checkoutVersion: 3 }); return query(null); });
  await assert.rejects(invoke({ orderId: id, revision: 3 }), error => error.statusCode === 404);
});
test("unchanged ordered cart is cleared with an atomic revision guard", async t => {
  t.mock.method(Order, "findOne", () => query({ items }));
  t.mock.method(Cart, "findOne", filter => { assert.deepEqual(filter, { user, catalogVersion: 3, __v: 3 }); return query({ _id: "cart-id", items }); });
  t.mock.method(Cart, "updateOne", async (filter, update) => { assert.deepEqual(filter, { _id: "cart-id", user, __v: 3 }); assert.deepEqual(update, { $set: { items: [] }, $inc: { __v: 1 } }); return { modifiedCount: 1 }; });
  assert.deepEqual(await invoke({ orderId: id, revision: 3 }), { cleared: true });
});
test("changed revision does not erase a newer cart", async t => {
  t.mock.method(Order, "findOne", () => query({ items })); t.mock.method(Cart, "findOne", () => query(null));
  t.mock.method(Cart, "updateOne", () => assert.fail("must not write"));
  assert.deepEqual(await invoke({ orderId: id, revision: 3 }), { cleared: false });
});
test("matching revision with different contents is preserved", async t => {
  t.mock.method(Order, "findOne", () => query({ items })); t.mock.method(Cart, "findOne", () => query({ _id: "cart-id", items: [{ ...items[0], quantity: 5 }] }));
  t.mock.method(Cart, "updateOne", () => assert.fail("must not write"));
  assert.deepEqual(await invoke({ orderId: id, revision: 3 }), { cleared: false });
});
test("a write race after the read is reported as unchanged", async t => {
  t.mock.method(Order, "findOne", () => query({ items })); t.mock.method(Cart, "findOne", () => query({ _id: "cart-id", items }));
  t.mock.method(Cart, "updateOne", async () => ({ modifiedCount: 0 }));
  assert.deepEqual(await invoke({ orderId: id, revision: 3 }), { cleared: false });
});
test("cleanup rejects invalid revisions without touching the database", async () => {
  for (const revision of [-1, 1.5, "2", undefined]) await assert.rejects(invoke({ orderId: id, revision }), error => error.statusCode === 400);
});
