const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const invalid = (message) => { throw Object.assign(new Error(message), { statusCode: 400 }); };
const string = (value, field) => {
  if (typeof value !== "string") invalid(`${field} must be text`);
  return value.trim();
};
const number = (value, field, integer = false) => {
  if ((typeof value !== "number" && typeof value !== "string") || value === "" ||
      !Number.isFinite(Number(value)) || Number(value) < 0 || (integer && !Number.isInteger(Number(value)))) {
    invalid(`${field} must be a non-negative ${integer ? "integer" : "number"}`);
  }
  return Number(value);
};
const list = (value, field) => {
  const entries = typeof value === "string" ? value.split(",") : value;
  if (!Array.isArray(entries)) invalid(`${field} must be an array or comma-separated text`);
  return entries.map((entry) => string(entry, field)).filter(Boolean);
};
const rows = (value, field) => {
  if (!Array.isArray(value) || value.some((row) => !row || typeof row !== "object" || Array.isArray(row))) {
    invalid(`${field} must be an array of objects`);
  }
  return value;
};
const flag = (value, field) => {
  if (typeof value !== "boolean") invalid(`${field} must be true or false`);
  return value;
};
const nullablePrice = (value, field) => value === null || value === "" ? null : number(value, field);

// Only supplied fields are updated. Ratings, timestamps and legacy restaurant fields are never writable here.
export function normalizeProductPayload(body = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) invalid("Product body must be an object");
  const result = {};
  for (const key of ["name", "slug", "sku", "description", "shortDescription", "brand", "productType", "gender", "concentration", "status", "image"]) {
    if (own(body, key)) result[key] = string(body[key], key);
  }
  if (own(body, "category")) result.category = string(body.category, "category");
  for (const key of ["price", "stock", "displayOrder", "lowStockThreshold"]) {
    if (own(body, key)) result[key] = number(body[key], key, key !== "price");
  }
  if (own(body, "compareAtPrice")) result.compareAtPrice = nullablePrice(body.compareAtPrice, "compareAtPrice");
  for (const key of ["tags", "fragranceFamily", "occasions", "ingredients", "highlights"]) {
    if (own(body, key)) result[key] = list(body[key], key);
  }
  for (const key of ["isAvailable", "isFeatured", "isPopular", "isBestSeller", "isNewArrival"]) {
    if (own(body, key)) result[key] = flag(body[key], key);
  }
  if (own(body, "fragranceNotes")) {
    if (!body.fragranceNotes || typeof body.fragranceNotes !== "object") invalid("fragranceNotes must be an object");
    result.fragranceNotes = {};
    for (const key of ["top", "middle", "base"]) {
      if (own(body.fragranceNotes, key)) result.fragranceNotes[key] = list(body.fragranceNotes[key], key);
    }
  }
  if (own(body, "seo")) {
    if (!body.seo || typeof body.seo !== "object") invalid("seo must be an object");
    result.seo = {};
    for (const key of ["title", "description"]) {
      if (own(body.seo, key)) result.seo[key] = string(body.seo[key], key);
    }
    if (own(body.seo, "keywords")) result.seo.keywords = list(body.seo.keywords, "keywords");
  }
  if (own(body, "images")) result.images = rows(body.images, "images").map((row, index) => ({
    ...(row._id ? { _id: row._id } : {}),
    url: string(row.url, "Image URL"), alt: string(row.alt ?? "", "Image alt text"), position: index,
  }));
  if (own(body, "variants")) result.variants = rows(body.variants, "variants").map((row) => ({
    ...(row._id ? { _id: row._id } : {}),
    name: string(row.name, "Variant name"), size: string(row.size ?? "", "Variant size"),
    sku: string(row.sku ?? "", "Variant SKU"), price: number(row.price, "Variant price"),
    compareAtPrice: nullablePrice(row.compareAtPrice ?? null, "Variant compare price"),
    stock: number(row.stock ?? 0, "Variant stock", true),
    isDefault: flag(row.isDefault ?? false, "Default variant"),
    isAvailable: flag(row.isAvailable ?? true, "Variant availability"),
  }));
  return result;
}

export function normalizeCategoryPayload(body = {}) {
  if (!body || typeof body !== "object" || Array.isArray(body)) invalid("Category body must be an object");
  const result = {};
  for (const key of ["name", "slug", "description", "image"]) {
    if (own(body, key)) result[key] = string(body[key], key);
  }
  if (own(body, "isActive")) result.isActive = flag(body.isActive, "isActive");
  if (own(body, "displayOrder")) result.displayOrder = number(body.displayOrder, "displayOrder", true);
  return result;
}
