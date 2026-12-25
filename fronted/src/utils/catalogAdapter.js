const list = (value) => (Array.isArray(value) ? value : []);
export const FALLBACK_IMAGE = "/product-placeholder.svg";

export function selectVariant(product, variantId) {
  const variant = product.variants.find((entry) => entry.id === variantId);
  if (!variant) return product;
  return {
    ...product,
    selectedVariantId: variant.id,
    selectedSize: variant.label,
    size: variant.label,
    price: variant.price,
    compareAtPrice: variant.compareAtPrice,
    stock: variant.stock,
    inStock: variant.isAvailable && variant.stock > 0,
  };
}

export function adaptProduct(raw) {
  const variants = list(raw.variants).map((variant) => ({
    ...variant,
    id: String(variant._id),
    price: Number(variant.price),
    stock: Number(variant.stock || 0),
    label: variant.size || variant.name,
    isAvailable: variant.isAvailable !== false,
  }));
  const labelCounts = variants.reduce(
    (counts, variant) => ({
      ...counts,
      [variant.label]: (counts[variant.label] || 0) + 1,
    }),
    {},
  );
  variants.forEach((variant) => {
    if (labelCounts[variant.label] > 1)
      variant.label += ` (${variant.sku || variant.id})`;
  });
  const images = [...list(raw.images)]
    .sort((a, b) => a.position - b.position)
    .map((image) => ({
      id: String(image._id || image.url),
      src: image.url,
      alt: image.alt || raw.name,
      layout: "small",
    }));
  if (raw.image && !images.some((image) => image.src === raw.image))
    images.unshift({
      id: "cover",
      src: raw.image,
      alt: raw.name,
      layout: "small",
    });
  if (!images.length)
    images.push({
      id: "placeholder",
      src: FALLBACK_IMAGE,
      alt: "Product image coming soon",
      layout: "small",
    });
  const product = {
    ...raw,
    id: String(raw._id),
    slug: raw.slug,
    productPath: `/products/${raw.slug}`,
    ctaLabel: "Add to cart",
    category: raw.category?.name || "Fragrance",
    categoryId: raw.category?.slug || raw.productType,
    image: raw.image || images[0].src,
    imageAlt: raw.name,
    secondaryImage: images[1]?.src || images[0].src,
    secondaryImageAlt: images[1]?.alt || raw.name,
    gallery: images,
    variants,
    availableSizes: variants.map((variant) => variant.label),
    price: Number(raw.price || 0),
    stock: Number(raw.stock || 0),
    inStock: raw.isAvailable !== false && Number(raw.stock) > 0,
    rating: Number(raw.averageRating || 0),
    reviewCount: Number(raw.reviewCount || 0),
    fragranceFamily: list(raw.fragranceFamily),
    ingredients: list(raw.ingredients),
    highlights: list(raw.highlights),
    notes: Object.fromEntries(
      ["top", "middle", "base"]
        .map((key) => [key, list(raw.fragranceNotes?.[key]).join(", ")])
        .filter(([, value]) => value),
    ),
    size: "Standard",
    selectedSize: "Standard",
    selectedVariantId: null,
  };
  // A browse card starts with the default variant. A sold-out default remains
  // visibly sold out until the customer chooses an available size.
  const initialVariant =
    variants.find((variant) => variant.isDefault) || variants[0];
  return initialVariant ? selectVariant(product, initialVariant.id) : product;
}

export function collectionProducts(products, key) {
  const types = {
    perfumes: ["perfume"],
    "oud-attar": ["attar", "oud-attar"],
    "electric-bakhoor-burner": ["electric-burner"],
    "non-electric-bakhoor-burner": ["non-electric-burner"],
    "bakhoor-wood": ["bakhoor", "bakhoor-wood"],
  };
  if (key === "new-arrivals")
    return products.filter((product) => product.isNewArrival);
  if (key === "best-sellers")
    return products.filter((product) => product.isBestSeller);
  return types[key]
    ? products.filter((product) => types[key].includes(product.productType))
    : products;
}
