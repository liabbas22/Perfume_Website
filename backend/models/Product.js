import mongoose from "mongoose";
import { createSlug } from "../utils/slug.js";

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    alt: { type: String, default: "", trim: true, maxlength: 180 },
    position: { type: Number, default: 0, min: 0 },
  },
  { _id: true },
);

const variantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    size: { type: String, default: "", trim: true, maxlength: 40 },
    sku: { type: String, default: "", trim: true, uppercase: true },
    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, default: null, min: 0 },
    stock: { type: Number, default: 0, min: 0 },
    isDefault: { type: Boolean, default: false },
    isAvailable: { type: Boolean, default: true },
  },
  { _id: true },
);

const legacyOptionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    actualPrice: { type: Number, required: true, min: 0 },
    discountPrice: { type: Number, min: 0 },
    tag: { type: String, default: "", trim: true },
  },
  { _id: true },
);

const addOnSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    isAvailable: { type: Boolean, default: true },
  },
  { _id: true },
);

const comboItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    quantity: { type: Number, default: 1, min: 1 },
    label: { type: String, default: "", trim: true },
    optionName: { type: String, default: "", trim: true },
  },
  { _id: true },
);

const availabilityScheduleSchema = new mongoose.Schema(
  {
    isEnabled: { type: Boolean, default: false },
    days: { type: [Number], default: [] },
    startTime: { type: String, default: "", trim: true },
    endTime: { type: String, default: "", trim: true },
    message: { type: String, default: "", trim: true, maxlength: 140 },
  },
  { _id: false },
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      maxlength: [160, "Product name cannot exceed 160 characters"],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    sku: {
      type: String,
      default: undefined,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
    },
    description: { type: String, default: "", trim: true },
    shortDescription: {
      type: String,
      default: "",
      trim: true,
      maxlength: [320, "Short description cannot exceed 320 characters"],
    },
    productType: {
      type: String,
      enum: [
        "perfume",
        "attar",
        "oud-attar",
        "bakhoor",
        "bakhoor-wood",
        "electric-burner",
        "non-electric-burner",
        "accessory",
        "other",
      ],
      default: "other",
      index: true,
    },
    brand: {
      type: String,
      default: "",
      trim: true,
      maxlength: 100,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, default: null, min: 0 },
    image: { type: String, default: "", trim: true },
    images: { type: [imageSchema], default: [] },
    variants: { type: [variantSchema], default: [] },
    options: { type: [legacyOptionSchema], default: [] },
    stock: { type: Number, default: 0, min: 0 },
    inventoryVersion: { type: Number, default: 0, min: 0 },
    lowStockThreshold: { type: Number, default: 5, min: 0 },
    gender: {
      type: String,
      enum: ["men", "women", "unisex", "not-applicable"],
      default: "unisex",
    },
    concentration: {
      type: String,
      enum: [
        "EDT",
        "EDP",
        "Parfum",
        "Attar",
        "Pure Oil",
        "Home Fragrance",
        "Not Applicable",
      ],
      default: "Not Applicable",
    },
    fragranceFamily: { type: [String], default: [] },
    fragranceNotes: {
      top: { type: [String], default: [] },
      middle: { type: [String], default: [] },
      base: { type: [String], default: [] },
    },
    occasions: { type: [String], default: [] },
    ingredients: { type: [String], default: [] },
    highlights: { type: [String], default: [] },
    tags: { type: [String], default: [] },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    isAvailable: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false, index: true },
    isPopular: { type: Boolean, default: false },
    isBestSeller: { type: Boolean, default: false, index: true },
    isNewArrival: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: ["draft", "active", "archived"],
      default: "active",
      index: true,
    },
    displayOrder: { type: Number, default: 0 },
    seo: {
      title: { type: String, default: "", trim: true, maxlength: 70 },
      description: {
        type: String,
        default: "",
        trim: true,
        maxlength: 170,
      },
      keywords: { type: [String], default: [] },
    },

    // Retained for compatibility with existing restaurant records.
    addOns: { type: [addOnSchema], default: [] },
    availabilitySchedule: {
      type: availabilityScheduleSchema,
      default: () => ({}),
    },
    isComboMeal: { type: Boolean, default: false },
    comboItems: { type: [comboItemSchema], default: [] },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

productSchema.pre("validate", function setDerivedProductFields() {
  if (!this.slug && this.name) {
    this.slug = createSlug(this.name, "product");
  }

  if (this.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(this.slug)) {
    this.invalidate(
      "slug",
      "Use lowercase letters, numbers and hyphens for the slug",
    );
  }

  if (this.sku === "") {
    this.sku = undefined;
  }

  if (!this.image && this.images?.length) {
    this.image = this.images[0].url;
  }

  if (this.variants?.length) {
    const defaultVariant =
      this.variants.find((variant) => variant.isDefault) ||
      this.variants[0];

    if (
      this.variants.filter((variant) => variant.isDefault).length > 1
    ) {
      this.invalidate("variants", "Choose only one default variant");
    }

    const skus = this.variants
      .map((variant) => variant.sku)
      .filter(Boolean);

    if (new Set(skus).size !== skus.length) {
      this.invalidate(
        "variants",
        "Variant SKUs must be different within a product",
      );
    }

    const ids = this.variants.map((variant) => String(variant._id));

    if (new Set(ids).size !== ids.length) {
      this.invalidate("variants", "Variant IDs must be different");
    }

    defaultVariant.isDefault = true;
    this.price = defaultVariant.price;
    this.compareAtPrice = defaultVariant.compareAtPrice;

    this.stock = this.variants.reduce(
      (total, variant) => total + Number(variant.stock || 0),
      0,
    );
  }

  for (const variant of this.variants || []) {
    if (!Number.isInteger(variant.stock)) {
      this.invalidate("variants", "Variant stock must be a whole number");
    }

    if (
      variant.compareAtPrice !== null &&
      variant.compareAtPrice <= variant.price
    ) {
      this.invalidate(
        "variants",
        "Variant compare price must exceed its selling price",
      );
    }
  }

  if (
    this.compareAtPrice !== null &&
    this.compareAtPrice <= this.price
  ) {
    this.invalidate(
      "compareAtPrice",
      "Compare price must exceed selling price",
    );
  }
});

productSchema.virtual("isOnSale").get(function isOnSale() {
  return Boolean(
    this.compareAtPrice &&
    this.compareAtPrice > 0 &&
    this.compareAtPrice > this.price,
  );
});

productSchema.virtual("inStock").get(function inStock() {
  return (
    this.status === "active" &&
    this.isAvailable &&
    (
      this.variants.length
        ? this.variants.some(
            (variant) => variant.isAvailable && variant.stock > 0,
          )
        : this.stock > 0
    )
  );
});

productSchema.index({
  name: "text",
  description: "text",
  shortDescription: "text",
  tags: "text",
  fragranceFamily: "text",
});

productSchema.index({
  status: 1,
  productType: 1,
  category: 1,
  isAvailable: 1,
});

productSchema.index({
  isFeatured: -1,
  isBestSeller: -1,
  isNewArrival: -1,
  displayOrder: 1,
  createdAt: -1,
});

export default mongoose.models.Product ||
  mongoose.model("Product", productSchema);