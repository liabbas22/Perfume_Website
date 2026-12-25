import { createHash } from "node:crypto";

export function fail(message, statusCode = 400) {
  throw Object.assign(new Error(message), { statusCode });
}

export const objectId = (value) =>
  typeof value === "string" && /^[a-f\d]{24}$/i.test(value);

export function moneyMinor(value, label = "Amount") {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 100000000 ||
    Math.abs(value * 100 - Math.round(value * 100)) > 0.00001
  ) {
    fail(`${label} must be a non-negative amount with at most two decimals`);
  }

  return Math.round(value * 100);
}

export function normalizeItems(items, allowEmpty = false) {
  if (
    !Array.isArray(items) ||
    (!allowEmpty && !items.length) ||
    items.length > 100
  ) {
    fail("Provide between 1 and 100 cart lines");
  }

  const lines = new Map();

  for (const item of items) {
    if (
      !item ||
      !objectId(item.productId) ||
      (item.variantId != null && !objectId(item.variantId))
    ) {
      fail("Invalid product or variant ID");
    }

    if (
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 99
    ) {
      fail("Quantity must be a whole number from 1 to 99");
    }

    const row = {
      productId: item.productId.toLowerCase(),
      variantId: item.variantId?.toLowerCase() || null,
      quantity: item.quantity,
    };

    const key = `${row.productId}:${row.variantId || ""}`;

    if (lines.has(key)) {
      row.quantity += lines.get(key).quantity;
    }

    if (row.quantity > 99) {
      fail("Combined quantity cannot exceed 99 per variant");
    }

    lines.set(key, row);
  }

  return [...lines.values()].sort((a, b) =>
    `${a.productId}:${a.variantId}`.localeCompare(
      `${b.productId}:${b.variantId}`,
    ),
  );
}

function text(value, label, max, required = false) {
  if (value === undefined && !required) return "";

  if (
    typeof value !== "string" ||
    value.trim().length > max ||
    (required && !value.trim())
  ) {
    fail(`Invalid ${label}`);
  }

  return value.trim();
}

export function normalizeCheckout(body = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    fail("Invalid checkout body");
  }

  if (!["cash_on_delivery", "easypaisa"].includes(body.paymentMethod)) {
    fail("Only cash_on_delivery or easypaisa is supported");
  }

  if (body.couponCode !== undefined && typeof body.couponCode !== "string") {
    fail("Coupon code must be text");
  }
  const couponCode = (body.couponCode || "").trim().toUpperCase();
  if (couponCode && !/^[A-Z0-9_-]{3,24}$/.test(couponCode)) {
    fail("Coupon code must be 3-24 letters, numbers, hyphens or underscores");
  }

  const address = body.deliveryAddress;

  if (!address || typeof address !== "object" || Array.isArray(address)) {
    fail("Delivery address is required");
  }

  const deliveryAddress = {};

  for (const [key, max, required] of [
    ["fullName", 100, true],
    ["phone", 25, true],
    ["line1", 200, true],
    ["line2", 200],
    ["city", 80, true],
    ["area", 100],
    ["instructions", 500],
  ]) {
    deliveryAddress[key] = text(address[key], key, max, required);
  }

  if (
    !/^\+?[\d ()-]{7,25}$/.test(deliveryAddress.phone) ||
    deliveryAddress.phone.replace(/\D/g, "").length < 7
  ) {
    fail("Invalid phone number");
  }

  return {
    items: normalizeItems(body.items),
    deliveryAddress,
    paymentMethod: body.paymentMethod,
    // Preserve pre-coupon request hashes for pending Phase 3-5 checkouts.
    ...(couponCode ? { couponCode } : {}),
  };
}

export function requestHash(input) {
  return createHash("sha256")
    .update(JSON.stringify(input))
    .digest("hex");
}

export function checkoutKey(value) {
  if (
    typeof value !== "string" ||
    !/^[a-zA-Z0-9_-]{16,128}$/.test(value)
  ) {
    fail(
      "Send an Idempotency-Key header of 16-128 letters, digits, underscores or hyphens",
    );
  }

  return value;
}

export function priceLines(items, products) {
  const byId = new Map(
    products.map((product) => [String(product._id), product]),
  );

  return items.map((item) => {
    const product = byId.get(item.productId);

    if (
      !product ||
      product.status !== "active" ||
      product.isAvailable !== true ||
      !product.category?.isActive
    ) {
      fail("A product or category is no longer available", 409);
    }

    if (
      product.isComboMeal ||
      product.options?.length ||
      product.addOns?.length
    ) {
      fail(
        "Migrate restaurant products before selling them in the perfume checkout",
        409,
      );
    }

    const variant = product.variants?.find(
      (entry) => String(entry._id) === item.variantId,
    );

    if (
      (product.variants?.length && !variant) ||
      (!product.variants?.length && item.variantId)
    ) {
      fail("Select an existing product variant", 409);
    }

    const selected = variant || product;

    if (
      selected.isAvailable !== true ||
      !Number.isSafeInteger(selected.stock) ||
      selected.stock < item.quantity
    ) {
      fail(`Insufficient stock for ${product.name}`, 409);
    }

    moneyMinor(selected.price, "Product price");

    return {
      product: product._id,
      variantId: variant?._id || null,
      sku: selected.sku || "",
      name: product.name,
      optionName: variant
        ? [variant.name, variant.size]
            .filter(Boolean)
            .filter((value, index, array) => array.indexOf(value) === index)
            .join(" / ")
        : "",
      image: product.image || "",
      price: selected.price,
      quantity: item.quantity,
      grossQuantity: item.quantity,
    };
  });
}

export function calculateTotals(lines, settings, city, allowedCities) {
  if (!settings || !settings.isDeliveryEnabled) {
    fail("Delivery is currently unavailable", 503);
  }

  const cities = (allowedCities || "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

  if (!cities.length) {
    fail("Configure PERFUME_DELIVERY_CITIES before accepting orders", 503);
  }

  if (!cities.includes(city.toLowerCase())) {
    fail("Delivery is unavailable for this city", 422);
  }

  const subtotal = lines.reduce(
    (sum, line) => sum + moneyMinor(line.price) * line.quantity,
    0,
  );

  if (subtotal > 10000000000) {
    fail("Order value exceeds the supported limit");
  }

  if (subtotal < moneyMinor(settings.minimumOrder, "Minimum order")) {
    fail("Order does not meet the minimum amount", 422);
  }

  const freeAbove = moneyMinor(
    settings.freeDeliveryAbove,
    "Free delivery threshold",
  );

  const deliveryFee =
    freeAbove > 0 && subtotal >= freeAbove
      ? 0
      : moneyMinor(settings.deliveryFee, "Delivery fee");

  if (subtotal + deliveryFee > 10000000000) {
    fail("Order total exceeds the supported limit");
  }

  return {
    subtotal: subtotal / 100,
    discount: 0,
    deliveryFee: deliveryFee / 100,
    total: (subtotal + deliveryFee) / 100,
    currency: "PKR",
  };
}

export const transitions = Object.freeze({
  placed: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: [],
});

export function validateTransition(current, next) {
  if (!Object.hasOwn(transitions, next)) {
    fail("Invalid order status");
  }

  if (current !== next && !transitions[current]?.includes(next)) {
    fail(`Cannot move an order from ${current} to ${next}`, 409);
  }
}