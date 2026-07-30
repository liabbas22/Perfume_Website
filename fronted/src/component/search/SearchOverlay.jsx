import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";

import {
  overlayMotion,
  rightDrawerVariants,
} from "../../animation/overlayMotion";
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
  const isExpandedLayout = useMediaQuery("(min-width: 640px)");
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

  const panelVariants = isExpandedLayout
    ? {
        closed: {
          opacity: 0,
          scale: 0.98,
          y: -22,
          transition: overlayMotion.close,
        },
        open: {
          opacity: 1,
          scale: 1,
          y: 0,
          transition: overlayMotion.open,
        },
      }
    : rightDrawerVariants;

  return createPortal(
    <>
      <AnimatePresence initial={false} onExitComplete={resetSearch}>
        {isOpen && (
          <motion.div
            animate={{ opacity: 1 }}
            aria-label="Product search overlay"
            className="overlay-close-cursor fixed inset-0 z-[80] bg-black/65 backdrop-blur-[3px]"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            key="search-backdrop"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeSearch();
            }}
            transition={overlayMotion.backdrop}
          />
        )}

        {isOpen && (
          <motion.div
            animate="open"
            className="pointer-events-none fixed inset-0 z-[81] flex items-stretch justify-end sm:items-center sm:justify-center sm:p-4"
            exit="closed"
            initial="closed"
            key="search-panel"
            variants={panelVariants}
          >
            <section
              aria-labelledby="product-search-heading"
              aria-modal="true"
              className="pointer-events-auto flex h-[100dvh] w-full max-w-[30rem] flex-col overflow-hidden bg-white shadow-[0_30px_100px_rgba(0,0,0,0.32)] sm:h-[calc(100dvh-2rem)] sm:max-w-[calc(100vw-2rem)] sm:rounded-[1.75rem] sm:border sm:border-white/40 lg:max-h-[54rem] lg:max-w-[90rem]"
              ref={dialogRef}
              role="dialog"
            >
              <SearchHeader
                inputRef={inputRef}
                onClose={closeSearch}
                query={query}
                resultCount={matchedProducts.length}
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
            </section>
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
