import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import ReturnCase from "../models/ReturnCase.js";
import PaymentAttempt from "../models/PaymentAttempt.js";
import { createReturn, updateReturn } from "../services/returnService.js";
import { applyInquiry } from "../services/paymentService.js";

test(
  "replica-set payment failure and concurrent return/refund writes",
  { skip: !process.env.PHASE8_TEST_MONGO_URI, timeout: 120000 },
  async (t) => {
    const database = `perfume_phase8_test_${randomUUID().replaceAll("-", "")}`,
      oldEmail = process.env.EMAIL_ENABLED;
    process.env.EMAIL_ENABLED = "false";
    try {
      await mongoose.connect(process.env.PHASE8_TEST_MONGO_URI, {
        dbName: database,
        serverSelectionTimeoutMS: 10000,
      });
      for (const Model of [
        Order,
        Product,
        Category,
        ReturnCase,
        PaymentAttempt,
      ])
        await Model.createIndexes();
      const category = await Category.create({
        name: "Finance test",
        slug: "finance-test",
      });
      const user = new mongoose.Types.ObjectId(),
        actor = new mongoose.Types.ObjectId();
      async function fixture() {
        const product = await Product.create({
          name: "Test perfume",
          slug: `test-${randomUUID()}`,
          category: category._id,
          price: 1000,
          stock: 18,
        });
        const order = await Order.create({
          user,
          checkoutVersion: 3,
          orderNumber: `TEST-${randomUUID()}`,
          orderStatus: "delivered",
          paymentStatus: "paid",
          paidAmount: 2000,
          deliveredAt: new Date(),
          items: [
            {
              product: product._id,
              name: "Test perfume",
              price: 1000,
              quantity: 2,
            },
          ],
          subtotal: 2000,
          total: 2000,
          deliveryAddress: {
            fullName: "Test",
            phone: "03001234567",
            line1: "Test Road",
            city: "Karachi",
          },
        });
        return { order, product };
      }
      await t.test(
        "parallel same-key creation, receipt and refund are committed once",
        async () => {
          const { order, product } = await fixture(),
            id = String(order._id);
          const body = {
            actionKey: randomUUID(),
            reason: "Wrong fragrance",
            lines: [{ index: 0, quantity: 1 }],
          };
          const [a, b] = await Promise.all([
            createReturn(id, user, body),
            createReturn(id, user, body),
          ]);
          assert.equal(a._id, b._id);
          assert.equal(await ReturnCase.countDocuments({ order: id }), 1);
          await updateReturn(id, a._id, actor, {
            actionKey: randomUUID(),
            action: "approve",
            revision: 0,
            note: "Return accepted",
          });
          const receive = {
            actionKey: randomUUID(),
            action: "receive",
            revision: 1,
            note: "Sealed and inspected",
            restock: [true],
            confirmed: true,
          };
          await Promise.all([
            updateReturn(id, a._id, actor, receive),
            updateReturn(id, a._id, actor, receive),
          ]);
          assert.equal((await Product.findById(product._id)).stock, 19);
          const refund = {
            actionKey: randomUUID(),
            action: "refund_complete",
            revision: 2,
            note: "Refund receipt verified",
            reference: "TEST-REFUND-123",
            confirmed: true,
          };
          await Promise.all([
            updateReturn(id, a._id, actor, refund),
            updateReturn(id, a._id, actor, refund),
          ]);
          assert.equal((await Order.findById(id)).refundAmount, 1000);
          await assert.rejects(
            createReturn(id, user, {
              ...body,
              actionKey: randomUUID(),
              lines: [{ index: 0, quantity: 2 }],
            }),
            /quantity/,
          );
        },
      );
      await t.test(
        "different concurrent return requests cannot over-reserve purchased quantities",
        async () => {
          const { order } = await fixture();
          const body = () => ({
            actionKey: randomUUID(),
            reason: "Wrong fragrance",
            lines: [{ index: 0, quantity: 2 }],
          });
          const result = await Promise.allSettled([
            createReturn(String(order._id), user, body()),
            createReturn(String(order._id), user, body()),
          ]);
          assert.equal(
            result.filter((row) => row.status === "fulfilled").length,
            1,
          );
        },
      );
      await t.test(
        "a failed order save rolls back restock and financial status",
        async () => {
          const { order, product } = await fixture();
          order.orderStatus = "placed";
          order.paymentStatus = "pending";
          order.paymentMethod = "easypaisa";
          order.paidAmount = 0;
          await order.save();
          await PaymentAttempt.create({
            order: order._id,
            user,
            reference: `EP${order._id}`,
            amountMinor: 200000,
            environment: "sandbox",
            storeId: "43",
            accountNum: "test",
            state: "pending",
            checkOwner: "test-lease",
          });
          const original = Order.prototype.save;
          Order.prototype.save = async function () {
            throw new Error("simulated write failure");
          };
          try {
            await assert.rejects(
              applyInquiry(String(order._id), "test-lease", {
                state: "failed",
                status: "FAILED",
              }),
              /simulated/,
            );
          } finally {
            Order.prototype.save = original;
          }
          assert.equal((await Product.findById(product._id)).stock, 18);
          assert.equal(
            (await Order.findById(order._id)).paymentStatus,
            "pending",
          );
          assert.equal(
            (await PaymentAttempt.findOne({ order: order._id })).state,
            "pending",
          );
        },
      );
    } finally {
      if (
        mongoose.connection.name === database &&
        /^perfume_phase8_test_[a-f0-9]{32}$/.test(database)
      )
        await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
      if (oldEmail === undefined) delete process.env.EMAIL_ENABLED;
      else process.env.EMAIL_ENABLED = oldEmail;
    }
  },
);
