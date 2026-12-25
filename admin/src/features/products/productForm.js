export const newVariant = () => ({
  clientId: `${Date.now()}-${Math.random()}`,
  name: "",
  size: "",
  sku: "",
  price: "",
  compareAtPrice: "",
  stock: "0",
  isDefault: false,
  isAvailable: true,
});

export const emptyProduct = (category = "") => ({
  inventoryVersion: 0,
  name: "",
  slug: "",
  sku: "",
  category,
  brand: "",
  productType: "perfume",
  description: "",
  shortDescription: "",
  image: "",
  images: [],
  variants: [],
  price: "",
  compareAtPrice: "",
  stock: "0",
  lowStockThreshold: "5",
  displayOrder: "0",
  gender: "unisex",
  concentration: "EDP",
  fragranceFamily: "",
  tags: "",
  occasions: "",
  ingredients: "",
  highlights: "",
  fragranceNotes: { top: "", middle: "", base: "" },
  seo: { title: "", description: "", keywords: "" },
  status: "draft",
  isAvailable: true,
  isFeatured: false,
  isBestSeller: false,
  isNewArrival: false,
});
const asText = (value) =>
  Array.isArray(value) ? value.join(", ") : value || "";
const asList = (value) =>
  asText(value)
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
const listKeys = [
  "tags",
  "fragranceFamily",
  "occasions",
  "ingredients",
  "highlights",
];

export function toProductEditor(product) {
  const values = {
    ...emptyProduct(),
    ...product,
    category: product.category?._id || product.category || "",
  };
  for (const key of listKeys) values[key] = asText(product[key]);
  values.fragranceNotes = Object.fromEntries(
    ["top", "middle", "base"].map((key) => [
      key,
      asText(product.fragranceNotes?.[key]),
    ]),
  );
  values.seo = {
    title: product.seo?.title || "",
    description: product.seo?.description || "",
    keywords: asText(product.seo?.keywords),
  };
  values.variants = (product.variants || []).map((variant) => ({
    ...variant,
    compareAtPrice: variant.compareAtPrice ?? "",
  }));
  values.images = product.images || [];
  values.compareAtPrice = product.compareAtPrice ?? "";
  return { id: product._id, values };
}

export function createProductPayload(values) {
  const payload = { inventoryVersion: Number(values.inventoryVersion || 0) };
  for (const key of [
    "name",
    "slug",
    "sku",
    "category",
    "brand",
    "productType",
    "description",
    "shortDescription",
    "image",
    "gender",
    "concentration",
    "status",
  ])
    payload[key] = values[key] || "";
  for (const key of [
    "isAvailable",
    "isFeatured",
    "isBestSeller",
    "isNewArrival",
  ])
    payload[key] = values[key] === true;
  for (const key of listKeys) payload[key] = asList(values[key]);
  payload.fragranceNotes = Object.fromEntries(
    ["top", "middle", "base"].map((key) => [
      key,
      asList(values.fragranceNotes[key]),
    ]),
  );
  payload.seo = { ...values.seo, keywords: asList(values.seo.keywords) };
  payload.images = values.images.map(({ _id, url, alt }, position) => ({
    ...(_id ? { _id } : {}),
    url,
    alt,
    position,
  }));
  payload.variants = values.variants.map(({ clientId, ...variant }) => ({
    ...variant,
    compareAtPrice:
      variant.compareAtPrice === "" ? null : variant.compareAtPrice,
  }));
  for (const key of ["displayOrder", "lowStockThreshold"])
    payload[key] = values[key];
  if (!values.variants.length) {
    payload.price = values.price;
    payload.stock = values.stock;
    payload.compareAtPrice =
      values.compareAtPrice === "" ? null : values.compareAtPrice;
  }
  return payload;
}
