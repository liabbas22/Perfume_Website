import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import { useCart } from "../../context/CartContext";
import { productCatalog } from "../../data/productDetailsData";
import useMediaQuery from "../../hooks/useMediaQuery";
import useModalAccessibility from "../../hooks/useModalAccessibility";
import useProductSearch from "../../hooks/useProductSearch";
import ProductQuickView from "../ProductQuickView";
import SearchHeader from "./SearchHeader";
import SearchResults from "./SearchResults";

const SearchOverlay = ({ isOpen, onClose }) => {
  const { addItem } = useCart();
  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const shouldReduceMotion = useReducedMotion();
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [wishlistedProducts, setWishlistedProducts] = useState(() => new Set());
  const {
    isShowingAll,
    matchedProducts,
    query,
    resetSearch,
    setIsShowingAll,
    setQuery,
    suggestions,
    visibleProducts,
  } = useProductSearch(productCatalog);

  useModalAccessibility({
    dialogRef,
    initialFocusRef: inputRef,
    isEscapeBlocked: isQuickViewOpen,
    isOpen,
    onClose,
  });

  const closeSearch = useCallback(() => {
    if (isQuickViewOpen) return;
    onClose();
  }, [isQuickViewOpen, onClose]);

  const openQuickView = (product) => {
    setQuickViewProduct(product);
    setIsQuickViewOpen(true);
  };

  const closeQuickView = () => setIsQuickViewOpen(false);

  const handleAddToCart = (product, quantity) => {
    setIsQuickViewOpen(false);
    onClose();
    addItem(product, quantity);
  };

  const toggleWishlist = (product) => {
    setWishlistedProducts((currentProducts) => {
      const nextProducts = new Set(currentProducts);

      if (nextProducts.has(product.slug)) {
        nextProducts.delete(product.slug);
      } else {
        nextProducts.add(product.slug);
      }

      return nextProducts;
    });
  };

  const handleTrendingSearch = (term) => {
    setQuery(term);
    inputRef.current?.focus();
  };

  if (typeof document === "undefined") return null;

  const panelMotion = shouldReduceMotion
    ? {}
    : isDesktop
      ? {
          initial: { opacity: 0, scale: 0.992, y: -24 },
          animate: { opacity: 1, scale: 1, y: 0 },
          exit: { opacity: 0, scale: 0.992, y: -18 },
        }
      : {
          initial: { opacity: 0.75, x: "100%" },
          animate: { opacity: 1, x: 0 },
          exit: { opacity: 0.75, x: "100%" },
        };

  return createPortal(
    <>
      <AnimatePresence initial={false} onExitComplete={resetSearch}>
        {isOpen && (
          <motion.div
            animate={{ opacity: 1 }}
            aria-label="Product search overlay"
            className="fixed inset-0 z-[80] flex justify-end bg-black/65 lg:items-start lg:justify-center lg:p-4"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeSearch();
            }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.3 }}
          >
            <motion.section
              {...panelMotion}
              aria-labelledby="product-search-heading"
              aria-modal="true"
              className="flex h-[100dvh] w-full max-w-[30rem] flex-col overflow-hidden bg-white shadow-2xl lg:mt-1 lg:h-auto lg:max-h-[calc(100dvh-2.5rem)] lg:w-full lg:max-w-[1500px]"
              ref={dialogRef}
              role="dialog"
              transition={{
                duration: shouldReduceMotion ? 0 : 0.42,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <SearchHeader
                inputRef={inputRef}
                onClose={closeSearch}
                query={query}
                setQuery={setQuery}
              />
              <SearchResults
                isShowingAll={isShowingAll}
                matchedProducts={matchedProducts}
                onAddToCart={handleAddToCart}
                onCloseSearch={onClose}
                onQuickView={openQuickView}
                onSearchTerm={handleTrendingSearch}
                onSetShowingAll={setIsShowingAll}
                onToggleWishlist={toggleWishlist}
                query={query}
                suggestions={suggestions}
                visibleProducts={visibleProducts}
                wishlistedProducts={wishlistedProducts}
              />
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>

      <ProductQuickView
        isOpen={isQuickViewOpen}
        onAddToCart={handleAddToCart}
        onAddToWishlist={toggleWishlist}
        onAfterClose={() => setQuickViewProduct(null)}
        onClose={closeQuickView}
        product={quickViewProduct}
      />
    </>,
    document.body,
  );
};

export default SearchOverlay;
