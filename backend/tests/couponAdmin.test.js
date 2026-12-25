import test from "node:test";
import assert from "node:assert/strict";
import Coupon from "../models/Coupon.js";
import { createCoupon, updateCoupon, deleteCoupon, validateCouponCode } from "../controllers/couponController.js";

const payload = { code: "WELCOME10", discountType: "percentage", value: 10, minimumOrder: 0,
  usageLimit: 10, perUserLimit: 1, startsAt: "2026-01-01", isActive: true };
async function invoke(handler, body = {}, id = "id") {
  const result = {};
  const res = { status: value => { result.status = value; return res; }, json: value => { result.body = value; } };
  await handler({ body, params: { id }, user: { _id: "u" } }, res, error => { result.error = error; });
  return result;
}
test("admin create rejects excessive percentage, third decimals and fractional usage", async t => {
  t.mock.method(Coupon, "create", () => assert.fail("Invalid coupon must not be saved"));
  for (const changes of [{ value: 101 }, { value: 1.001 }, { minimumOrder: 10.001 }, { usageLimit: 1.2 }, { perUserLimit: -1 }, { expiresAt: "2025-01-01" }]) {
    const result = await invoke(createCoupon, { ...payload, ...changes });
    assert.equal(result.error?.statusCode, 400);
  }
});
test("admin cannot reset usage or rename a code through an edit", async t => {
  t.mock.method(Coupon, "findById", async () => ({ code: "WELCOME10", toObject: () => ({ ...payload, usedCount: 5 }) }));
  t.mock.method(Coupon, "findByIdAndUpdate", async (_id, update) => {
    assert.equal(update.usedCount, undefined); return update;
  });
  assert.equal((await invoke(updateCoupon, { usedCount: 0, value: 20 })).body.value, 20);
  assert.match((await invoke(updateCoupon, { code: "RENAME" })).error.message, /cannot be renamed/);
});
test("delete deactivates without deleting coupon or resetting its history", async t => {
  t.mock.method(Coupon, "findByIdAndDelete", () => assert.fail("Usage history must not be deleted"));
  t.mock.method(Coupon, "findByIdAndUpdate", async (_id, update) => { assert.deepEqual(update, { $set: { isActive: false } }); return payload; });
  assert.match((await invoke(deleteCoupon)).body.message, /history is preserved/);
});
test("legacy validate endpoint refuses client subtotal without a real checkout", async () => {
  const result = await invoke(validateCouponCode, { code: "WELCOME10", subtotal: 1 });
  assert.equal(result.error?.statusCode, 400);
});