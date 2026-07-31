import React, { useState } from "react";
import { Link } from "react-router-dom";
import { FiEye, FiHeart, FiX } from "react-icons/fi";

import useProductOrigin from "../hooks/useProductOrigin";

const priceFormatter = new Intl.NumberFormat("en-PK");

const formatPrice = (price) => `Rs.${priceFormatter.format(price)}`;

const NewArrivalSliderCard = ({
  isWishlisted: controlledWishlistState,
  product,
  onAddToCart,
  onAddToWishlist,
  onNavigate,
  onQuickView,
  wishlistMode = false,
}) => {
  const [localWishlistState, setLocalWishlistState] = useState(false);
  const isWishlisted = controlledWishlistState ?? localWishlistState;
  const productOrigin = useProductOrigin();

  const {
    badge,
    compareAtPrice,
    image,
    imageAlt,
    imagePosition,
    inStock,
    name,
    price,
    secondaryImage,
    secondaryImageAlt,
    secondaryImagePosition,
  } = product;

  const discountPercentage =
    compareAtPrice && compareAtPrice > price
      ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
      : null;
  const productPath = product.productPath || `/products/${product.slug || product.id}`;

  const releasePointerFocus = (event) => {
    if (event.detail > 0) event.currentTarget.blur();
  };

  const handleWishlist = (event) => {
    event.preventDefault();
    event.stopPropagation();
    const nextWishlistState = wishlistMode ? false : !isWishlisted;

    if (controlledWishlistState === undefined) {
      setLocalWishlistState(nextWishlistState);
    }

    onAddToWishlist?.(product, nextWishlistState);
    releasePointerFocus(event);
  };

  const handleQuickView = (event) => {
    event.preventDefault();
    event.stopPropagation();
    onQuickView?.(product);
    releasePointerFocus(event);
  };

  return (
    <article className="group relative flex h-full min-w-0 cursor-pointer flex-col bg-white">
      <div className="relative isolate aspect-square overflow-hidden bg-neutral-100 [transform:translateZ(0)]">
        <Link
          aria-label={`View full details for ${name}`}
          className="absolute inset-0 z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-950"
          onClick={onNavigate}
          state={{ productOrigin }}
          to={productPath}
        />
        <img
          alt={imageAlt || name}
          className={`h-full w-full transform-gpu object-cover transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform [backface-visibility:hidden] ${
            secondaryImage
              ? "scale-100 group-hover:scale-[1.02] group-hover:opacity-0"
              : "scale-100 group-hover:scale-[1.035]"
          }`}
          decoding="async"
          draggable="false"
          loading="lazy"
          src={image}
          style={{ objectPosition: imagePosition || "center" }}
        />

        {secondaryImage && (
          <img
            alt={secondaryImageAlt || `${name} alternate view`}
            className="absolute inset-0 h-full w-full scale-[1.025] transform-gpu object-cover opacity-0 transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform [backface-visibility:hidden] group-hover:scale-100 group-hover:opacity-100"
            decoding="async"
            draggable="false"
            loading="lazy"
            src={secondaryImage}
            style={{ objectPosition: secondaryImagePosition || "center" }}
          />
        )}

        {badge && (
          <span className="absolute left-1 top-2 sm:left-3 sm:top-3 rounded-full bg-white/95 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-900 shadow-sm backdrop-blur-sm">
            {badge}
          </span>
        )}

        {discountPercentage && (
          <span className="absolute right-1 top-2 sm:right-3 sm:top-3 rounded-full bg-red-600 px-2.5 py-1 text-xs font-bold text-white shadow-sm">
            -{discountPercentage}%
          </span>
        )}

        <div
          className={`pointer-events-auto absolute left-1 sm:left-3 z-20 flex flex-col gap-2 transition-[opacity,transform] duration-300 ${
            wishlistMode
              ? "translate-x-0 opacity-100"
              : "opacity-100 sm:-translate-x-2 sm:opacity-0 sm:group-hover:translate-x-0 sm:group-hover:opacity-100 sm:focus-within:translate-x-0 sm:focus-within:opacity-100"
          } ${
            badge ? "top-10" : "top-3"
          }`}
        >
          <button
            aria-label={
              wishlistMode
                ? `Remove ${name} from wishlist`
                : isWishlisted
                ? `Remove ${name} from wishlist`
                : `Add ${name} to wishlist`
            }
            aria-pressed={isWishlisted}
            className={`group/action relative flex w-7 h-7 sm:h-10 sm:w-10 items-center justify-center rounded-full border shadow-md transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 ${
              wishlistMode || isWishlisted
                ? "border-neutral-950 bg-neutral-950 text-white"
                : "border-neutral-200 bg-white text-neutral-950 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white"
            }`}
            onClick={handleWishlist}
            type="button"
          >
            {wishlistMode ? (
              <FiX
                aria-hidden="true"
                className="h-3.5 w-3.5 sm:h-5 sm:w-5"
              />
            ) : (
              <FiHeart
                aria-hidden="true"
                className="h-3 w-3 sm:h-[18px] sm:w-[18px]"
                fill={isWishlisted ? "currentColor" : "none"}
              />
            )}
            <span className="pointer-events-none invisible absolute left-full ml-2 translate-x-1 whitespace-nowrap rounded-md bg-neutral-950 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-[opacity,transform,visibility] duration-200 group-hover/action:visible group-hover/action:translate-x-0 group-hover/action:opacity-100 group-focus-visible/action:visible group-focus-visible/action:translate-x-0 group-focus-visible/action:opacity-100">
              {wishlistMode
                ? "Remove from wishlist"
                : isWishlisted
                  ? "Added to wishlist"
                  : "Add to wishlist"}
            </span>
          </button>

          <button
            aria-label={`Quick view ${name}`}
            className="relative flex items-center justify-center transition-colors duration-300 bg-white border rounded-full shadow-md w-7 h-7 sm:w-10 sm:h-10 group/action border-neutral-200 text-neutral-950 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
            onClick={handleQuickView}
            type="button"
          >
            <FiEye aria-hidden="true" className="h-3 w-3 sm:h-[18px] sm:w-[18px]" />
            <span className="pointer-events-none invisible absolute left-full ml-2 translate-x-1 whitespace-nowrap rounded-md bg-neutral-950 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-[opacity,transform,visibility] duration-200 group-hover/action:visible group-hover/action:translate-x-0 group-hover/action:opacity-100 group-focus-visible/action:visible group-focus-visible/action:translate-x-0 group-focus-visible/action:opacity-100">
              Quick view
            </span>
          </button>
        </div>
      </div>

      <div className="flex flex-col flex-1 px-1 pt-4 pb-1 text-center">
        <h3 className="text-base font-semibold leading-6 text-neutral-900 sm:text-lg">
          <Link
            className="relative z-20 inline-block pb-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 after:absolute after:bottom-0 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-neutral-950 after:transition-transform after:duration-500 group-hover:after:scale-x-100"
            onClick={onNavigate}
            state={{ productOrigin }}
            to={productPath}
          >
            {name}
          </Link>
        </h3>

        <div className="flex flex-wrap items-center justify-center my-2 gap-x-2">
          {compareAtPrice && (
            <span className="text-sm line-through text-neutral-500">
              {formatPrice(compareAtPrice)}
            </span>
          )}
          <span className="text-base font-medium text-neutral-900">
            {formatPrice(price)}
          </span>
        </div>

        <button
          aria-label={`Add ${name} to cart`}
          className="relative z-20 mt-auto inline-flex w-full items-center justify-center rounded-full border border-gray-900 bg-neutral-900 px-5
          py-2 sm:py-3 text-sm font-semibold leading-5 text-white transition-[background-color,color,box-shadow] duration-300 hover:bg-white hover:text-neutral-950
           hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed
            disabled:border-neutral-300 disabled:bg-neutral-300 disabled:text-neutral-600 disabled:shadow-none"
          disabled={!inStock}
          onClick={() => onAddToCart?.(product)}
          type="button"
        >
          {inStock ? "Add To Cart" : "Sold Out"}
        </button>
      </div>
    </article>
  );
};

export default NewArrivalSliderCard;
