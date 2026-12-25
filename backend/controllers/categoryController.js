import Category from "../models/Category.js";
import Product from "../models/Product.js";
import { normalizeCategoryPayload } from "../utils/catalogPayload.js";
import asyncHandler from "../utils/asyncHandler.js";

export const getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find(
    { isActive: true },
  ).sort({ displayOrder: 1, name: 1 });
  res.json(categories);
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await Category.create(normalizeCategoryPayload(req.body));
  res.status(201).json(category);
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) return res.status(404).json({ message: "Category not found" });
  category.set(normalizeCategoryPayload(req.body));
  await category.save();
  res.json(category);
});

export const deleteCategory = asyncHandler(async (req, res) => {
  if (await Product.exists({ category: req.params.id })) return res.status(409).json({ message: "Reassign this category's products before deleting it, or deactivate the category." });
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) return res.status(404).json({ message: "Category not found" });
  res.json({ message: "Category deleted" });
});

export const getAdminCategories = asyncHandler(async (_req, res) => {
  res.json(await Category.find().sort({ displayOrder: 1, name: 1 }));
});
