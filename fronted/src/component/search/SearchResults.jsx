import { useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { FiSearch } from "react-icons/fi";
import { trendingSearches } from "../../data/searchData";
import useProgressiveList from "../../hooks/useProgressiveList";
import NewArrivalSliderCard from "../NewArrivalSliderCard";
import SearchResultLoader from "./SearchResultLoader";

const SearchResults = ({
  isShowingAll,
  matchedProducts,
  onAddToCart,
  onCloseSearch,
  onQuickView,
  onSearchTerm,
  onSetShowingAll,
  onToggleWishlist,
  query,
  suggestions,
  visibleProducts,
  wishlistedProducts,
}) => {
  const scrollContainerRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const hasQuery = Boolean(query.trim());
  const suggestionTerms = hasQuery ? suggestions : trendingSearches;
  const productLayout = isShowingAll
    ? "grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 xl:grid-cols-4 lg:gap-x-6 lg:gap-y-10"
    : "grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 lg:gap-7";
  const {
    displayedItems,
    hasMore,
    isLoading,
    sentinelRef,
  } = useProgressiveList({
    batchSize: 8,
    enabled: isShowingAll,
    items: visibleProducts,
    rootRef: scrollContainerRef,
  });

  return (
  <div
    className="flex-1 overflow-y-auto overscroll-contain bg-neutral-50/60 px-5 pb-8 sm:px-8 lg:px-12"
    ref={scrollContainerRef}
  >
    <div className="mx-auto max-w-[82rem]">
    <section aria-labelledby="search-suggestions-heading" className="pt-7">
      <h3
        className="border-b border-neutral-200 pb-3 text-base font-bold uppercase tracking-[0.04em] text-neutral-950 sm:text-lg"
        id="search-suggestions-heading"
      >
        {hasQuery ? "Suggestions" : "Trending now"}
      </h3>
      <AnimatePresence initial={false} mode="wait">
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          initial={{ opacity: 0, y: 6 }}
          key={hasQuery ? "suggestions" : "trending"}
          transition={{
            duration: shouldReduceMotion ? 0 : 0.28,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {suggestionTerms.length ? (
            <div className="mt-4 flex flex-wrap gap-2.5">
              {suggestionTerms.map((term) => (
                <button
                  className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 text-left text-sm text-neutral-600 shadow-sm transition-[background-color,color,border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 sm:text-base"
                  key={term}
                  onClick={() => onSearchTerm(term)}
                  type="button"
                >
                  <FiSearch aria-hidden="true" className="w-4 h-4 shrink-0" />
                  <span className="truncate">{term}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-neutral-500">
              Keep typing to find related products and fragrance categories.
            </p>
          )}
        </motion.div>
      </AnimatePresence>
    </section>

    <section aria-labelledby="search-products-heading" className="pt-8">
      <div className="flex items-end justify-between gap-4 pb-3 border-b border-neutral-200">
        <h3
          className="text-base font-bold uppercase tracking-[0.04em] text-neutral-950 sm:text-lg"
          id="search-products-heading"
        >
          {query ? "Search results" : "Popular products"}
        </h3>
        <p
          aria-live="polite"
          className="text-xs font-medium text-neutral-500 sm:text-sm"
        >
          {matchedProducts.length}{" "}
          {matchedProducts.length === 1 ? "product" : "products"}
        </p>
      </div>

      {displayedItems.length ? (
        <div className={`mt-4 ${productLayout}`}>
          {displayedItems.map((product) => (
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="h-full"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              key={product.slug}
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            >
              <NewArrivalSliderCard
                isWishlisted={wishlistedProducts.has(product.slug)}
                onAddToCart={onAddToCart}
                onAddToWishlist={onToggleWishlist}
                onNavigate={onCloseSearch}
                onQuickView={onQuickView}
                product={product}
              />
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="py-16 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white text-neutral-500 shadow-sm">
            <FiSearch aria-hidden="true" className="h-6 w-6" />
          </span>
          <p className="text-lg font-semibold text-neutral-950">
            No products found
          </p>
          <p className="mt-2 text-sm text-neutral-500">
            Try a product name, fragrance family or category.
          </p>
        </div>
      )}

      {hasMore && (
        <SearchResultLoader
          isLoading={isLoading}
          sentinelRef={sentinelRef}
        />
      )}

      {matchedProducts?.length > visibleProducts?.length && (
        <div className="pt-6 text-center border-t mt-9 border-neutral-200">
          <button
            className="inline-flex min-h-12 items-center justify-center px-5 text-sm font-bold uppercase tracking-[0.06em] text-neutral-950 underline-offset-8 transition-colors hover:text-amber-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
            onClick={() => onSetShowingAll(true)}
            type="button"
          >
            View all results ({matchedProducts.length})
          </button>
        </div>
      )}

      {isShowingAll && matchedProducts?.length > 3 && (
        <div className="text-center mt-7">
          <button
            className="text-sm font-semibold underline text-neutral-500 underline-offset-4 hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
            onClick={() => onSetShowingAll(false)}
            type="button"
          >
            Show fewer products
          </button>
        </div>
      )}
    </section>
    </div>
  </div>
  );
};

export default SearchResults;
