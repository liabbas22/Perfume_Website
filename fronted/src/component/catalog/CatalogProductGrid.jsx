import { motion, useReducedMotion } from "framer-motion";
import NewArrivalSliderCard from "../NewArrivalSliderCard";

const gridLayouts = {
  1: "grid-cols-1 max-w-2xl",
  2: "grid-cols-2",
  3: "grid-cols-2 sm:grid-cols-3",
  4: "grid-cols-2 sm:grid-cols-3 xl:grid-cols-4",
};

const CatalogProductGrid = ({
  gridColumns,
  hasMore,
  isLoadingMore,
  onAddToCart,
  onAddToWishlist,
  onLoadMore,
  onQuickView,
  products,
  totalCount,
  wishlistedProducts,
}) => {
  const shouldReduceMotion = useReducedMotion();

  if (!products?.length) {
    return (
      <div className="flex min-h-[28rem] flex-col items-center justify-center text-center">
        <p className="text-2xl font-semibold text-neutral-950">
          No products found
        </p>
        <p className="max-w-md mt-2 text-sm leading-6 text-neutral-500">
          Try another category, availability option or price range.
        </p>
      </div>
    );
  }

  return (
    <>
      <div
        className={`mx-auto mt-8 grid w-full gap-x-3 gap-y-9 sm:gap-x-5 sm:gap-y-12 xl:gap-x-7 ${
          gridLayouts[gridColumns] || gridLayouts[4]
        }`}
      >
        {products?.map((product, index) => (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="h-full"
            initial={
              shouldReduceMotion
                ? false
                : { opacity: 0, y: index < 8 ? 10 : 16 }
            }
            key={product.slug}
            transition={{
              delay: shouldReduceMotion ? 0 : Math.min(index % 8, 4) * 0.04,
              duration: shouldReduceMotion ? 0 : 0.42,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <NewArrivalSliderCard
              isWishlisted={wishlistedProducts.has(product.slug)}
              onAddToCart={onAddToCart}
              onAddToWishlist={onAddToWishlist}
              onQuickView={onQuickView}
              product={product}
            />
          </motion.div>
        ))}
      </div>

      <div className="max-w-sm mx-auto mt-16 text-center">
        <p className="text-sm font-medium text-neutral-500">
          Showing 1–{products.length} of {totalCount} total
        </p>
        <div className="mx-auto mt-3 h-0.5 w-36 overflow-hidden bg-neutral-200">
          <span
            className="block h-full bg-neutral-950 transition-[width] duration-500"
            style={{
              width: `${Math.min(100, (products.length / totalCount) * 100)}%`,
            }}
          />
        </div>

        {hasMore && (
          <button
            className="inline-flex items-center justify-center w-full gap-3 px-8 mt-6 text-sm font-semibold transition-colors bg-white border rounded-full min-h-14 border-neutral-950 text-neutral-950 hover:bg-neutral-950 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-3 disabled:cursor-wait disabled:opacity-70"
            disabled={isLoadingMore}
            onClick={onLoadMore}
            type="button"
          >
            {isLoadingMore && (
              <span
                aria-hidden="true"
                className="w-5 h-5 border-2 rounded-full animate-spin border-neutral-300 border-t-current"
              />
            )}
            {isLoadingMore ? "Loading products..." : "Show more"}
          </button>
        )}
      </div>
    </>
  );
};

export default CatalogProductGrid;
