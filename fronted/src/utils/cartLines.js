import { selectVariant } from "./catalogAdapter";

export const cartKey = (productId, variantId) =>
  `${productId}::${variantId || "standard"}`;

export function cartLine(product, variantId, quantity) {
  if (!product) return null;
  const selected = product.variants.length
    ? product.variants.find((variant) => variant.id === variantId)
    : null;
  if (product.variants.length && !selected) return null;
  const chosen = selected ? selectVariant(product, selected.id) : product;
  if (!chosen.inStock) return null;
  const numeric = Number(quantity);
  if (!Number.isFinite(numeric) || numeric < 1) return null;
  const count = Math.min(99, chosen.stock, Math.floor(numeric));
  if (count < 1) return null;
  return {
    ...chosen,
    productId: product.id,
    variantId: selected?.id || null,
    itemKey: cartKey(product.id, selected?.id),
    baseKey: cartKey(product.id, selected?.id),
    quantity: count,
    availableSizes: product.variants.length
      ? product.variants
          .filter((variant) => variant.isAvailable && variant.stock > 0)
          .map((variant) => variant.label)
      : [product.size],
  };
}

export function reconcileCart(intents, products) {
  const combined = new Map();
  for (const intent of intents) {
    const product = products.find((entry) => entry.id === intent.productId);
    const key = cartKey(intent.productId, intent.variantId);
    const quantity =
      Number(intent.quantity) + (combined.get(key)?.quantity || 0);
    const line = cartLine(product, intent.variantId, quantity);
    if (line) combined.set(key, line);
  }
  return [...combined.values()];
}

export const toIntent = (item) => ({
  productId: item.productId,
  variantId: item.variantId,
  quantity: item.quantity,
});
