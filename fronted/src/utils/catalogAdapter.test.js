import {
  adaptProduct,
  collectionProducts,
  selectVariant,
} from "./catalogAdapter";
import { cartLine, reconcileCart } from "./cartLines";

export const rawProduct = {
  _id: "product-1",
  slug: "mughal",
  name: "Mughal",
  category: { name: "Perfumes", slug: "perfumes" },
  productType: "perfume",
  isAvailable: true,
  isNewArrival: true,
  price: 5000,
  stock: 8,
  variants: [
    {
      _id: "v30",
      name: "30 ml",
      size: "30 ml",
      price: 5000,
      stock: 5,
      isDefault: true,
    },
    { _id: "v100", name: "100 ml", size: "100 ml", price: 11000, stock: 3 },
    { _id: "v50", name: "50 ml", size: "50 ml", price: 8000, stock: 0 },
  ],
};

test("adapter exposes existing UI fields without generating fake reviews or sales", () => {
  const product = adaptProduct(rawProduct);
  expect(product.category).toBe("Perfumes");
  expect(product.selectedVariantId).toBe("v30");
  expect(product.gallery[0].src).toBe("/product-placeholder.svg");
  expect(product.reviewCount).toBe(0);
  expect(product.ctaLabel).toBe("Add to cart");
  expect(product).not.toHaveProperty("recentSales");
});
test("selecting a size changes price, stock and stable variant ID", () => {
  const product = selectVariant(adaptProduct(rawProduct), "v100");
  expect(product.price).toBe(11000);
  expect(product.stock).toBe(3);
  expect(product.selectedSize).toBe("100 ml");
  expect(selectVariant(product, "v50").inStock).toBe(false);
});
test("cart uses live price, merges identical variants and caps stock", () => {
  const products = [adaptProduct(rawProduct)];
  const lines = reconcileCart(
    [
      { productId: "product-1", variantId: "v100", quantity: 2, price: 1 },
      { productId: "product-1", variantId: "v100", quantity: 2 },
      { productId: "product-1", variantId: "v30", quantity: 1 },
    ],
    products,
  );
  expect(lines).toHaveLength(2);
  expect(lines[0].quantity).toBe(3);
  expect(lines[0].price).toBe(11000);
  expect(lines[0].itemKey).not.toBe(lines[1].itemKey);
});
test("cart rejects removed variants, sold-out sizes and invalid quantities", () => {
  const product = adaptProduct(rawProduct);
  expect(cartLine(product, "removed", 1)).toBeNull();
  expect(cartLine(product, "v50", 1)).toBeNull();
  expect(cartLine(product, "v30", NaN)).toBeNull();
  expect(
    reconcileCart(
      [{ productId: "deleted", variantId: "v30", quantity: 2 }],
      [product],
    ),
  ).toEqual([]);
});
test("collections follow explicit types and flags, not matching words in product names", () => {
  const product = adaptProduct(rawProduct);
  expect(collectionProducts([product], "perfumes")).toEqual([product]);
  expect(collectionProducts([product], "best-sellers")).toEqual([]);
  expect(collectionProducts([product], "oud-attar")).toEqual([]);
});
test("duplicate size labels remain independently selectable", () => {
  const product = adaptProduct({
    ...rawProduct,
    variants: rawProduct.variants.map((variant) => ({
      ...variant,
      size: "30 ml",
    })),
  });
  expect(new Set(product.availableSizes).size).toBe(3);
});
