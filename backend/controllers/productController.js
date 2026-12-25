import { saveInventoryProduct } from "../utils/inventoryProduct.js";
import mongoose from "mongoose";
import { normalizeProductPayload } from "../utils/catalogPayload.js";
import Category from "../models/Category.js";
import Product from "../models/Product.js";
import asyncHandler from "../utils/asyncHandler.js";
import { emitStockAlert } from "../utils/stockAlerts.js";
import {
  productPayloadWithAvailability,
} from "../utils/productAvailability.js";

// Checkout uses catalog prices without restaurant offer enrichment.
const productResponse = async (products) =>
  products.map((product) => productPayloadWithAvailability(product));

const cleanString = (value) =>
  typeof value === "string" ? value.trim() : "";

const resolveCategoryId = async (entry) => {
  const rawCategory =
    entry.category?._id || entry.category || entry.categoryId;

  if (rawCategory && mongoose.isValidObjectId(rawCategory)) {
    return rawCategory;
  }

  const categoryName = cleanString(
    entry.categoryName || entry.category?.name,
  );

  if (!categoryName) return null;

  const category = await Category.findOne({ name: categoryName });

  return category?._id || null;
};

export const getProducts = asyncHandler(async (req, res) => {
  const {
    category,
    search,
    available,
    featured,
    popular,
    combo,
    page = 1,
    limit = 24,
  } = req.query;

  const filter = req.catalogAdmin
    ? {}
    : {
        status: "active",
        isAvailable: true,
        category: {
          $in: await Category.find({ isActive: true }).distinct("_id"),
        },
      };

  if (category) {
    const matched = await Category.findOne({
      ...(mongoose.isValidObjectId(category)
        ? { _id: category }
        : { slug: category }),
      ...(req.catalogAdmin ? {} : { isActive: true }),
    });

    filter.category = matched?._id || { $in: [] };
  }

  if (req.catalogAdmin && available !== undefined) {
    filter.isAvailable = available === "true";
  }

  if (featured !== undefined) {
    filter.isFeatured = featured === "true";
  }

  if (popular !== undefined) {
    filter.isPopular = popular === "true";
  }

  if (combo !== undefined) {
    filter.isComboMeal = combo === "true";
  }

  if (search?.trim()) {
    filter.$text = { $search: search.trim() };
  }

  if (
    ![page, limit].every(
      (value) =>
        Number.isInteger(Number(value)) &&
        Number(value) > 0,
    )
  ) {
    return res.status(400).json({
      message: "Page and limit must be positive integers",
    });
  }

  for (const key of ["productType", "gender", "concentration"]) {
    if (req.query[key]) {
      filter[key] = req.query[key];
    }
  }

  if (req.catalogAdmin && req.query.status) {
    filter.status = req.query.status;
  }

  if (req.query.bestSeller !== undefined) {
    filter.isBestSeller = req.query.bestSeller === "true";
  }

  if (req.query.newArrival !== undefined) {
    filter.isNewArrival = req.query.newArrival === "true";
  }

  if (
    req.query.minPrice !== undefined ||
    req.query.maxPrice !== undefined
  ) {
    filter.price = {};

    for (const [key, operator] of [
      ["minPrice", "$gte"],
      ["maxPrice", "$lte"],
    ]) {
      if (req.query[key] === undefined) continue;

      const value = Number(req.query[key]);

      if (
        req.query[key] === "" ||
        !Number.isFinite(value) ||
        value < 0
      ) {
        return res.status(400).json({
          message: "Invalid price range",
        });
      }

      filter.price[operator] = value;
    }

    if (filter.price.$gte > filter.price.$lte) {
      return res.status(400).json({
        message: "Minimum price exceeds maximum price",
      });
    }
  }

  const sorts = {
    featured: {
      displayOrder: 1,
      isFeatured: -1,
      createdAt: -1,
      _id: 1,
    },
    "price-asc": { price: 1, _id: 1 },
    "price-desc": { price: -1, _id: 1 },
    "name-asc": { name: 1, _id: 1 },
    "name-desc": { name: -1, _id: 1 },
    "date-asc": { createdAt: 1, _id: 1 },
    "date-desc": { createdAt: -1, _id: 1 },
  };

  const sort = req.query.sort || "featured";

  if (!Object.hasOwn(sorts, sort)) {
    return res.status(400).json({
      message: "Unsupported sort order",
    });
  }

  const currentPage = Math.max(Number(page), 1);
  const pageSize = Math.min(Math.max(Number(limit), 1), 100);

  const [productDocs, total] = await Promise.all([
    Product.find(filter)
      .populate("category")
      .populate("comboItems.product", "name price image options")
      .sort(sorts[sort])
      .skip((currentPage - 1) * pageSize)
      .limit(pageSize),
    Product.countDocuments(filter),
  ]);

  const products = req.catalogAdmin
    ? productDocs
    : await productResponse(productDocs);

  res.json({
    products,
    pagination: {
      page: currentPage,
      limit: pageSize,
      total,
      pages: Math.ceil(total / pageSize),
    },
  });
});

