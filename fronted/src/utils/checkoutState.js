const ID = /^[a-f\d]{24}$/i;
export const lineKey = (line) => `${line.productId}:${line.variantId || ""}`;
export function cleanIntents(items) {
  if (!Array.isArray(items)) return [];
  const combined = new Map();
  for (const row of items.slice(0, 100)) {
    if (
      !row ||
      !ID.test(String(row.productId)) ||
      (row.variantId != null && !ID.test(String(row.variantId))) ||
      !Number.isSafeInteger(Number(row.quantity)) ||
      Number(row.quantity) < 1
    )
      continue;
    const line = {
      productId: String(row.productId).toLowerCase(),
      variantId: row.variantId ? String(row.variantId).toLowerCase() : null,
      quantity: Math.min(99, Number(row.quantity)),
    };
    line.quantity = Math.min(
      99,
      line.quantity + (combined.get(lineKey(line))?.quantity || 0),
    );
    combined.set(lineKey(line), line);
  }
  return [...combined.values()].sort((a, b) =>
    lineKey(a).localeCompare(lineKey(b)),
  );
}
export const cartFingerprint = (items) => JSON.stringify(cleanIntents(items));
export function mergeGuestCart(saved, guest) {
  const result = new Map(
    cleanIntents(saved).map((line) => [lineKey(line), line]),
  );
  for (const line of cleanIntents(guest))
    result.set(lineKey(line), {
      ...line,
      quantity: Math.max(
        line.quantity,
        result.get(lineKey(line))?.quantity || 0,
      ),
    });
  return cleanIntents([...result.values()]);
}
export const blankAddress = (user) => ({
  label: "Home",
  fullName: user?.name || "",
  phone: user?.phone || "",
  line1: "",
  line2: "",
  area: "",
  city: "",
  instructions: "",
  isDefault: false,
});
export function checkoutBody(
  items,
  address,
  rawCouponCode = "",
  paymentMethod = "cash_on_delivery",
) {
  const deliveryAddress = {};
  for (const key of [
    "fullName",
    "phone",
    "line1",
    "line2",
    "area",
    "city",
    "instructions",
  ])
    deliveryAddress[key] = String(address[key] || "").trim();
  return {
    items: cleanIntents(items),
    deliveryAddress,
    paymentMethod,
    ...(rawCouponCode.trim()
      ? { couponCode: rawCouponCode.trim().toUpperCase() }
      : {}),
  };
}
const attemptKey = (userId) => `perfume-checkout-v4:${userId}`;
export function readAttempt(userId, storage = sessionStorage) {
  try {
    const raw = storage.getItem(attemptKey(userId));
    if (!raw) return null;
    const value = JSON.parse(raw);
    if (
      !/^[a-zA-Z0-9_-]{16,128}$/.test(value.key) ||
      !["pending", "rejected", "complete"].includes(value.status) ||
      !value.body?.items?.length ||
      !Number.isFinite(value.body.expectedTotal) ||
      !value.body.deliveryAddress ||
      (value.status === "complete" && !ID.test(value.orderId))
    )
      throw new Error("invalid");
    return value;
  } catch {
    throw new Error(
      "Your saved checkout could not be read. Check your order history before clearing this tab's checkout data.",
    );
  }
}
export function writeAttempt(userId, attempt, storage = sessionStorage) {
  const value = JSON.stringify(attempt);
  try {
    storage.setItem(attemptKey(userId), value);
    if (storage.getItem(attemptKey(userId)) !== value)
      throw new Error("not persisted");
  } catch {
    throw new Error(
      "Enable browser session storage to place this order safely, then retry.",
    );
  }
  return attempt;
}
export const removeAttempt = (userId, storage = sessionStorage) =>
  storage.removeItem(attemptKey(userId));
export function createAttempt(body, snapshot) {
  let key;
  if (window.crypto?.randomUUID) key = window.crypto.randomUUID();
  else {
    if (!window.crypto?.getRandomValues)
      throw new Error("Please use an updated browser to place this order.");
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    key = [...bytes]
      .map((value) => value.toString(16).padStart(2, "0"))
      .join("");
  }
  return {
    key,
    status: "pending",
    body: JSON.parse(JSON.stringify(body)),
    cartSnapshot: cleanIntents(snapshot),
    createdAt: new Date().toISOString(),
  };
}
export const definitelyRejected = (error) =>
  [400, 403, 404, 409, 422].includes(error.status) &&
  !String(error.message).includes("Idempotency-Key already belongs");
