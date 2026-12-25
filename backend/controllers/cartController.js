import Order from "../models/Order.js";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  fail,
  normalizeItems,
  priceLines,
  objectId,
} from "../utils/checkoutRules.js";

const intent = (item) => ({
  productId: String(item.product),
  variantId: item.variantId ? String(item.variantId) : null,
  quantity: item.quantity,
});
async function load(user) {
  let cart = await Cart.findOne({ user });
  if (!cart) {
    try {
      cart = await Cart.create({ user, catalogVersion: 3 });
    } catch (error) {
      if (error.code !== 11000) throw error;
      cart = await Cart.findOne({ user });
    }
  }
  return cart;
}
async function save(cart, lines) {
  cart.items = lines.map((line) => ({
    product: line.productId,
    variantId: line.variantId,
    quantity: line.quantity,
  }));
  cart.catalogVersion = 3;
  try {
    await cart.save();
  } catch (error) {
    if (error.name === "VersionError")
      fail("Cart changed in another request. Reload it", 409);
    throw error;
  }
}
async function payload(cart) {
  // Hydrated defaults must not classify a legacy stored document as migrated.
  if (cart.$isDefault("catalogVersion"))
    return {
      _id: cart._id,
      items: [],
      needsMigration: true,
      message: "Replace your old cart with PUT /api/cart",
    };
  const lines = cart.items.map(intent);
  const products = await Product.find({
    _id: { $in: lines.map((line) => line.productId) },
  })
    .populate("category", "isActive")
    .lean();
  const issues = [];
  const items = lines.map((line) => {
    try {
      return { ...line, ...priceLines([line], products)[0], available: true };
    } catch (error) {
      issues.push({ ...line, message: error.message });
      return { ...line, available: false };
    }
  });
  return {
    _id: cart._id,
    catalogVersion: 3,
    revision: cart.__v || 0,
    items,
    issues,
    comboSuggestions: [],
  };
}
export const getUserCart = asyncHandler(async (req, res) =>
  res.json(await payload(await load(req.user._id))),
);
export const replaceCart = asyncHandler(async (req, res) => {
  const lines = normalizeItems(req.body?.items, true);
  const cart = await load(req.user._id);
  await save(cart, lines);
  res.json(await payload(cart));
});
export const addItem = asyncHandler(async (req, res) => {
  const [line] = normalizeItems([
    { ...req.body, quantity: req.body?.quantity ?? 1 },
  ]);
  const cart = await load(req.user._id);
  if (cart.$isDefault("catalogVersion"))
    fail("Replace the old cart first with PUT /api/cart", 409);
  const lines = normalizeItems([...cart.items.map(intent), line]);
  await save(cart, lines);
  res.json(await payload(cart));
});
export const updateItem = asyncHandler(async (req, res) => {
  const [line] = normalizeItems([
    { ...req.body, productId: req.params.productId },
  ]);
  const cart = await load(req.user._id);
  if (cart.$isDefault("catalogVersion"))
    fail("Replace the old cart first", 409);
  const lines = cart.items.map(intent);
  const index = lines.findIndex(
    (row) =>
      row.productId === line.productId && row.variantId === line.variantId,
  );
  if (index < 0) fail("Cart line not found", 404);
  lines[index] = line;
  await save(cart, lines);
  res.json(await payload(cart));
});
export const removeItem = asyncHandler(async (req, res) => {
  if (
    !objectId(req.params.productId) ||
    (req.query.variantId && !objectId(req.query.variantId))
  )
    fail("Invalid product or variant ID");
  const cart = await load(req.user._id);
  if (cart.$isDefault("catalogVersion"))
    fail("Replace the old cart first", 409);
  await save(
    cart,
    cart.items
      .map(intent)
      .filter(
        (line) =>
          !(
            line.productId === req.params.productId.toLowerCase() &&
            line.variantId === (req.query.variantId?.toLowerCase() || null)
          ),
      ),
  );
  res.json(await payload(cart));
});
export const clearCart = asyncHandler(async (req, res) => {
  const cart = await load(req.user._id);
  await save(cart, []);
  res.json(await payload(cart));
});

// Only clear the exact saved cart revision quoted for this confirmed order.
export const clearCheckedOutCart = asyncHandler(async (req, res) => {
  const { orderId, revision } = req.body || {};
  if (!objectId(orderId) || !Number.isSafeInteger(revision) || revision < 0)
    fail("Invalid checkout cart reference");
  const order = await Order.findOne({
    _id: orderId,
    user: req.user._id,
    checkoutVersion: 3,
  })
    .select("items")
    .lean();
  if (!order) fail("Order not found", 404);
  const cart = await Cart.findOne({
    user: req.user._id,
    catalogVersion: 3,
    __v: revision,
  }).lean();
  if (!cart) return res.json({ cleared: false });
  const canonical = (items) =>
    JSON.stringify(
      normalizeItems(
        items.map((item) => ({
          productId: String(item.product),
          variantId: item.variantId ? String(item.variantId) : null,
          quantity: item.quantity,
        })),
        true,
      ),
    );
  if (canonical(cart.items) !== canonical(order.items))
    return res.json({ cleared: false });
  const result = await Cart.updateOne(
    { _id: cart._id, user: req.user._id, __v: revision },
    { $set: { items: [] }, $inc: { __v: 1 } },
  );
  res.json({ cleared: result.modifiedCount === 1 });
});
