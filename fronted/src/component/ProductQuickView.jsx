import useVariantProduct from "../hooks/useVariantProduct";
import VariantSelector from "./product/VariantSelector";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  FiCheck,
  FiHeart,
  FiMinus,
  FiPlus,
  FiShoppingBag,
  FiX,
} from "react-icons/fi";

import { useRecentlyViewed } from "../context/RecentlyViewedContext";

const priceFormatter = new Intl.NumberFormat("en-PK");

const formatPrice = (price) => `Rs.${priceFormatter.format(price)}`;

const toTitleCase = (value = "") =>
  value
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const getFocusableElements = (container) =>
  Array.from(
    container?.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ) || [],
  );

const ProductQuickView = ({
  isOpen,
  isWishlisted: controlledWishlistState,
  onAddToCart,
  onAddToWishlist,
  onAfterClose,
  onClose,
  product: sourceProduct,
}) => {
  const { product, select } = useVariantProduct(sourceProduct);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [localWishlistState, setLocalWishlistState] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const closeButtonRef = useRef(null);
  const closeCursorRef = useRef(null);
  const dialogRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const { trackProduct } = useRecentlyViewed();
  const isWishlisted = controlledWishlistState ?? localWishlistState;

  const galleryImages = useMemo(() => {
    if (!product) return [];

    const candidates = [
      {
        alt: product.imageAlt || product.name,
        position: product.imagePosition,
        src: product.image,
      },
      {
        alt: product.secondaryImageAlt || `${product.name} alternate view`,
        position: product.secondaryImagePosition,
        src: product.secondaryImage,
      },
    ].filter(({ src }) => Boolean(src));

    return candidates.filter(
      ({ src }, index, images) =>
        images.findIndex((image) => image.src === src) === index,
    );
  }, [product]);

  useEffect(() => {
    setActiveImageIndex(0);
    setLocalWishlistState(false);
    setQuantity(1);
  }, [product?.id, product?.selectedVariantId]);

  useEffect(() => {
    if (isOpen && product) trackProduct(product);
  }, [isOpen, product, trackProduct]);

  useEffect(() => {
    if (!product) return undefined;

    const previouslyFocusedElement = document.activeElement;
    const previousBodyOverflow = document.body.style.overflow;
    const previousBodyPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const focusTimer = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab") return;

      const focusableElements = getFocusableElements(dialogRef.current);
      if (!focusableElements.length) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === lastElement
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousBodyOverflow;
      document.body.style.paddingRight = previousBodyPaddingRight;
      previouslyFocusedElement?.focus?.();
    };
  }, [onClose, product]);

  if (typeof document === "undefined") return null;

  const activeImage = galleryImages[activeImageIndex];
  const category =
    product?.category || toTitleCase(product?.categoryId) || "Fragrance";
  const discountPercentage =
    product?.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(
          ((product.compareAtPrice - product.price) /
            product.compareAtPrice) *
            100,
        )
      : null;
  const subtotal = (product?.price || 0) * quantity;

  const handleBackdropPointerMove = (event) => {
    const cursor = closeCursorRef.current;
    if (!cursor) return;

    const isMousePointer = event.pointerType === "mouse";
    const isOutsideDialog = !dialogRef.current?.contains(event.target);

    cursor.style.opacity =
      isMousePointer && isOutsideDialog ? "1" : "0";
    cursor.style.transform = `translate3d(${event.clientX - 22}px, ${
      event.clientY - 22
    }px, 0)`;
  };

  const hideBackdropCursor = () => {
    if (closeCursorRef.current) {
      closeCursorRef.current.style.opacity = "0";
    }
  };

  const handleWishlist = () => {
    const nextWishlistState = !isWishlisted;

    if (controlledWishlistState === undefined) {
      setLocalWishlistState(nextWishlistState);
    }

    onAddToWishlist?.(product, nextWishlistState);
  };

  return createPortal(
    <AnimatePresence mode="wait" onExitComplete={onAfterClose}>
      {isOpen && product && (
        <motion.div
          animate={{ opacity: 1 }}
          aria-label="Product quick view overlay"
          className="fixed inset-0 z-[100] flex cursor-default items-center justify-center bg-black/65 p-0 backdrop-blur-[3px] sm:p-4 md:p-5 lg:cursor-none lg:p-6"
          exit={{
            opacity: 0,
            transition: {
              duration: shouldReduceMotion ? 0 : 0.36,
              ease: [0.4, 0, 1, 1],
            },
          }}
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
          onPointerLeave={hideBackdropCursor}
          onPointerMove={handleBackdropPointerMove}
          transition={{
            duration: shouldReduceMotion ? 0 : 0.38,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <span
            aria-hidden="true"
            className="fixed top-0 left-0 items-center justify-center hidden text-black transition-opacity duration-150 bg-white border rounded-full shadow-xl opacity-0 pointer-events-none h-11 w-11 border-white/30 lg:flex"
            ref={closeCursorRef}
          >
            <FiX className="w-5 h-5" />
          </span>

          <motion.section
            animate={{ opacity: 1, scale: 1, y: 0 }}
            aria-describedby="quick-view-description"
            aria-labelledby="quick-view-title"
            aria-modal="true"
            className="relative h-[100dvh] w-full cursor-auto overflow-y-auto bg-white shadow-[0_30px_100px_rgba(0,0,0,0.35)] sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:max-w-[46rem] sm:rounded-[1.5rem] md:max-w-[58rem] md:overflow-hidden lg:max-h-[calc(100dvh-3rem)] lg:max-w-[74rem] lg:rounded-[2rem]"
            exit={{
              opacity: 0,
              scale: shouldReduceMotion ? 1 : 0.965,
              y: shouldReduceMotion ? 0 : 28,
              transition: {
                duration: shouldReduceMotion ? 0 : 0.32,
                ease: [0.4, 0, 1, 1],
              },
            }}
            initial={
              shouldReduceMotion
                ? false
                : { opacity: 0, scale: 0.94, y: 34 }
            }
            ref={dialogRef}
            role="dialog"
            transition={{
              duration: shouldReduceMotion ? 0 : 0.52,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <button
              aria-label="Close quick view"
              className="absolute right-3 top-3 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-neutral-200
               bg-white/95 text-neutral-950 shadow-lg backdrop-blur-md transition-[background-color,color,transform] duration-300 
               hover:rotate-90 hover:bg-neutral-950 hover:text-white focus-visible:outline-none focus-visible:ring-2
                focus-visible:ring-neutral-950 focus-visible:ring-offset-2 sm:right-5 sm:top-5"
              onClick={onClose}
              ref={closeButtonRef}
              type="button"
            >
              <FiX aria-hidden="true" className="w-5 h-5" />
            </button>

            <div className="md:grid md:min-h-[35rem] md:grid-cols-[0.92fr_1.08fr] lg:min-h-[42rem] lg:grid-cols-[1.05fr_0.95fr]">
              <div className="flex min-w-0 flex-col bg-[#f3f1ed] p-4 pt-16 sm:p-6 sm:pt-20 md:min-h-0 md:p-5 lg:p-8">
                <motion.div
                  animate={{ opacity: 1, scale: 1 }}
                  className="relative isolate mx-auto aspect-square w-full max-w-[35rem] overflow-hidden rounded-2xl bg-white shadow-[0_18px_50px_rgba(34,24,15,0.08)] md:max-w-none"
                  initial={
                    shouldReduceMotion
                      ? false
                      : { opacity: 0, scale: 0.985 }
                  }
                  transition={{
                    delay: shouldReduceMotion ? 0 : 0.12,
                    duration: shouldReduceMotion ? 0 : 0.55,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <AnimatePresence mode="wait">
                    {activeImage && (
                      <motion.img
                        alt={activeImage.alt}
                        animate={{ opacity: 1, scale: 1 }}
                        className="absolute inset-0 object-cover w-full h-full"
                        decoding="async"
                        exit={{ opacity: 0 }}
                        initial={
                          shouldReduceMotion
                            ? false
                            : { opacity: 0, scale: 1.025 }
                        }
                        key={activeImage.src}
                        src={activeImage.src}
                        style={{
                          objectPosition:
                            activeImage.position || "center",
                        }}
                        transition={{
                          duration: shouldReduceMotion ? 0 : 0.45,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      />
                    )}
                  </AnimatePresence>

                  {product.badge && (
                    <span className="absolute left-4 top-4 rounded-full border border-white/60 bg-white/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-950 shadow-sm backdrop-blur-md">
                      {product.badge}
                    </span>
                  )}
                </motion.div>

                {galleryImages?.length > 1 && (
                  <div
                    aria-label="Choose product image"
                    className="flex items-center justify-center max-w-full gap-3 pb-1 mx-auto mt-4 overflow-x-auto"
                    role="group"
                  >
                    {galleryImages?.map((image, index) => {
                      const isActive = index === activeImageIndex;

                      return (
                        <button
                          aria-label={`Show product image ${index + 1}`}
                          aria-pressed={isActive}
                          className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white p-0.5 transition-[border-color,opacity,transform] duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 sm:h-20 sm:w-20 md:h-14 md:w-14 lg:h-20 lg:w-20 ${
                            isActive
                              ? "border-neutral-950 opacity-100"
                              : "border-transparent opacity-60 hover:scale-[1.03] hover:opacity-100"
                          }`}
                          key={image.src}
                          onClick={() => setActiveImageIndex(index)}
                          type="button"
                        >
                          <img
                            alt=""
                            aria-hidden="true"
                            className="object-cover w-full h-full rounded-lg"
                            src={image.src}
                            style={{
                              objectPosition: image.position || "center",
                            }}
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex min-w-0 items-center px-5 py-10 sm:px-8 sm:py-12 md:max-h-[calc(100dvh-2.5rem)] md:overflow-y-auto md:px-6 md:py-8 lg:max-h-[calc(100dvh-3rem)] lg:px-10 lg:py-12 xl:px-12">
                <div className="w-full">
                  <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber-800">
                    {category}
                    {product.size ? ` / ${product.size}` : ""}
                  </p>

                  <h2
                    className="mt-3 max-w-xl text-3xl font-semibold leading-tight tracking-[-0.035em] text-neutral-950 sm:text-4xl md:text-2xl lg:text-4xl"
                    id="quick-view-title"
                  >
                    {product.name}
                  </h2>
                  <VariantSelector product={product} onSelect={select} />

                  <div className="flex flex-wrap items-center mt-5 gap-x-3 gap-y-2 md:mt-3 lg:mt-5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                        product.inStock
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {product.inStock && (
                        <FiCheck aria-hidden="true" className="h-3.5 w-3.5" />
                      )}
                      {product.inStock ? "In stock" : "Out of stock"}
                    </span>
                    <span className="text-xs font-medium text-neutral-500">
                      Al Firdous Fragrances
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 mt-6 md:mt-4 lg:mt-6">
                    {product.compareAtPrice && (
                      <span className="text-base line-through text-neutral-400 sm:text-lg">
                        {formatPrice(product.compareAtPrice)}
                      </span>
                    )}
                    <span className="text-2xl font-semibold text-neutral-950">
                      {formatPrice(product.price)}
                    </span>
                    {discountPercentage && (
                      <span className="rounded-full bg-red-600 px-2.5 py-1 text-xs font-bold text-white">
                        Save {discountPercentage}%
                      </span>
                    )}
                  </div>

                  <p
                    className="max-w-xl mt-6 text-sm leading-7 text-neutral-600 sm:text-base md:hidden lg:block"
                    id="quick-view-description"
                  >
                    Discover this refined {category.toLowerCase()} and review
                    its presentation, availability and purchase details before
                    adding it to your fragrance collection.
                  </p>

                  <div className="h-px my-7 bg-neutral-200 md:my-5 lg:my-7" />

                  <div className="flex flex-wrap items-end justify-between gap-5">
                    <div>
                      <p className="mb-2 text-xs font-bold uppercase tracking-[0.13em] text-neutral-600">
                        Quantity
                      </p>
                      <div className="inline-flex items-center h-12 bg-white border rounded-full border-neutral-300">
                        <button
                          aria-label="Decrease quantity"
                          className="flex items-center justify-center transition-colors rounded-full h-11 w-11 text-neutral-700 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
                          disabled={quantity === 1}
                          onClick={() =>
                            setQuantity((current) =>
                              Math.max(1, current - 1),
                            )
                          }
                          type="button"
                        >
                          <FiMinus aria-hidden="true" className="w-4 h-4" />
                        </button>
                        <output
                          aria-live="polite"
                          className="text-sm font-semibold text-center min-w-10 text-neutral-950"
                        >
                          {quantity}
                        </output>
                        <button
                          aria-label="Increase quantity"
                          className="flex items-center justify-center transition-colors rounded-full h-11 w-11 text-neutral-700 hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
                          onClick={() =>
                            setQuantity((current) =>
                              Math.min(Math.max(1, product.stock), 99, current + 1),
                            )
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
                      <p className="mt-2 text-lg font-semibold text-neutral-950">
                        {formatPrice(subtotal)}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3 mt-8">
                    <button
                      className="group inline-flex min-h-14 flex-1 items-center justify-center gap-3 rounded-full border border-neutral-950 bg-neutral-950 px-5 text-sm font-bold text-white transition-[background-color,color,box-shadow] duration-300 hover:bg-white hover:text-neutral-950 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-3 disabled:cursor-not-allowed disabled:border-neutral-300 disabled:bg-neutral-300 disabled:text-neutral-600"
                      disabled={!product.inStock}
                      onClick={() => onAddToCart?.(product, quantity)}
                      type="button"
                    >
                      <FiShoppingBag
                        aria-hidden="true"
                        className="h-[18px] w-[18px]"
                      />
                      {product.inStock ? "Add to cart" : "Sold out"}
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
                      onClick={handleWishlist}
                      type="button"
                    >
                      <FiHeart
                        aria-hidden="true"
                        className="w-5 h-5"
                        fill={isWishlisted ? "currentColor" : "none"}
                      />
                    </button>
                  </div>

                  <p className="mt-4 text-xs leading-5 text-center text-neutral-500">
                    Secure checkout · Carefully packed · Nationwide delivery
                  </p>
                </div>
              </div>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export default ProductQuickView;
