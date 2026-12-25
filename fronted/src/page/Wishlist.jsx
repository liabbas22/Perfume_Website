import { useCatalog } from "../context/CatalogContext";
import CatalogStatus from "../component/catalog/CatalogStatus";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiHeart } from "react-icons/fi";
import { Link } from "react-router-dom";

import NewArrivalSliderCard from "../component/NewArrivalSliderCard";
import ProductQuickView from "../component/ProductQuickView";
import WishlistViewControls from "../component/wishlist/WishlistViewControls";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { wishlistPageContent } from "../data/wishlist/wishlistData";
import useMediaQuery from "../hooks/useMediaQuery";

const gridLayouts = {
  1: "grid-cols-1 max-w-2xl",
  2: "grid-cols-2",
  3: "grid-cols-2 sm:grid-cols-3",
  4: "grid-cols-2 sm:grid-cols-3 xl:grid-cols-4",
};

const Wishlist = () => {
  const { loading, error, retry } = useCatalog();
  const { addItem } = useCart();
  const {
    clearWishlist,
    itemCount,
    items,
    toggleWishlist,
    wishlistedProducts,
  } = useWishlist();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const isTablet = useMediaQuery("(min-width: 640px) and (max-width: 1023px)");
  const [gridColumns, setGridColumns] = useState(4);
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  useEffect(() => {
    setGridColumns(isDesktop ? 4 : isTablet ? 3 : 2);
  }, [isDesktop, isTablet]);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Wishlist | Al Firdous Fragrances";
    window.scrollTo({ left: 0, top: 0 });

    return () => {
      document.title = previousTitle;
    };
  }, []);

  const openQuickView = useCallback((product) => {
    setQuickViewProduct(product);
    setIsQuickViewOpen(true);
  }, []);

  const closeQuickView = useCallback(() => setIsQuickViewOpen(false), []);

  if (loading || error) return <CatalogStatus loading={loading} error={error} onRetry={retry} />;

  return (
    <>
      <main
        className="min-h-[65vh] bg-white px-4 pb-20 pt-6 text-neutral-950 sm:px-6 sm:pb-24 lg:px-8 xl:px-10"
        id="main-content"
      >
        <div className="mx-auto max-w-[100rem]">
          <nav aria-label="Breadcrumb" className="text-sm text-neutral-500">
            <ol className="flex items-center gap-2">
              <li>
                <Link
                  className="transition-colors hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
                  to="/"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page">{wishlistPageContent.breadcrumb}</li>
            </ol>
          </nav>

          <header className="flex flex-col gap-5 pt-12 pb-8 border-b border-neutral-200 sm:flex-row sm:items-end sm:justify-between lg:pb-10 lg:pt-16">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-amber-800">
                {wishlistPageContent.eyebrow}
              </p>
              <h1 className="mt-2 text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
                {wishlistPageContent.title}
              </h1>
              <p aria-live="polite" className="mt-3 text-sm text-neutral-500">
                {itemCount} {itemCount === 1 ? "fragrance" : "fragrances"} saved
              </p>
            </div>

            {itemCount > 0 && (
              <button
                className="self-start text-sm font-semibold underline transition-colors decoration-neutral-300 underline-offset-4 hover:text-amber-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-4 sm:self-auto"
                onClick={clearWishlist}
                type="button"
              >
                Clear wishlist
              </button>
            )}
          </header>

          {itemCount > 0 ? (
            <>
              <div className="flex items-center justify-between gap-4 py-5 border-b border-neutral-200">
                <span className="text-sm font-semibold uppercase tracking-[0.08em] text-neutral-700">
                  View as
                </span>
                <WishlistViewControls
                  gridColumns={gridColumns}
                  maxColumns={isDesktop ? 4 : isTablet ? 3 : 2}
                  onGridColumnsChange={setGridColumns}
                />
              </div>

              <motion.div
                className={`mx-auto mt-8 grid w-full gap-x-3 gap-y-10 sm:gap-x-5 sm:gap-y-12 xl:gap-x-7 ${
                  gridLayouts[gridColumns] || gridLayouts[4]
                }`}
                layout
              >
                <AnimatePresence initial={false}>
                  {items?.map((product, index) => (
                    <motion.div
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      className="h-full"
                      exit={{ opacity: 0, scale: 0.96, y: -8 }}
                      initial={{ opacity: 0, scale: 0.98, y: 12 }}
                      key={product.slug}
                      layout
                      transition={{
                        delay: Math.min(index, 4) * 0.04,
                        duration: 0.42,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      <NewArrivalSliderCard
                        isWishlisted
                        onAddToCart={addItem}
                        onAddToWishlist={toggleWishlist}
                        onQuickView={openQuickView}
                        product={product}
                        wishlistMode
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
            </>
          ) : (
            <section className="flex min-h-[30rem] flex-col items-center justify-center px-4 py-20 text-center">
              <span className="flex items-center justify-center w-20 h-20 rounded-full bg-neutral-100 text-neutral-950">
                <FiHeart aria-hidden="true" className="w-8 h-8" />
              </span>
              <h2 className="mt-7 text-3xl font-semibold tracking-[-0.03em]">
                {wishlistPageContent.emptyTitle}
              </h2>
              <p className="max-w-md mt-3 text-sm leading-7 text-neutral-500 sm:text-base">
                {wishlistPageContent.emptyDescription}
              </p>
              <Link
                className="mt-8 inline-flex min-h-[52px] items-center justify-center rounded-full bg-neutral-950 px-8 text-sm font-bold text-white transition-colors hover:bg-amber-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-4"
                to="/products"
              >
                Explore products
              </Link>
            </section>
          )}
        </div>
      </main>

      <ProductQuickView
        isOpen={isQuickViewOpen}
        isWishlisted={wishlistedProducts.has(quickViewProduct?.slug)}
        onAddToCart={addItem}
        onAddToWishlist={toggleWishlist}
        onAfterClose={() => setQuickViewProduct(null)}
        onClose={closeQuickView}
        product={quickViewProduct}
      />
    </>
  );
};

export default Wishlist;
