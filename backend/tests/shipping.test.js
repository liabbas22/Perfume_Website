import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Shipment from "../models/Shipment.js";
import ShippingSettings from "../models/ShippingSettings.js";
import { requestHash } from "../utils/checkoutRules.js";
import {
  shippingPayload,
  shippingTotals,
  bookingPayload,
  eventPayload,
  assertShipmentTransition,
  assertOrderUpdate,
  publicShipment,
} from "../utils/shippingRules.js";
import {
  recordBooking,
  recordTrackingEvent,
} from "../services/shipmentService.js";
import {
  getTracking,
  updateShippingSettings,
} from "../controllers/shippingController.js";
const oid = "a".repeat(24),
  sid = "b".repeat(24),
  uid = "c".repeat(24),
  key = "d".repeat(32);
const city = {
  city: "Karachi",
  isActive: true,
  deliveryFee: 250,
  minimumOrder: 1000,
  freeDeliveryAbove: 5000,
  minDays: 2,
  maxDays: 5,
};
const config = () => ({
  mode: "courier",
  isEnabled: true,
  revision: 0,
  cities: [{ ...city }],
});
const booking = () => ({
  courier: " Test Courier ",
  trackingNumber: " abc-123 ",
  confirmedBooked: true,
  actionKey: key,
});
test("shipping settings reject ambiguous cities, invalid money and day ranges", () => {
  assert.equal(shippingPayload(config()).cities[0].deliveryFee, 250);
  for (const change of [
    { deliveryFee: -1 },
    { deliveryFee: 2.001 },
    { minDays: 0 },
    { minDays: 6 },
    { maxDays: 61 },
    { city: "Karachi,Lahore" },
  ])
    assert.throws(() =>
      shippingPayload({ ...config(), cities: [{ ...city, ...change }] }),
    );
  assert.throws(
    () =>
      shippingPayload({
        ...config(),
        cities: [city, { ...city, city: " KARACHI " }],
      }),
    /once/,
  );
  assert.throws(() => shippingPayload({ ...config(), cities: [] }), /active/);
});
test("city rates are server-calculated and never fall back for unsupported cities", () => {
  const result = shippingTotals(
    [{ price: 1000, quantity: 2 }],
    { city: " karachi " },
    config(),
    null,
    "",
  );
  assert.equal(result.deliveryFee, 250);
  assert.equal(result.total, 2250);
  assert.equal(result.shippingQuote.maxDays, 5);
  assert.throws(
    () =>
      shippingTotals(
        [{ price: 1000, quantity: 1 }],
        { city: "Lahore" },
        config(),
        null,
        "Lahore",
      ),
    /unavailable/,
  );
  assert.throws(
    () =>
      shippingTotals(
        [{ price: 999.99, quantity: 1 }],
        { city: "Karachi" },
        config(),
        null,
        "",
      ),
    /minimum/,
  );
  assert.throws(
    () =>
      shippingTotals(
        [],
        { city: "Karachi" },
        { ...config(), isEnabled: false },
        null,
        "",
      ),
    /unavailable/,
  );
});
test("free shipping uses inclusive pre-discount subtotal and legacy mode remains compatible", () => {
  assert.equal(
    shippingTotals(
      [{ price: 2500, quantity: 2 }],
      { city: "Karachi" },
      config(),
      null,
      "",
    ).deliveryFee,
    0,
  );
  const legacy = {
    isDeliveryEnabled: true,
    deliveryFee: 50,
    minimumOrder: 0,
    freeDeliveryAbove: 0,
  };
  const a = shippingTotals(
    [{ price: 100, quantity: 1 }],
    { city: "Karachi" },
    null,
    legacy,
    "Karachi",
  );
  assert.equal(a.total, 150);
  assert.equal(a.shippingQuote, undefined);
});
test("booking requires portal confirmation and canonical consignment identity", () => {
  const result = bookingPayload(booking());
  assert.equal(result.courier, "Test Courier");
  assert.equal(result.courierKey, "test courier");
  assert.equal(result.trackingNumber, "ABC-123");
  assert.throws(
    () => bookingPayload({ ...booking(), confirmedBooked: false }),
    /portal/,
  );
  for (const value of ["ab", "a/b", "<script>", "a".repeat(81)])
    assert.throws(() =>
      bookingPayload({ ...booking(), trackingNumber: value }),
    );
});
test("shipment states reject backwards moves, late cancellations and post-delivery changes", () => {
  assertShipmentTransition("booked", "picked_up");
  assertShipmentTransition("delivery_failed", "out_for_delivery");
  for (const pair of [
    ["booked", "delivered"],
    ["in_transit", "cancelled"],
    ["delivered", "returned"],
    ["returned", "in_transit"],
    ["picked_up", "booked"],
  ])
    assert.throws(
      () => assertShipmentTransition(...pair),
      (e) => e.statusCode === 409,
    );
  assert.throws(
    () => eventPayload({ status: "cancelled", revision: 0 }),
    /portal/,
  );
});
test("active courier order status cannot bypass shipment cancellation or tracking", () => {
  assert.throws(
    () =>
      assertOrderUpdate(
        { orderStatus: "confirmed", shipmentStatus: "booked" },
        "cancelled",
      ),
    /Courier tracking/,
  );
  assertOrderUpdate(
    { orderStatus: "confirmed", shipmentStatus: "cancelled" },
    "cancelled",
  );
  assertOrderUpdate(
    { orderStatus: "delivered", shipmentStatus: "delivered" },
    "delivered",
  );
});
test("public tracking strips actor IDs, booking keys and hashes", () => {
  const result = publicShipment({
    _id: sid,
    bookingKey: key,
    bookingHash: "private",
    events: [
      {
        status: "booked",
        note: "Public",
        actor: uid,
        actionKey: key,
        actionHash: "private",
        recordedAt: new Date(),
      },
    ],
  });
  assert.equal(result.bookingKey, undefined);
  assert.equal(result.events[0].actor, undefined);
  assert.equal(result.events[0].actionHash, undefined);
});
function fakeTransaction(t) {
  const session = {
    withTransaction: async (work) => work(),
    endSession: async () => {},
  };
  t.mock.method(mongoose, "startSession", async () => session);
  return session;
}
test("manual booking writes order and shipment in the same transaction and freezes order money", async (t) => {
  const session = fakeTransaction(t);
  const order = {
    _id: oid,
    checkoutVersion: 3,
    orderStatus: "confirmed",
    paymentStatus: "pending",
    deliveryFee: 250,
    total: 2250,
    save: async (opts) => assert.equal(opts.session, session),
  };
  t.mock.method(Order, "findById", () => ({ session: async () => order }));
  t.mock.method(Shipment, "findOne", () => ({
    select: () => ({ session: async () => null }),
  }));
  t.mock.method(Shipment, "create", async ([row], options) => {
    assert.equal(options.session, session);
    assert.equal(row.bookingKey, key);
    return [row];
  });
  const result = await recordBooking(oid, booking(), uid);
  assert.equal(result.order.shipmentStatus, "booked");
  assert.equal(result.order.total, 2250);
  assert.equal(result.order.deliveryFee, 250);
  assert.equal(result.order.assignedRider, null);
});
test("booking retry recovers its saved result even after the order closes", async (t) => {
  fakeTransaction(t);
  const order = { _id: oid, checkoutVersion: 3, orderStatus: "delivered" };
  t.mock.method(Order, "findById", () => ({ session: async () => order }));
  t.mock.method(Shipment, "findOne", () => ({
    select: () => ({
      session: async () => ({
        _id: sid,
        bookingHash: requestHash(bookingPayload(booking())),
        events: [],
      }),
    }),
  }));
  t.mock.method(Shipment, "create", () =>
    assert.fail("Do not duplicate a saved booking"),
  );
  assert.equal((await recordBooking(oid, booking(), uid)).shipment.id, sid);
  await assert.rejects(
    recordBooking(oid, { ...booking(), trackingNumber: "OTHER-1" }, uid),
    /different booking/,
  );
});
test("delivery event syncs order status, keeps COD pending and rejects stale revisions", async (t) => {
  const session = fakeTransaction(t);
  const order = {
    _id: oid,
    checkoutVersion: 3,
    shipmentId: sid,
    shipmentStatus: "out_for_delivery",
    orderStatus: "out_for_delivery",
    paymentStatus: "pending",
    save: async (opts) => assert.equal(opts.session, session),
  };
  const shipment = {
    _id: sid,
    status: "out_for_delivery",
    revision: 2,
    events: [],
    save: async (opts) => assert.equal(opts.session, session),
  };
  t.mock.method(Order, "findById", () => ({ session: async () => order }));
  t.mock.method(Shipment, "findOne", () => ({ session: async () => shipment }));
  await assert.rejects(
    recordTrackingEvent(
      oid,
      sid,
      { actionKey: key, status: "delivered", revision: 1 },
      uid,
    ),
    /changed/,
  );
  const body = { actionKey: key, status: "delivered", revision: 2 };
  await recordTrackingEvent(oid, sid, body, uid);
  assert.equal(order.orderStatus, "delivered");
  assert.equal(order.paymentStatus, "pending");
  assert.equal(shipment.events.length, 1);
  await recordTrackingEvent(oid, sid, body, uid);
  assert.equal(shipment.events.length, 1);
});
async function invoke(handler, req) {
  const result = {};
  await handler(
    req,
    {
      json: (data) => {
        result.data = data;
      },
    },
    (error) => {
      result.error = error;
    },
  );
  return result;
}
test("another customer cannot read a tracking number or discover order existence", async (t) => {
  t.mock.method(Order, "findById", () => ({
    lean: async () => ({ _id: oid, user: uid }),
  }));
  t.mock.method(Shipment, "find", () =>
    assert.fail("Unauthorized request must not read tracking"),
  );
  const result = await invoke(getTracking, {
    params: { id: oid },
    user: { _id: "e".repeat(24), role: "user" },
  });
  assert.equal(result.error.statusCode, 404);
});
test("customer tracking response contains no address, phone or internal shipment fields", async (t) => {
  t.mock.method(Order, "findById", () => ({
    lean: async () => ({
      _id: oid,
      user: uid,
      shipmentId: sid,
      deliveryAddress: { phone: "private" },
      deliveryFee: 250,
    }),
  }));
  t.mock.method(Shipment, "find", () => ({
    sort: () => ({
      lean: async () => [{ _id: sid, events: [], bookingKey: key }],
    }),
  }));
  const result = await invoke(getTracking, {
    params: { id: oid },
    user: { _id: uid, role: "user" },
  });
  assert.equal(result.data.shipment.id, sid);
  assert.equal(result.data.deliveryAddress, undefined);
  assert.equal(result.data.shipment.bookingKey, undefined);
});
test("stale rate edits fail rather than overwriting newer admin settings", async (t) => {
  t.mock.method(
    ShippingSettings,
    "findOneAndUpdate",
    async (filter, update) => {
      assert.equal(filter.revision, 2);
      assert.equal(update.$inc.revision, 1);
      return null;
    },
  );
  const result = await invoke(updateShippingSettings, {
    body: { ...config(), revision: 2 },
  });
  assert.equal(result.error.statusCode, 409);
});
test("tracking and per-order retry keys have database uniqueness constraints", () => {
  const indexes = Shipment.schema.indexes();
  assert.ok(
    indexes.some(
      ([keys, options]) =>
        keys.courierKey && keys.trackingNumber && options.unique,
    ),
  );
  assert.ok(
    indexes.some(
      ([keys, options]) => keys.order && keys.bookingKey && options.unique,
    ),
  );
});