export const getProductById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      message: "Invalid product ID",
    });
  }

  const product = await Product.findOne({
    _id: req.params.id,
    status: "active",
    isAvailable: true,
    category: {
      $in: await Category.find({ isActive: true }).distinct("_id"),
    },
  })
    .populate("category")
    .populate("comboItems.product", "name price image options");

  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  res.json((await productResponse([product]))[0]);
});

export const createProduct = asyncHandler(async (req, res) => {
  const payload = normalizeProductPayload(req.body);

  await validateCategory(payload.category);

  const product = await Product.create(payload);

  emitStockAlert(req, product);

  res.status(201).json(product);
});

export const updateProduct = asyncHandler(async (req, res) => {
  const currentProduct = await Product.findById(req.params.id);

  if (!currentProduct) {
    return res.status(404).json({ message: "Product not found" });
  }

  const previousStock = currentProduct.stock;
  const payload = normalizeProductPayload(req.body);

  if (payload.category) {
    await validateCategory(payload.category);
  }

  for (const key of ["seo", "fragranceNotes"]) {
    if (payload[key]) {
      payload[key] = {
        ...currentProduct.toObject()[key],
        ...payload[key],
      };
    }
  }

  currentProduct.set(payload);

  const product = await saveInventoryProduct(
    currentProduct,
    req.body.inventoryVersion,
  );

  await product.populate("category");

  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  emitStockAlert(req, product, previousStock);

  res.json(product);
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        status: "archived",
        isAvailable: false,
      },
      $inc: {
        inventoryVersion: 1,
      },
    },
    { new: true },
  );

  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  res.json({ message: "Product archived" });
});

export const exportProducts = asyncHandler(async (_req, res) => {
  const products = await Product.find()
    .populate("category", "name")
    .populate("comboItems.product", "name options")
    .sort({ displayOrder: 1, name: 1 })
    .lean();

  const payload = products.map((product) => ({
    ...product,
    id: product._id,
    inventoryVersion: product.inventoryVersion || 0,
    name: product.name,
    description: product.description,
    price: product.price,
    image: product.image,
    category: product.category?._id || product.category,
    categoryName: product.category?.name || "",
    stock: product.stock,
    tags: product.tags || [],
    options: product.options || [],
    addOns: product.addOns || [],
    availabilitySchedule: product.availabilitySchedule || {},
    isAvailable: product.isAvailable !== false,
    isFeatured: product.isFeatured === true,
    isPopular: product.isPopular === true,
    isComboMeal: product.isComboMeal === true,
    comboItems: (product.comboItems || []).map((item) => ({
      product: item.product?._id || item.product,
      productName: item.product?.name || item.label || "",
      quantity: item.quantity || 1,
      label: item.label || item.product?.name || "",
      optionName: item.optionName || "",
    })),
    displayOrder: product.displayOrder || 0,
  }));

  res.setHeader(
    "Content-Disposition",
    `attachment; filename="perfume-products-${Date.now()}.json"`,
  );

  res.json(payload);
});

export const importProducts = asyncHandler(async (req, res) => {
  const entries = Array.isArray(req.body)
    ? req.body
    : Array.isArray(req.body.products)
      ? req.body.products
      : [];

  if (!entries.length || entries.length > 500) {
    return res.status(400).json({
      message: "Import between 1 and 500 products at a time",
    });
  }

  const result = {
    created: 0,
    updated: 0,
    failed: 0,
    errors: [],
  };

  for (const [index, entry] of entries.entries()) {
    try {
      const category = await resolveCategoryId(entry);

      if (!category) {
        throw new Error("Category could not be matched");
      }

      const payload = normalizeProductPayload({
        ...entry,
        category: String(category),
      });

      if (!payload.name) {
        throw new Error("Product name is required");
      }

      await validateCategory(category);

      const id = entry.id || entry._id;

      let existing =
        id && mongoose.isValidObjectId(id)
          ? await Product.findById(id)
          : null;

      if (!existing && payload.slug) {
        existing = await Product.findOne({ slug: payload.slug });
      }

      if (!existing) {
        existing = await Product.findOne({
          name: payload.name,
          category,
        });
      }

      const product = existing || new Product();

      product.set(payload);

      await saveInventoryProduct(product, entry.inventoryVersion);

      if (existing) {
        result.updated += 1;
      } else {
        result.created += 1;
      }

      emitStockAlert(req, product);
    } catch (error) {
      result.failed += 1;

      result.errors.push({
        row: index + 1,
        name: entry?.name || "",
        message: error.message || "Product could not be imported",
      });
    }
  }

  res.json(result);
});

const validateCategory = async (id) => {
  if (
    !mongoose.isValidObjectId(id) ||
    !(await Category.exists({ _id: id }))
  ) {
    throw Object.assign(
      new Error("Select an existing category"),
      { statusCode: 400 },
    );
  }
};

export const getAdminProducts = (req, res, next) => {
  req.catalogAdmin = true;
  return getProducts(req, res, next);
};

export const getProductBySlug = asyncHandler(async (req, res) => {
  const product = await Product.findOne({
    slug: req.params.slug,
    status: "active",
    isAvailable: true,
    category: {
      $in: await Category.find({ isActive: true }).distinct("_id"),
    },
  }).populate("category");

  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  res.json((await productResponse([product]))[0]);
});