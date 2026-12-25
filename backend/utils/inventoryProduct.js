import Product from "../models/Product.js";
import { fail } from "./checkoutRules.js";

export async function saveInventoryProduct(product, expectedVersion) {
  if (product.isNew) {
    return product.save();
  }

  if (
    !Number.isSafeInteger(expectedVersion) ||
    expectedVersion < 0 ||
    expectedVersion !== product.inventoryVersion
  ) {
    fail(
      "Product changed. Reload it before saving or export fresh data before importing",
      409,
    );
  }

  const previous = await Product.findById(product._id).lean();

  if (!previous || (previous.inventoryVersion || 0) !== expectedVersion) {
    fail("Product changed. Reload before saving", 409);
  }

  const ids = new Set(
    product.variants.map((variant) => String(variant._id)),
  );

  if (
    (previous.variants || []).some(
      (variant) => !ids.has(String(variant._id)),
    )
  ) {
    fail(
      "Existing variants cannot be removed. Mark them unavailable instead",
      409,
    );
  }

  if (!(previous.variants || []).length && product.variants.length) {
    const { default: Order } = await import("../models/Order.js");

    if (await Order.exists({ "items.product": product._id })) {
      fail(
        "This product has order history. Create a new product for its variants",
        409,
      );
    }
  }

  await product.validate();

  const data = product.toObject({ virtuals: false });

  for (const key of [
    "_id",
    "createdAt",
    "updatedAt",
    "inventoryVersion",
  ]) {
    delete data[key];
  }

  const versionFilter =
    expectedVersion === 0
      ? {
          $or: [
            { inventoryVersion: 0 },
            { inventoryVersion: { $exists: false } },
          ],
        }
      : { inventoryVersion: expectedVersion };

  const unset = product.sku === undefined ? { sku: 1 } : {};

  if (product.sku === undefined) {
    delete data.sku;
  }

  const updated = await Product.findOneAndUpdate(
    { _id: product._id, ...versionFilter },
    {
      $set: data,
      $inc: { inventoryVersion: 1 },
      ...(Object.keys(unset).length ? { $unset: unset } : {}),
    },
    { new: true, runValidators: true },
  );

  if (!updated) {
    fail(
      "Stock or product details changed while saving. Reload and try again",
      409,
    );
  }

  return updated;
}