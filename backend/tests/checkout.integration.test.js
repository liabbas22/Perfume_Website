// Opt-in only. Does not read the application's MONGO_URI or .env.
// Uses a generated scratch database and removes that database afterwards.

import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import Order from "../models/Order.js";
import User from "../models/User.js";
import OrderNotification from "../models/OrderNotification.js";
import DeliverySettings from "../models/DeliverySettings.js";
import {
  placeOrder,
  changeOrderStatus,
} from "../utils/perfumeCheckout.js";
import {
  saveInventoryProduct,
} from "../utils/inventoryProduct.js";

test(
  "replica-set checkout concurrency and rollback",
  {
    skip: !process.env.PHASE3_TEST_MONGO_URI,
    timeout: 120000,
  },
  async (t) => {
    const database =
      `perfume_phase3_test_${randomUUID().replaceAll("-", "")}`;

    const previousCities = process.env.PERFUME_DELIVERY_CITIES;
    process.env.PERFUME_DELIVERY_CITIES = "Karachi";

    await mongoose.connect(
      process.env.PHASE3_TEST_MONGO_URI,
      {
        dbName: database,
        serverSelectionTimeoutMS: 10000,
      },
    );

    try {
      for (const Model of [
        Product,
        Category,
        Order,
        User,
        OrderNotification,
        DeliverySettings,
      ]) {
        await Model.createIndexes();
      }

      const category = await Category.create({
        name: "Test fragrances",
        slug: "test-fragrances",
      });

      await DeliverySettings.create({
        key: "delivery",
        isDeliveryEnabled: true,
        minimumOrder: 0,
        deliveryFee: 0,
        freeDeliveryAbove: 0,
      });

      const user = new mongoose.Types.ObjectId();

      async function fixture(stock) {
        const product = await Product.create({
          name: "Oud",
          slug: `oud-${randomUUID()}`,
          category: category._id,
          variants: [
            {
              name: "30 ml",
              size: "30 ml",
              price: 100,
              stock,
            },
          ],
        });

        const body = {
          items: [
            {
              productId: String(product._id),
              variantId: String(product.variants[0]._id),
              quantity: 1,
            },
          ],
          deliveryAddress: {
            fullName: "Test Customer",
            phone: "03001234567",
            line1: "Test Street",
            city: "Karachi",
          },
          paymentMethod: "cash_on_delivery",
          expectedTotal: 100,
        };

        return { product, body };
      }

      await t.test(
        "two customers cannot buy the same last unit",
        async () => {
          const { product, body } = await fixture(1);

          const attempts = await Promise.allSettled([
            placeOrder(user, body, randomUUID()),
            placeOrder(
              new mongoose.Types.ObjectId(),
              body,
              randomUUID(),
            ),
          ]);

          assert.equal(
            attempts.filter(
              (result) => result.status === "fulfilled",
            ).length,
            1,
          );

          const saved = await Product.findById(product._id);

          assert.equal(saved.stock, 0);
          assert.equal(saved.variants[0].stock, 0);

          assert.equal(
            await Order.countDocuments({
              "items.product": product._id,
            }),
            1,
          );
        },
      );

      await t.test(
        "concurrent same-key retries create one order and deduct once",
        async () => {
          const { product, body } = await fixture(5);
          const key = randomUUID();

          const results = await Promise.all([
            placeOrder(user, body, key),
            placeOrder(user, body, key),
          ]);

          assert.equal(
            String(results[0].order._id),
            String(results[1].order._id),
          );

          assert.equal(
            (await Product.findById(product._id)).stock,
            4,
          );

          await assert.rejects(
            placeOrder(
              user,
              { ...body, expectedTotal: 101 },
              key,
            ),
            (error) => error.statusCode === 409,
          );

          await Promise.all([
            changeOrderStatus(results[0].order._id, {
              orderStatus: "cancelled",
              cancellationReason: "customer_request",
            }),
            changeOrderStatus(results[0].order._id, {
              orderStatus: "cancelled",
              cancellationReason: "customer_request",
            }),
          ]);

          assert.equal(
            (await Product.findById(product._id)).stock,
            5,
          );
        },
      );

      await t.test(
        "failed order insert rolls back previously deducted inventory",
        async () => {
          const { product, body } = await fixture(3);

          const originalCreate = Order.create;

          Order.create = async () => {
            throw new Error("simulated order insert failure");
          };

          try {
            await assert.rejects(
              placeOrder(user, body, randomUUID()),
              /simulated order insert failure/,
            );
          } finally {
            Order.create = originalCreate;
          }

          assert.equal(
            (await Product.findById(product._id)).stock,
            3,
          );

          assert.equal(
            await Order.countDocuments({
              "items.product": product._id,
            }),
            0,
          );
        },
      );

      await t.test(
        "an admin form loaded before checkout cannot restore sold stock",
        async () => {
          const { product, body } = await fixture(3);

          await placeOrder(user, body, randomUUID());

          product.variants[0].stock = 99;

          await assert.rejects(
            saveInventoryProduct(product, 0),
            (error) => error.statusCode === 409,
          );

          assert.equal(
            (await Product.findById(product._id)).stock,
            2,
          );
        },
      );
    } finally {
      if (
        mongoose.connection.name === database &&
        /^perfume_phase3_test_[a-f0-9]{32}$/.test(database)
      ) {
        await mongoose.connection.dropDatabase();
      }

      await mongoose.disconnect();

      if (previousCities === undefined) {
        delete process.env.PERFUME_DELIVERY_CITIES;
      } else {
        process.env.PERFUME_DELIVERY_CITIES = previousCities;
      }
    }
  },
);