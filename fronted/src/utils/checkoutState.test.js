import {
  cartFingerprint,
  checkoutBody,
  cleanIntents,
  createAttempt,
  definitelyRejected,
  mergeGuestCart,
  readAttempt,
  writeAttempt,
} from "./checkoutState";
import { safeReturnPath } from "../services/storeApi";
const p = "a".repeat(24),
  v = "b".repeat(24);
const line = { productId: p, variantId: v, quantity: 2 };
afterEach(() => {
  sessionStorage.clear();
  jest.restoreAllMocks();
});
test("guest transfer uses maximum quantities, not double counting repeated login", () => {
  expect(mergeGuestCart([line], [line])).toEqual([line]);
  expect(mergeGuestCart([{ ...line, quantity: 3 }], [line])[0].quantity).toBe(
    3,
  );
});
test("intent validation rejects fake catalog IDs and merges duplicate real variants", () => {
  expect(
    cleanIntents([
      { ...line, productId: "mughal" },
      { ...line, quantity: -1 },
    ]),
  ).toEqual([]);
  expect(cleanIntents([line, line])[0].quantity).toBe(4);
});
test("cart fingerprint identifies reordered snapshots without ignoring quantity edits", () => {
  const other = { ...line, variantId: null };
  expect(cartFingerprint([line, other])).toBe(cartFingerprint([other, line]));
  expect(cartFingerprint([line])).not.toBe(
    cartFingerprint([{ ...line, quantity: 3 }]),
  );
});
test("checkout body excludes display price and saved-address metadata", () => {
  const body = checkoutBody([{ ...line, price: 1 }], {
    _id: p,
    label: "Home",
    fullName: " A Customer ",
    city: " Karachi ",
  });
  expect(body.items[0].price).toBeUndefined();
  expect(body.deliveryAddress.fullName).toBe("A Customer");
  expect(body.deliveryAddress._id).toBeUndefined();
  expect(body.paymentMethod).toBe("cash_on_delivery");
});
test("attempt is durable, user scoped and independent of later mutable input", () => {
  const body = {
    ...checkoutBody([line], { city: "Karachi" }),
    expectedTotal: 100,
  };
  const pending = createAttempt(body, [line]);
  writeAttempt(p, pending);
  body.expectedTotal = 200;
  expect(readAttempt(p).body.expectedTotal).toBe(100);
  expect(readAttempt(v)).toBeNull();
  expect(readAttempt(p).key).toBe(pending.key);
});
test("unreadable checkout data and denied persistence fail closed", () => {
  sessionStorage.setItem(`perfume-checkout-v4:${p}`, "bad-json");
  expect(() => readAttempt(p)).toThrow(/order history/);
  expect(() =>
    writeAttempt(
      p,
      {},
      {
        setItem() {
          throw new Error("quota");
        },
      },
    ),
  ).toThrow(/session storage/);
});
test("unknown outcomes remain recoverable; only definitive rejections permit edits", () => {
  expect(definitelyRejected({ status: 409, message: "Stock changed" })).toBe(
    true,
  );
  expect(
    definitelyRejected({
      status: 409,
      message: "This Idempotency-Key already belongs to a different checkout",
    }),
  ).toBe(false);
  for (const status of [undefined, 401, 500, 502, 503])
    expect(definitelyRejected({ status })).toBe(false);
});
test("login return route cannot redirect to an external URL", () => {
  expect(safeReturnPath("/checkout")).toBe("/checkout");
  for (const path of [
    "//example.com",
    "https://example.com",
    "/\\example.com",
    "/sign-in",
    undefined,
  ])
    expect(safeReturnPath(path)).toBe("/account/orders");
});
