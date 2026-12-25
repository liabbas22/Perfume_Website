import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Product from "../models/Product.js";
import Category from "../models/Category.js";
import { normalizeProductPayload } from "../utils/catalogPayload.js";
import { getProducts, getAdminProducts, updateProduct, getProductBySlug } from "../controllers/productController.js";
import { deleteCategory } from "../controllers/categoryController.js";
import { productAvailability } from "../utils/productAvailability.js";
import { emitStockAlert } from "../utils/stockAlerts.js";

const category = new mongoose.Types.ObjectId();
const sample = () => new Product({ name: "Mughal", category, variants: [
  { name: "30 ml", sku: "MUG-30", size: "30 ml", price: 5000, stock: 4 },
  { name: "100 ml", sku: "MUG-100", size: "100 ml", price: 11000, stock: 2, isDefault: true },
] });
const invoke = (handler, overrides = {}) => new Promise((resolve, reject) => {
  let status = 200;
  handler({ query: {}, params: {}, app: { get: () => null }, ...overrides }, {
    status(value) { status = value; return this; },
    json(body) { resolve({ status, body }); },
  }, reject);
});

test("category generates a stable slug and validates required fields", async () => {
  const document = new Category({ name: "Oud & Attar" });
  await document.validate();
  assert.equal(document.slug, "oud-attar");
  document.name = "New name";
  await document.validate();
  assert.equal(document.slug, "oud-attar");
  await assert.rejects(new Category({}).validate());
});
test("variants derive price, compare price and total stock without changing their IDs", async () => {
  const product = sample();
  const ids = product.variants.map((variant) => String(variant._id));
  await product.validate();
  assert.equal(product.price, 11000);
  assert.equal(product.stock, 6);
  product.set(normalizeProductPayload({ variants: product.toObject().variants.map((variant) => ({ ...variant, stock: 5 })) }));
  await product.validate();
  assert.deepEqual(product.variants.map((variant) => String(variant._id)), ids);
  assert.equal(product.stock, 10);
});
test("ambiguous defaults, duplicate SKUs and misleading compare prices are rejected", async () => {
  for (const mutate of [
    (product) => { product.variants[0].isDefault = true; },
    (product) => { product.variants[0].sku = "mug-100"; },
    (product) => { product.variants[0].compareAtPrice = 100; },
  ]) {
    const product = sample(); mutate(product);
    await assert.rejects(product.validate());
  }
});
test("invalid quantities and prices are rejected rather than silently changed", () => {
  for (const stock of [-1, 1.5, "abc", ""]) assert.throws(() => normalizeProductPayload({ stock }));
  assert.throws(() => normalizeProductPayload({ variants: [{ name: "30ml", price: -1 }] }));
});
test("PATCH only accepts supplied catalog fields and cannot overwrite ratings", () => {
  assert.deepEqual(normalizeProductPayload({ name: " Updated ", averageRating: 5, stockRestored: true }), { name: "Updated" });
});
test("public availability respects draft status and available variant stock", async () => {
  const product = sample(); await product.validate();
  assert.equal(product.inStock, true);
  product.variants.forEach((variant) => { variant.isAvailable = false; });
  assert.equal(product.inStock, false);
  product.status = "draft";
  assert.equal(productAvailability(product).isOrderable, false);
});
test("public listing enforces visibility even when all/status flags are passed", async (t) => {
  let filter;
  t.mock.method(Category, "find", () => ({ distinct: async () => [category] }));
  t.mock.method(Product, "find", (value) => {
    filter = value;
    const query = { populate: () => query, sort: () => query, skip: () => query, limit: async () => [] };
    return query;
  });
  t.mock.method(Product, "countDocuments", async () => 0);
  const result = await invoke(getProducts, { query: { all: "true", status: "draft", available: "false" } });
  assert.equal(result.status, 200);
  assert.equal(filter.status, "active");
  assert.equal(filter.isAvailable, true);
  assert.deepEqual(filter.category, { $in: [category] });
});
test("admin listing includes drafts and invalid pagination returns 400", async (t) => {
  let filter;
  t.mock.method(Product, "find", (value) => {
    filter = value;
    const query = { populate: () => query, sort: () => query, skip: () => query, limit: async () => [] };
    return query;
  });
  t.mock.method(Product, "countDocuments", async () => 0);
  await invoke(getAdminProducts);
  assert.deepEqual(filter, {});
  assert.equal((await invoke(getAdminProducts, { query: { page: "oops" } })).status, 400);
});
test("editing one field preserves variants and existing SEO metadata", async (t) => {
  const product = sample(); await product.validate();
  product.seo = { title: "Original", description: "Keep this" };
  const id = String(product.variants[0]._id);
  t.mock.method(Product, "findById", async () => product);
  t.mock.method(product, "save", async () => { await product.validate(); return product; });
  t.mock.method(product, "populate", async () => product);
  const result = await invoke(updateProduct, { params: { id: String(product._id) }, body: { seo: { title: "Changed" } } });
  assert.equal(result.body.seo.title, "Changed");
  assert.equal(result.body.seo.description, "Keep this");
  assert.equal(String(result.body.variants[0]._id), id);
});
test("slug detail enforces active visibility", async (t) => {
  let filter;
  t.mock.method(Category, "find", () => ({ distinct: async () => [category] }));
  t.mock.method(Product, "findOne", (value) => { filter = value; return { populate: async () => null }; });
  assert.equal((await invoke(getProductBySlug, { params: { slug: "hidden-perfume" } })).status, 404);
  assert.equal(filter.status, "active");
  assert.equal(filter.slug, "hidden-perfume");
});
test("categories used by products cannot be deleted", async (t) => {
  t.mock.method(Product, "exists", async () => ({ _id: category }));
  assert.equal((await invoke(deleteCategory, { params: { id: String(category) } })).status, 409);
});

test("stock alerts respect a product's configured threshold", () => {
  const events = [];
  const req = { app: { get: () => ({ to: () => ({ emit: (name, payload) => events.push({ name, payload }) }) }) } };
  emitStockAlert(req, { _id: category, stock: 8, lowStockThreshold: 10 }, 12);
  assert.equal(events.length, 1);
  assert.equal(events[0].payload.threshold, 10);
  emitStockAlert(req, { _id: category, stock: 3, lowStockThreshold: 2 }, 4);
  assert.equal(events.length, 1);
});
