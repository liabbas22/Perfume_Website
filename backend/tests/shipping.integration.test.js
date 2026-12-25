import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Shipment from "../models/Shipment.js";
import ShippingSettings from "../models/ShippingSettings.js";
import DeliverySettings from "../models/DeliverySettings.js";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import User from "../models/User.js";
import OrderNotification from "../models/OrderNotification.js";
import { placeOrder, changeOrderStatus } from "../utils/perfumeCheckout.js";
import { recordBooking, recordTrackingEvent } from "../services/shipmentService.js";
test("replica-set manual shipment booking, history, stale events and rollback", { skip: !process.env.PHASE7_TEST_MONGO_URI, timeout: 120000 }, async t => {
  const database = `perfume_phase7_test_${randomUUID().replaceAll("-", "")}`, oldEmail = process.env.EMAIL_ENABLED;
  process.env.EMAIL_ENABLED = "false";
  try {
    await mongoose.connect(process.env.PHASE7_TEST_MONGO_URI, { dbName: database, serverSelectionTimeoutMS: 10000 });
    for (const Model of [Order, Shipment, ShippingSettings, DeliverySettings, Product, Category, User, OrderNotification]) await Model.createIndexes();
    await ShippingSettings.create({ key: "courier", mode: "courier", isEnabled: true, cities: [{ city: "Karachi", isActive: true, deliveryFee: 200, minimumOrder: 0, freeDeliveryAbove: 0, minDays: 2, maxDays: 4 }] });
    const category = await Category.create({ name: "Delivery test", slug: "delivery-test" });
    const actor = new mongoose.Types.ObjectId(), customer = new mongoose.Types.ObjectId();
    async function fixture() {
      const product = await Product.create({ name: "Test perfume", slug: `test-${randomUUID()}`, category: category._id, price: 1000, stock: 20 });
      const body = { items: [{ productId: String(product._id), quantity: 1 }], deliveryAddress: { fullName: "Customer", phone: "03001234567", line1: "Test Street", city: "Karachi" }, paymentMethod: "cash_on_delivery", expectedTotal: 1200 };
      const placed = await placeOrder(customer, body, randomUUID());
      await changeOrderStatus(String(placed.order._id), { orderStatus: "confirmed" });
      return String(placed.order._id);
    }
    const booking = () => ({ actionKey: randomUUID(), courier: "Test Courier", trackingNumber: `CN${randomUUID().replaceAll("-", "")}`, confirmedBooked: true });
    await t.test("same booking retry saves one consignment; two different bookings cannot both become current", async () => {
      const id = await fixture(), body = booking();
      const [a, b] = await Promise.all([recordBooking(id, body, actor), recordBooking(id, body, actor)]);
      assert.equal(a.shipment.id, b.shipment.id);
      assert.equal(await Shipment.countDocuments({ order: id }), 1);
      const otherId = await fixture();
      const results = await Promise.allSettled([recordBooking(otherId, booking(), actor), recordBooking(otherId, booking(), actor)]);
      assert.equal(results.filter(row => row.status === "fulfilled").length, 1);
      assert.equal(await Shipment.countDocuments({ order: otherId }), 1);
    });
    await t.test("courier cancellation protects order cancellation and keeps history for a new booking", async () => {
      const id = await fixture(), first = await recordBooking(id, booking(), actor);
      await assert.rejects(changeOrderStatus(id, { orderStatus: "cancelled", cancellationReason: "customer_request" }), /Courier tracking/);
      await recordTrackingEvent(id, first.shipment.id, { actionKey: randomUUID(), status: "cancelled", revision: 0, confirmedCancelled: true }, actor);
      const second = await recordBooking(id, booking(), actor);
      assert.notEqual(first.shipment.id, second.shipment.id);
      assert.equal(await Shipment.countDocuments({ order: id }), 2);
      assert.equal((await Shipment.findById(first.shipment.id)).status, "cancelled");
      const saved = await Order.findById(id);
      assert.equal(saved.deliveryFee, 200); assert.equal(saved.total, 1200); assert.equal(saved.shippingQuote.maxDays, 4);
    });
    await t.test("failed order write rolls back newly inserted shipment", async () => {
      const id = await fixture(), original = Order.prototype.save;
      Order.prototype.save = async function () { throw new Error("simulated order write failure"); };
      try { await assert.rejects(recordBooking(id, booking(), actor), /simulated order write failure/); }
      finally { Order.prototype.save = original; }
      assert.equal(await Shipment.countDocuments({ order: id }), 0);
      assert.equal((await Order.findById(id)).shipmentId, null);
    });
    await t.test("event retry appends once, stale revision fails, delivery leaves payment pending", async () => {
      const id = await fixture(), booked = await recordBooking(id, booking(), actor);
      const update = { actionKey: randomUUID(), status: "picked_up", revision: 0 };
      await Promise.all([recordTrackingEvent(id, booked.shipment.id, update, actor), recordTrackingEvent(id, booked.shipment.id, update, actor)]);
      assert.equal((await Shipment.findById(booked.shipment.id)).events.length, 2);
      await assert.rejects(recordTrackingEvent(id, booked.shipment.id, { actionKey: randomUUID(), status: "in_transit", revision: 0 }, actor), /changed/);
      await recordTrackingEvent(id, booked.shipment.id, { actionKey: randomUUID(), status: "out_for_delivery", revision: 1 }, actor);
      await recordTrackingEvent(id, booked.shipment.id, { actionKey: randomUUID(), status: "delivered", revision: 2 }, actor);
      const saved = await Order.findById(id);
      assert.equal(saved.orderStatus, "delivered"); assert.equal(saved.paymentStatus, "pending");
    });
  } finally {
    if (mongoose.connection.name === database && /^perfume_phase7_test_[a-f0-9]{32}$/.test(database)) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    if (oldEmail === undefined) delete process.env.EMAIL_ENABLED; else process.env.EMAIL_ENABLED = oldEmail;
  }
});