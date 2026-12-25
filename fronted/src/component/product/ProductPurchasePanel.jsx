import { useEffect, useState } from "react";
import { FiHeart, FiMinus, FiPlus, FiShoppingBag } from "react-icons/fi";
import useVariantProduct from "../../hooks/useVariantProduct";
import VariantSelector from "./VariantSelector";

const money = (value) => `Rs.${new Intl.NumberFormat("en-PK").format(value)}`;

export default function ProductPurchasePanel({
  product: source,
  isWishlisted,
  onAddToCart,
  onToggleWishlist,
  canAddToCart = true,
}) {
  const { product, select } = useVariantProduct(source);
  const [quantity, setQuantity] = useState(1);
  useEffect(() => setQuantity(1), [product.id, product.selectedVariantId]);
  const maximum = Math.max(1, Math.min(99, product.stock));
  const safeQuantity = Math.min(quantity, maximum);
  return (
    <section aria-labelledby="product-title" className="py-8 lg:py-2">
      <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-amber-800">
        {[product.brand, product.concentration].filter(Boolean).join(" / ")}
      </p>
      <h1
        id="product-title"
        className="mt-3 font-luxury text-5xl font-semibold leading-none tracking-[-0.045em] text-neutral-950 sm:text-6xl"
      >
        {product.name}
      </h1>
      {product.reviewCount > 0 && (
        <p className="mt-5 text-sm text-neutral-600">
          {product.rating.toFixed(1)} / 5 · {product.reviewCount} reviews
        </p>
      )}
      <div aria-live="polite" className="flex items-center gap-3 mt-7">
        <p className="text-3xl font-semibold text-neutral-950">
          {money(product.price)}
        </p>
        {product.compareAtPrice > product.price && (
          <del className="text-lg text-neutral-500">
            {money(product.compareAtPrice)}
          </del>
        )}
      </div>
      <VariantSelector product={product} onSelect={select} />
      <p
        className={`mt-4 text-sm font-semibold ${product.inStock ? "text-emerald-700" : "text-neutral-500"}`}
      >
        {product.inStock ? "In stock" : "Out of stock"}
      </p>
      <div className="h-px my-8 bg-neutral-200" />
      <div className="flex items-end justify-between gap-5">
        <div>
          <p className="mb-2 text-xs font-bold tracking-widest uppercase text-neutral-600">
            Quantity
          </p>
          <div className="inline-flex h-[52px] items-center rounded-full border border-neutral-300">
            <button
              type="button"
              aria-label="Decrease quantity"
              disabled={safeQuantity <= 1}
              className="w-12 h-12 p-4 rounded-full disabled:opacity-30"
              onClick={() => setQuantity(Math.max(1, safeQuantity - 1))}
            >
              <FiMinus />
            </button>
            <output
              aria-live="polite"
              className="text-sm font-bold text-center min-w-10"
            >
              {safeQuantity}
            </output>
            <button
              type="button"
              aria-label="Increase quantity"
              disabled={!product.inStock || safeQuantity >= maximum}
              className="w-12 h-12 p-4 rounded-full disabled:opacity-30"
              onClick={() => setQuantity(Math.min(maximum, safeQuantity + 1))}
            >
              <FiPlus />
            </button>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs font-bold tracking-widest uppercase text-neutral-500">
            Subtotal
          </p>
          <p className="mt-2 text-xl font-semibold">
            {money(product.price * safeQuantity)}
          </p>
        </div>
      </div>
      <div className="flex gap-3 mt-7">
        <button
          type="button"
          disabled={!product.inStock || !canAddToCart}
          onClick={() => onAddToCart?.(product, safeQuantity)}
          className="inline-flex items-center justify-center flex-1 gap-3 px-5 text-sm font-bold text-white rounded-full min-h-14 bg-neutral-950 hover:bg-amber-800 disabled:cursor-not-allowed disabled:bg-neutral-300"
        >
          <FiShoppingBag />
          {product.inStock ? "Add to cart" : "Sold out"}
        </button>
        <button
          type="button"
          aria-pressed={isWishlisted}
          aria-label={`${isWishlisted ? "Remove from" : "Add to"} wishlist`}
          onClick={() => onToggleWishlist?.(product, !isWishlisted)}
          className="flex items-center justify-center border rounded-full h-14 w-14 border-neutral-300"
        >
          <FiHeart fill={isWishlisted ? "currentColor" : "none"} />
        </button>
      </div>
    </section>
  );
}
