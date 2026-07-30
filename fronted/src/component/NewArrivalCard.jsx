import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "react-router-dom";
import { FiEye, FiHeart } from "react-icons/fi";

import useProductOrigin from "../hooks/useProductOrigin";

const priceFormatter = new Intl.NumberFormat("en-PK");

const formatPrice = (price) => `Rs.${priceFormatter.format(price)}`;

const NewArrivalCard = ({
  product,
  onAddToCart,
  onAddToWishlist,
  onQuickView,
}) => {
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState("");
  const productOrigin = useProductOrigin();

  const {
    badge,
    category,
    compareAtPrice,
    ctaLabel,
    image,
    imageAlt,
    imagePosition,
    inStock,
    name,
    price,
    secondaryImage,
    secondaryImageAlt,
    secondaryImagePosition,
    size,
  } = product;

  const discountPercentage =
    compareAtPrice && compareAtPrice > price
      ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
      : null;
  const productPath = product.productPath || `/products/${product.slug || product.id}`;
  const isQuickAdd = ctaLabel?.toLowerCase().includes("quick");
  const quickAddSizes =
    product.availableSizes ||
    (category?.toLowerCase().includes("bakhoor") ||
    category?.toLowerCase().includes("home fragrance")
      ? ["25 g", "50 g", "100 g"]
      : ["3 ml", "6 ml", "12 ml"]);

  const releasePointerFocus = (event) => {
    if (event.detail > 0) event.currentTarget.blur();
  };

  const handleWishlist = (event) => {
    const nextWishlistState = !isWishlisted;
    setIsWishlisted(nextWishlistState);
    onAddToWishlist?.(product, nextWishlistState);
    releasePointerFocus(event);
  };

  const handleQuickView = (event) => {
    onQuickView?.(product);
    releasePointerFocus(event);
  };

  const handleCartAction = () => {
    if (isQuickAdd && !isQuickAddOpen) {
      setIsQuickAddOpen(true);
      return;
    }

    if (isQuickAdd && !selectedSize) return;

    onAddToCart?.({
      ...product,
      availableSizes: quickAddSizes,
      selectedSize: selectedSize || size,
    });
  };

  return (
    <article className="group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white p-2 shadow-[0_8px_30px_rgba(0,0,0,0.04)] transition-[border-color,box-shadow] duration-500 ease-out hover:border-neutral-300 hover:shadow-[0_18px_45px_rgba(0,0,0,0.1)] sm:rounded-2xl sm:p-3">
      <Link
        aria-label={`View full details for ${name}`}
        className="absolute inset-0 z-10 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-950 sm:rounded-2xl"
        state={{ productOrigin }}
        to={productPath}
      />
      <div className="pointer-events-none relative z-20 isolate aspect-square overflow-hidden rounded-lg bg-neutral-100 [transform:translateZ(0)] sm:rounded-xl">
        <img
          alt={imageAlt || name}
          className={`h-full w-full scale-100 transform-gpu object-cover transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform [backface-visibility:hidden] ${
            secondaryImage
              ? "group-hover:scale-[1.02] group-hover:opacity-0"
              : "group-hover:scale-[1.035]"
          }`}
          decoding="async"
          loading="lazy"
          src={image}
          style={{ objectPosition: imagePosition || "center" }}
        />

        {secondaryImage && (
          <img
            alt={secondaryImageAlt || `${name} alternate view`}
            className="absolute inset-0 h-full w-full scale-[1.025] transform-gpu object-cover opacity-0 transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform [backface-visibility:hidden] group-hover:scale-100 group-hover:opacity-100"
            decoding="async"
            loading="lazy"
            src={secondaryImage}
            style={{ objectPosition: secondaryImagePosition || "center" }}
          />
        )}

        {badge && (
          <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-neutral-900 shadow-sm backdrop-blur-sm sm:left-3 sm:top-3 sm:px-3 sm:text-[10px] sm:tracking-[0.14em]">
            {badge}
          </span>
        )}

        {discountPercentage && (
          <span className="absolute right-2 top-2 rounded-full bg-red-600 px-2 py-1 text-[10px] font-bold text-white shadow-sm sm:right-3 sm:top-3 sm:px-2.5 sm:text-xs">
            -{discountPercentage}%
          </span>
        )}

        <div
          className={`pointer-events-auto absolute left-2 z-20 flex flex-col gap-1.5 opacity-100 transition-[opacity,transform] duration-300 sm:pointer-events-none sm:left-3 sm:-translate-x-2 sm:gap-2 sm:opacity-0 sm:group-hover:pointer-events-auto sm:group-hover:translate-x-0 sm:group-hover:opacity-100 sm:focus-within:pointer-events-auto sm:focus-within:translate-x-0 sm:focus-within:opacity-100 ${
            badge ? "top-12 sm:top-14" : "top-2 sm:top-3"
          }`}
        >
          <button
            aria-label={
              isWishlisted
                ? `Remove ${name} from wishlist`
                : `Add ${name} to wishlist`
            }
            aria-pressed={isWishlisted}
            className={`group/action relative flex  h-7 w-7 items-center justify-center rounded-full border shadow-md
               transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950
                focus-visible:ring-offset-2 sm:h-10 sm:w-10 ${
                  isWishlisted
                    ? "border-neutral-950 bg-neutral-950 text-white"
                    : "border-neutral-200 bg-white text-neutral-950 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white"
                }`}
            onClick={handleWishlist}
            type="button"
          >
            <FiHeart
              aria-hidden="true"
              className="h-3 w-3 sm:h-[18px] sm:w-[18px]"
              fill={isWishlisted ? "currentColor" : "none"}
            />
            <span className="pointer-events-none invisible absolute left-full ml-2 translate-x-1 whitespace-nowrap rounded-md bg-neutral-950 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-[opacity,transform,visibility] duration-200 group-hover/action:visible group-hover/action:translate-x-0 group-hover/action:opacity-100 group-focus-visible/action:visible group-focus-visible/action:translate-x-0 group-focus-visible/action:opacity-100">
              {isWishlisted ? "Added to wishlist" : "Add to wishlist"}
            </span>
          </button>

          <button
            aria-label={`Quick view ${name}`}
            className="relative flex items-center justify-center transition-colors duration-300 bg-white border rounded-full shadow-md group/action h-7 w-7 border-neutral-200 text-neutral-950 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 sm:h-10 sm:w-10"
            onClick={handleQuickView}
            type="button"
          >
            <FiEye
              aria-hidden="true"
              className="h-3 w-3 sm:h-[18px] sm:w-[18px]"
            />
            <span className="pointer-events-none invisible absolute left-full ml-2 translate-x-1 whitespace-nowrap rounded-md bg-neutral-950 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-[opacity,transform,visibility] duration-200 group-hover/action:visible group-hover/action:translate-x-0 group-hover/action:opacity-100 group-focus-visible/action:visible group-focus-visible/action:translate-x-0 group-focus-visible/action:opacity-100">
              Quick view
            </span>
          </button>
        </div>
      </div>

      <div className="flex flex-col flex-1 px-1 pt-3 pb-1 text-center sm:px-2 sm:pb-2 sm:pt-5">
        <p className="text-[9px] font-semibold uppercase leading-4 tracking-[0.12em] text-neutral-500 sm:min-h-0 sm:text-[11px] sm:tracking-[0.18em]">
          {category} / {size}
        </p>

        <h3 className="mt-1 text-sm font-semibold leading-5 text-neutral-950 sm:mt-1.5 sm:text-base sm:leading-6">
          <span
            className="relative inline-block overflow-hidden pb-1 [-webkit-box-orient:vertical] [-webkit-line-clamp:3] after:absolute after:bottom-0 after:left-0 
          after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-neutral-950 after:transition-transform after:duration-500 
          group-hover:after:scale-x-100 w-fit"
          >
            {name}
          </span>
        </h3>

        <div className="flex flex-col items-center justify-center gap-0.5 mb-3  sm:flex-row sm:flex-wrap sm:gap-x-2">
          {compareAtPrice && (
            <span className="text-xs line-through text-neutral-400 sm:text-sm">
              {formatPrice(compareAtPrice)}
            </span>
          )}
          <span className="text-sm font-bold text-neutral-950 sm:text-base">
            {formatPrice(price)}
          </span>
        </div>

        <AnimatePresence initial={false}>
          {isQuickAdd && isQuickAddOpen && (
            <motion.fieldset
              animate={{ height: "auto", marginBottom: 12, opacity: 1 }}
              className="relative z-20 overflow-hidden"
              exit={{ height: 0, marginBottom: 0, opacity: 0 }}
              initial={{ height: 0, marginBottom: 0, opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <legend className="sr-only">
                Choose a size for {name}
              </legend>
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {quickAddSizes.map((quickAddSize) => {
                  const isSelected = selectedSize === quickAddSize;

                  return (
                    <button
                      aria-pressed={isSelected}
                      className={`min-h-9 rounded-md border px-1 text-[10px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-1 sm:min-h-11 sm:text-xs ${
                        isSelected
                          ? "border-neutral-950 bg-neutral-950 text-white"
                          : "border-neutral-300 bg-white text-neutral-700 hover:border-neutral-950"
                      }`}
                      key={quickAddSize}
                      onClick={() => setSelectedSize(quickAddSize)}
                      type="button"
                    >
                      {quickAddSize}
                    </button>
                  );
                })}
              </div>
            </motion.fieldset>
          )}
        </AnimatePresence>

        <button
          aria-label={`${
            isQuickAdd && isQuickAddOpen ? "Add to cart" : ctaLabel
          } - ${name}`}
          className="relative z-20 mt-auto inline-flex w-full items-center justify-center rounded-full
          border border-neutral-950 bg-gray-900 px-3 py-2 text-xs font-semibold leading-4
           text-white transition-[background-color,color,box-shadow] duration-500 hover:bg-white
            hover:text-neutral-950 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2
             focus-visible:ring-neutral-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed
              disabled:border-neutral-300 disabled:bg-neutral-300 disabled:text-neutral-600 disabled:shadow-none 
              sm:min-h-12 sm:px-5 sm:py-3 sm:text-sm sm:leading-5"
          disabled={!inStock || (isQuickAdd && isQuickAddOpen && !selectedSize)}
          onClick={handleCartAction}
          type="button"
        >
          {inStock
            ? isQuickAdd && isQuickAddOpen
              ? selectedSize
                ? "Add to Cart"
                : "Select a Size"
              : ctaLabel
            : "Sold Out"}
        </button>
      </div>
    </article>
  );
};

export default NewArrivalCard;
