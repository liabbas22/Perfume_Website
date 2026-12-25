import { fail, moneyMinor, calculateTotals } from "./checkoutRules.js";
export const cityKey = (value) =>
  String(value || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
export const defaultShipping = () => ({
  mode: "legacy",
  isEnabled: true,
  revision: 0,
  cities: [],
});
export function shippingPayload(body = {}) {
  if (
    !body ||
    !["legacy", "courier"].includes(body.mode) ||
    typeof body.isEnabled !== "boolean"
  )
    fail("Invalid shipping settings");
  if (!Number.isSafeInteger(body.revision) || body.revision < 0)
    fail("Refresh shipping settings before saving", 409);
  if (!Array.isArray(body.cities) || body.cities.length > 200)
    fail("Provide at most 200 cities");
  const seen = new Set();
  const cities = body.cities.map((row) => {
    if (
      !row ||
      typeof row.city !== "string" ||
      !row.city.trim() ||
      row.city.length > 80 ||
      /[,\r\n]/.test(row.city)
    )
      fail("Invalid city name");
    const city = row.city.trim().replace(/\s+/g, " ");
    if (seen.has(cityKey(city))) fail("Each city must appear only once");
    seen.add(cityKey(city));
    if (typeof row.isActive !== "boolean") fail("Invalid city availability");
    for (const field of ["deliveryFee", "minimumOrder", "freeDeliveryAbove"])
      moneyMinor(row[field], field);
    if (
      ![row.minDays, row.maxDays].every(
        (n) => Number.isSafeInteger(n) && n >= 1 && n <= 60,
      ) ||
      row.maxDays < row.minDays
    )
      fail("Delivery estimate must be 1-60 days with maximum >= minimum");
    return {
      city,
      isActive: row.isActive,
      deliveryFee: row.deliveryFee,
      minimumOrder: row.minimumOrder,
      freeDeliveryAbove: row.freeDeliveryAbove,
      minDays: row.minDays,
      maxDays: row.maxDays,
    };
  });
  if (
    body.mode === "courier" &&
    body.isEnabled &&
    !cities.some((row) => row.isActive)
  )
    fail("Add at least one active delivery city");
  return { mode: body.mode, isEnabled: body.isEnabled, cities };
}
export function shippingTotals(
  items,
  address,
  shipping,
  legacy,
  allowedCities,
) {
  if (!shipping || shipping.mode === "legacy")
    return calculateTotals(items, legacy, address.city, allowedCities);
  if (!shipping.isEnabled)
    fail("Courier delivery is currently unavailable", 503);
  const rate = shipping.cities.find(
    (row) => row.isActive && cityKey(row.city) === cityKey(address.city),
  );
  if (!rate) fail("Courier delivery is unavailable for this city", 422);
  const totals = calculateTotals(
    items,
    { ...rate, isDeliveryEnabled: true },
    rate.city,
    rate.city,
  );
  return {
    ...totals,
    shippingQuote: {
      mode: "courier",
      city: rate.city,
      minDays: rate.minDays,
      maxDays: rate.maxDays,
      settingsRevision: shipping.revision,
      deliveryFee: totals.deliveryFee,
    },
  };
}

export const shipmentTransitions = Object.freeze({
  booked: ["picked_up", "cancelled"],
  picked_up: ["in_transit", "out_for_delivery", "returning"],
  in_transit: ["out_for_delivery", "delivery_failed", "returning"],
  out_for_delivery: ["delivered", "delivery_failed", "returning"],
  delivery_failed: ["in_transit", "out_for_delivery", "returning"],
  returning: ["returned"],
  delivered: [],
  returned: [],
  cancelled: [],
});
export function shipmentText(value, label, max, required = false) {
  if (value === undefined && !required) return "";
  if (
    typeof value !== "string" ||
    value.trim().length > max ||
    (required && !value.trim()) ||
    /[\u0000-\u001f]/.test(value)
  )
    fail(`Invalid ${label}`);
  return value.trim();
}
export function bookingPayload(body = {}) {
  if (body.confirmedBooked !== true)
    fail("Confirm the booking already exists in your courier portal");
  const trackingNumber = shipmentText(
    body.trackingNumber,
    "tracking number",
    80,
    true,
  ).toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9_-]{2,79}$/.test(trackingNumber))
    fail(
      "Tracking number must be 3-80 letters, digits, hyphens or underscores",
    );
  const courier = shipmentText(body.courier, "courier name", 60, true).replace(
    /\s+/g,
    " ",
  );
  return {
    courier,
    courierKey: courier.toLowerCase(),
    trackingNumber,
    bookingReference: shipmentText(
      body.bookingReference,
      "booking reference",
      80,
    ),
    service: shipmentText(body.service || "Standard", "service", 60, true),
  };
}
export function eventPayload(body = {}) {
  if (!Number.isSafeInteger(body.revision) || body.revision < 0)
    fail("Refresh tracking before updating", 409);
  if (!Object.hasOwn(shipmentTransitions, body.status))
    fail("Invalid shipment status");
  if (body.status === "cancelled" && body.confirmedCancelled !== true)
    fail("Cancel in the courier portal first, then confirm cancellation here");
  return {
    status: body.status,
    note: shipmentText(body.note || "", "customer-visible update", 300),
    revision: body.revision,
  };
}
export function assertShipmentTransition(from, to) {
  if (!shipmentTransitions[from]?.includes(to))
    fail(`Cannot change shipment from ${from} to ${to}`, 409);
}
export function assertOrderUpdate(order, next) {
  if (
    order.shipmentStatus &&
    order.shipmentStatus !== "cancelled" &&
    next !== order.orderStatus
  )
    fail(
      "This order has a courier shipment. Update it from Courier tracking; cancel the booking there before cancelling the order.",
      409,
    );
}
export function publicShipment(shipment) {
  if (!shipment) return null;
  return {
    id: String(shipment._id),
    mode: shipment.mode,
    courier: shipment.courier,
    trackingNumber: shipment.trackingNumber,
    service: shipment.service,
    status: shipment.status,
    revision: shipment.revision,
    bookedAt: shipment.createdAt,
    updatedAt: shipment.updatedAt,
    events: shipment.events.map((event) => ({
      status: event.status,
      note: event.note,
      recordedAt: event.recordedAt,
    })),
  };
}
