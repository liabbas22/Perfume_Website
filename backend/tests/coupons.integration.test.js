import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import Coupon from "../models/Coupon.js";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Order from "../models/Order.js";
import User from "../models/User.js";
import OrderNotification from "../models/OrderNotification.js";
import DeliverySettings from "../models/DeliverySettings.js";
import {
  placeOrder,
  changeOrderStatus,
  quote,
} from "../utils/perfumeCheckout.js";
import { normalizeCheckout } from "../utils/checkoutRules.js";

test(
  "replica-set coupon limits, idempotency and rollback",
  { skip: !process.env.PHASE6_TEST_MONGO_URI, timeout: 120000 },
  async (t) => {
    const database = `perfume_phase6_test_${randomUUID().replaceAll("-", "")}`;
    const oldCities = process.env.PERFUME_DELIVERY_CITIES,
      oldEmail = process.env.EMAIL_ENABLED;
    process.env.PERFUME_DELIVERY_CITIES = "Karachi";
    process.env.EMAIL_ENABLED = "false";
    try {
      await mongoose.connect(process.env.PHASE6_TEST_MONGO_URI, {
        dbName: database,
        serverSelectionTimeoutMS: 10000,
      });
      for (const Model of [
        Coupon,
        Product,
        Category,
        Order,
        User,
        OrderNotification,
        DeliverySettings,
      ])
        await Model.createIndexes();
      const category = await Category.create({
        name: "Coupon test",
        slug: "coupon-test",
      });
      await DeliverySettings.create({
        key: "delivery",
        isDeliveryEnabled: true,
        deliveryFee: 50,
        minimumOrder: 0,
        freeDeliveryAbove: 0,
      });
      const customer = new mongoose.Types.ObjectId();
      async function fixture(limits = {}) {
        const coupon = await Coupon.create({
          code: `C${randomUUID().replaceAll("-", "").slice(0, 20).toUpperCase()}`,
          discountType: "percentage",
          value: 10,
          perUserLimit: 0,
          ...limits,
        });
        const product = await Product.create({
          name: "Oud",
          slug: `oud-${randomUUID()}`,
          category: category._id,
          price: 200,
          stock: 10,
        });
        const body = {
          items: [{ productId: String(product._id), quantity: 1 }],
          deliveryAddress: {
            fullName: "Test",
            phone: "03001234567",
            line1: "Street 1",
            city: "Karachi",
          },
          paymentMethod: "cash_on_delivery",
          couponCode: coupon.code,
          expectedTotal: 230,
        };
        return { coupon, product, body };
      }
      await t.test(
        "global last use and per-customer last use serialize concurrent orders",
        async () => {
          for (const perCustomer of [false, true]) {
            const { coupon, body } = await fixture(
              perCustomer ? { perUserLimit: 1 } : { usageLimit: 1 },
            );
            const results = await Promise.allSettled([
              placeOrder(customer, body, randomUUID()),
              placeOrder(
                perCustomer ? customer : new mongoose.Types.ObjectId(),
                body,
                randomUUID(),
              ),
            ]);
            assert.equal(
              results.filter((r) => r.status === "fulfilled").length,
              1,
            );
            assert.equal((await Coupon.findById(coupon._id)).usedCount, 1);
            assert.equal(
              await Order.countDocuments({ "coupon.code": coupon.code }),
              1,
            );
          }
        },
      );
      await t.test(
        "same-key concurrent retries spend once; expiry does not break a replay",
        async () => {
          const { coupon, body } = await fixture({ usageLimit: 1 });
          const key = randomUUID();
          const [a, b] = await Promise.all([
            placeOrder(customer, body, key),
            placeOrder(customer, body, key),
          ]);
          assert.equal(String(a.order._id), String(b.order._id));
          assert.equal((await Coupon.findById(coupon._id)).usedCount, 1);
          await Coupon.updateOne(
            { _id: coupon._id },
            { $set: { expiresAt: new Date(0) } },
          );
          assert.equal((await placeOrder(customer, body, key)).replayed, true);
        },
      );
      await t.test(
        "failed insert rolls back usage and stock; quote never consumes a use",
        async () => {
          const { coupon, product, body } = await fixture();
          await quote(normalizeCheckout(body), null, customer);
          assert.equal((await Coupon.findById(coupon._id)).usedCount, 0);
          const original = Order.create;
          Order.create = async () => {
            throw new Error("simulated insert failure");
          };
          try {
            await assert.rejects(
              placeOrder(customer, body, randomUUID()),
              /simulated insert failure/,
            );
          } finally {
            Order.create = original;
          }
          assert.equal((await Coupon.findById(coupon._id)).usedCount, 0);
          assert.equal((await Product.findById(product._id)).stock, 10);
        },
      );
      await t.test(
        "expiry after quote blocks order and cancellation retains committed usage",
        async () => {
          const { coupon, body } = await fixture({ perUserLimit: 1 });
          await quote(normalizeCheckout(body), null, customer);
          await Coupon.updateOne(
            { _id: coupon._id },
            { $set: { expiresAt: new Date(0) } },
          );
          await assert.rejects(
            placeOrder(customer, body, randomUUID()),
            /expired/,
          );
          assert.equal((await Coupon.findById(coupon._id)).usedCount, 0);
          await Coupon.updateOne(
            { _id: coupon._id },
            { $set: { expiresAt: null } },
          );
          const placed = await placeOrder(customer, body, randomUUID());
          await changeOrderStatus(placed.order._id, {
            orderStatus: "cancelled",
            cancellationReason: "customer_request",
          });
          assert.equal((await Coupon.findById(coupon._id)).usedCount, 1);
          await assert.rejects(
            placeOrder(customer, body, randomUUID()),
            /allowed number/,
          );
        },
      );
    } finally {
      if (
        mongoose.connection.name === database &&
        /^perfume_phase6_test_[a-f0-9]{32}$/.test(database)
      )
        await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
      if (oldCities === undefined) delete process.env.PERFUME_DELIVERY_CITIES;
      else process.env.PERFUME_DELIVERY_CITIES = oldCities;
      if (oldEmail === undefined) delete process.env.EMAIL_ENABLED;
      else process.env.EMAIL_ENABLED = oldEmail;
    }
  },
);
