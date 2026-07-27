import { useState } from "react";
import { FaFire, FaStar } from "react-icons/fa";
import {
  FiHeart,
  FiMinus,
  FiPlus,
  FiRotateCcw,
  FiShield,
  FiShoppingBag,
  FiTruck,
} from "react-icons/fi";

const priceFormatter = new Intl.NumberFormat("en-PK");
const formatPrice = (price) => `Rs.${priceFormatter.format(price)}`;

const ProductPurchasePanel = ({ onAddToCart, product }) => {
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const subtotal = product.price * quantity;

  return (
    <section aria-labelledby="product-title" className="py-8 lg:py-2">
      <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-amber-800">
        {product?.brand} / {product?.concentration}
      </p>

      <h1
        className="mt-3 font-luxury text-5xl font-semibold leading-none tracking-[-0.045em] text-neutral-950 sm:text-6xl"
        id="product-title"
      >
        {product?.name}
      </h1>

      <div className="flex flex-wrap items-center mt-5 gap-x-4 gap-y-2">
        <a
          aria-label={`${product?.rating} out of 5 stars from ${product?.reviewCount} reviews`}
          className="inline-flex items-center gap-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-4"
          href="#product-reviews"
        >
          <span
            aria-hidden="true"
            className="flex items-center gap-0.5 text-neutral-950"
          >
            {Array?.from({ length: 5 }, (_, index) => (
              <FaStar className="w-4 h-4" key={index} />
            ))}
          </span>
          <span className="text-sm font-medium text-neutral-600">
            {product?.reviewCount} reviews
          </span>
        </a>

        {product?.recentSales && product.recentSalesWindow && (
          <span className="inline-flex items-center gap-2 text-sm font-medium text-red-600">
            <FaFire aria-hidden="true" className="w-4 h-4" />
            {product.recentSales} sold in last {product.recentSalesWindow}
          </span>
        )}
      </div>

      <p className="mt-7 text-3xl font-semibold tracking-[-0.025em] text-neutral-950">
        {formatPrice(product?.price)}
      </p>

      <div className="mt-8">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm font-semibold text-neutral-950">
            Size:{" "}
            <span className="font-normal text-neutral-600">{product?.size}</span>
          </p>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            In stock
          </span>
        </div>
        <button
          aria-pressed="true"
          className="px-5 mt-3 text-sm font-bold text-white border-2 min-h-12 rounded-xl border-neutral-950 bg-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
          type="button"
        >
          {product?.size}
        </button>
      </div>

      <div className="h-px my-8 bg-neutral-200" />

      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.13em] text-neutral-600">
            Quantity
          </p>
          <div className="inline-flex h-[52px] items-center rounded-full border border-neutral-300 bg-white">
            <button
              aria-label={`Decrease quantity for ${product.name}`}
              className="flex items-center justify-center w-12 h-12 transition-colors rounded-full hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
              disabled={quantity === 1}
              onClick={() => setQuantity((current) => Math.max(1, current - 1))}
              type="button"
            >
              <FiMinus aria-hidden="true" className="w-4 h-4" />
            </button>
            <output
              aria-live="polite"
              className="text-sm font-bold text-center min-w-10"
            >
              {quantity}
            </output>
            <button
              aria-label={`Increase quantity for ${product.name}`}
              className="flex items-center justify-center w-12 h-12 transition-colors rounded-full hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
              onClick={() =>
                setQuantity((current) => Math.min(10, current + 1))
              }
              type="button"
            >
              <FiPlus aria-hidden="true" className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="text-right">
          <p className="text-xs font-bold uppercase tracking-[0.13em] text-neutral-500">
            Subtotal
          </p>
          <p className="mt-2 text-xl font-semibold text-neutral-950">
            {formatPrice(subtotal)}
          </p>
        </div>
      </div>

      <div className="flex gap-3 mt-7">
        <button
          className="group inline-flex min-h-14 flex-1 items-center justify-center gap-3 rounded-full border border-neutral-950 bg-neutral-950 px-5 text-sm font-bold text-white transition-[background-color,color,box-shadow] duration-300 hover:bg-white hover:text-neutral-950 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
          onClick={() => onAddToCart?.(product, quantity)}
          type="button"
        >
          <FiShoppingBag aria-hidden="true" className="h-[18px] w-[18px]" />
          Add to cart
        </button>

        <button
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          aria-pressed={isWishlisted}
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full border transition-[background-color,border-color,color,transform] duration-300 hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 ${
            isWishlisted
              ? "border-neutral-950 bg-neutral-950 text-white"
              : "border-neutral-300 bg-white text-neutral-950 hover:border-neutral-950"
          }`}
          onClick={() => setIsWishlisted((current) => !current)}
          type="button"
        >
          <FiHeart
            aria-hidden="true"
            className="w-5 h-5"
            fill={isWishlisted ? "currentColor" : "none"}
          />
        </button>
      </div>

      <button
        className="mt-3 inline-flex min-h-14 w-full items-center justify-center rounded-full border border-neutral-300 bg-white px-6 text-sm font-bold text-neutral-950 transition-[border-color,background-color,color] duration-300 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
        type="button"
      >
        Buy it now
      </button>

      <p className="flex items-center justify-center gap-2 mt-6 text-sm text-neutral-600">
        <FiShield aria-hidden="true" className="h-[18px] w-[18px]" />
        Secure ordering with nationwide delivery
      </p>

      <div className="grid gap-3 mt-7 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
        <div className="rounded-2xl border border-neutral-200 bg-[#faf9f7] p-4">
          <div className="flex gap-3">
            <FiTruck
              aria-hidden="true"
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-800"
            />
            <div>
              <h2 className="text-sm font-bold text-neutral-950">
                Free shipping
              </h2>
              <p className="mt-1 text-xs leading-5 text-neutral-600">
                {product.shipping.threshold}
              </p>
              <p className="mt-1 text-xs leading-5 text-neutral-500">
                {product.shipping.estimate}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-[#faf9f7] p-4">
          <div className="flex gap-3">
            <FiRotateCcw
              aria-hidden="true"
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-800"
            />
            <div>
              <h2 className="text-sm font-bold text-neutral-950">
                Easy returns
              </h2>
              <p className="mt-1 text-xs leading-5 text-neutral-600">
                {product.shipping.returns}
              </p>
              <a
                className="inline-block mt-1 text-xs font-semibold underline text-neutral-950 underline-offset-4"
                href="#shipping-return"
              >
                Learn more
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProductPurchasePanel;
