import { useCatalog, useCollectionProducts } from "../context/CatalogContext";
import CatalogStatus from "../component/catalog/CatalogStatus";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import CatalogFilters from "../component/catalog/CatalogFilters";
import CatalogEditorial from "../component/catalog/CatalogEditorial";
import CatalogPanel from "../component/catalog/CatalogPanel";
import CatalogProductGrid from "../component/catalog/CatalogProductGrid";
import CatalogSortOptions from "../component/catalog/CatalogSortOptions";
import CatalogToolbar from "../component/catalog/CatalogToolbar";
import ProductQuickView from "../component/ProductQuickView";
import ProductRail from "../component/product/ProductRail";
import { useRecentlyViewed } from "../context/RecentlyViewedContext";
import { getCatalogCollection } from "../data/catalogCollections";
import useMediaQuery from "../hooks/useMediaQuery";
import useProductCatalog from "../hooks/useProductCatalog";
import useProductInteractions from "../hooks/useProductInteractions";

const Products = ({ collectionKey = "shop" }) => {
  const collection = getCatalogCollection(collectionKey);
  const { recentlyViewedProducts } = useRecentlyViewed();
  const catalogProducts = useCollectionProducts(collectionKey);
  const { loading, error, retry } = useCatalog();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const isTablet = useMediaQuery("(min-width: 640px) and (max-width: 1023px)");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isSortOpen, setIsSortOpen] = useState(false);
  const catalog = useProductCatalog(catalogProducts, {
    initialGridColumns: 4,
    initialPageSize: 15,
    initialSortBy: ["best-selling", "relevant"].includes(collection.defaultSort) ? "featured" : collection.defaultSort,
  });
  const [priceDraft, setPriceDraft] = useState([0, catalog.maximumPrice]);
  const interactions = useProductInteractions();
  const {
    maximumPrice,
    resetFilters: resetCatalogFilters,
    setGridColumns,
  } = catalog;
  const closeFilters = useCallback(() => setIsFilterOpen(false), []);
  const closeSort = useCallback(() => setIsSortOpen(false), []);

  useEffect(() => {
    setGridColumns(isDesktop ? 4 : isTablet ? 3 : 2);
  }, [isDesktop, isTablet, setGridColumns]);

  useEffect(() => {
    window.scrollTo({ left: 0, top: 0 });
  }, [collectionKey]);

  useEffect(() => {
    resetCatalogFilters();
    setPriceDraft([0, maximumPrice]);
    setIsFilterOpen(false);
    setIsSortOpen(false);
  }, [collectionKey, maximumPrice, resetCatalogFilters]);

  const applyPriceRange = () => catalog?.setPriceRange(priceDraft);
  const resetFilters = () => {
    catalog.resetFilters();
    setPriceDraft([0, catalog?.maximumPrice]);
  };

  const filters = (
    <CatalogFilters
      availability={catalog.availability}
      categories={catalog?.categories}
      category={catalog?.category}
      maximumPrice={catalog?.maximumPrice}
      onAddToCart={interactions?.addToCart}
      onAddToWishlist={interactions?.toggleWishlist}
      onApplyPrice={applyPriceRange}
      onAvailabilityChange={catalog?.setAvailability}
      onCategoryChange={catalog?.setCategory}
      onPriceDraftChange={setPriceDraft}
      onQuickView={interactions?.openQuickView}
      priceDraft={priceDraft}
      products={catalogProducts}
      wishlistedProducts={interactions?.wishlistedProducts}
    />
  );

  if (loading || error) return <main><CatalogStatus loading={loading} error={error} onRetry={retry} /></main>;

  return (
    <>
      <main className="bg-white text-neutral-950">
        <div className="mx-auto max-w-[100rem] px-4 pb-20 pt-6 sm:px-6 lg:px-8 lg:pb-24 xl:px-10">
          <nav aria-label="Breadcrumb" className="text-sm text-neutral-500">
            <ol className="flex items-center gap-2">
              <li>
                <Link
                  className="transition-colors hover:text-neutral-950"
                  to="/"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page">{collection.breadcrumb}</li>
            </ol>
          </nav>

          <div className="mt-8 grid gap-9 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)] xl:gap-10">
            <aside
              aria-label="Product filters"
              className="hidden self-start lg:sticky lg:top-[7rem] lg:block lg:max-h-[calc(100dvh-8rem)] lg:overflow-y-auto lg:pr-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-[0.06em]">
                  Filters
                </h2>
                <button
                  className="text-xs font-semibold underline text-neutral-500 underline-offset-4 hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
                  onClick={resetFilters}
                  type="button"
                >
                  Reset
                </button>
              </div>
              {filters}
            </aside>

            <section
              aria-labelledby={`${collection.id}-heading`}
              className="min-w-0"
            >
              <div className="flex items-end justify-between gap-4">
                <div className="max-w-4xl">
                  <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-amber-800">
                    {collection.eyebrow}
                  </p>
                  <h1
                    className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-neutral-950 sm:text-4xl"
                    id={`${collection.id}-heading`}
                  >
                    {collection.title}
                  </h1>
                  {collection.description && (
                    <p className="max-w-4xl mt-5 text-sm leading-7 text-neutral-600 sm:text-base sm:leading-8">
                      {collection.description}
                    </p>
                  )}
                </div>
                <p className="text-sm shrink-0 whitespace-nowrap text-neutral-500 lg:hidden">
                  {catalog?.filteredProducts?.length} products
                </p>
              </div>

              <div className="mt-7">
                <CatalogToolbar
                  compactGridColumns={isTablet ? 3 : 2}
                  gridColumns={catalog?.gridColumns}
                  onGridColumnsChange={catalog.setGridColumns}
                  onOpenFilters={() => setIsFilterOpen(true)}
                  onOpenSort={() => setIsSortOpen(true)}
                  onPageSizeChange={catalog.setPageSize}
                  onSortChange={catalog.setSortBy}
                  pageSize={catalog.pageSize}
                  resultCount={catalog.filteredProducts.length}
                  sortBy={catalog.sortBy}
                />
              </div>

              <CatalogProductGrid
                gridColumns={catalog?.gridColumns}
                hasMore={catalog?.hasMore}
                isLoadingMore={catalog?.isLoadingMore}
                onAddToCart={interactions?.addToCart}
                onAddToWishlist={interactions?.toggleWishlist}
                onLoadMore={catalog?.loadMore}
                onQuickView={interactions?.openQuickView}
                products={catalog?.visibleProducts}
                totalCount={catalog?.filteredProducts.length}
                wishlistedProducts={interactions?.wishlistedProducts}
              />
            </section>
          </div>
        </div>

        <CatalogEditorial sections={collection.editorial} />

        <ProductRail
          eyebrow="Continue exploring"
          id="catalog-recently-viewed"
          onAddToCart={interactions.addToCart}
          onAddToWishlist={interactions.toggleWishlist}
          onQuickView={interactions.openQuickView}
          products={recentlyViewedProducts.slice(0, 8)}
          title="Recently Viewed Products"
        />
      </main>

      <CatalogPanel
        isOpen={isFilterOpen}
        onClose={closeFilters}
        title="Filters"
        variant="drawer"
      >
        <div className="flex-1 px-5 pb-24 overflow-y-auto">{filters}</div>
        <div className="absolute inset-x-0 bottom-0 z-30 p-4 bg-white border-t border-neutral-200">
          <button
            className="inline-flex items-center justify-center w-full px-5 text-sm font-semibold text-white rounded-full min-h-12 bg-neutral-950"
            onClick={closeFilters}
            type="button"
          >
            View {catalog?.filteredProducts?.length} products
          </button>
        </div>
      </CatalogPanel>

      <CatalogPanel
        isOpen={isSortOpen}
        onClose={closeSort}
        title="Sort by"
        variant="sheet"
      >
        <CatalogSortOptions
          onChange={(value) => {
            catalog.setSortBy(value);
            closeSort();
          }}
          sortBy={catalog.sortBy}
        />
      </CatalogPanel>

      <ProductQuickView
        isOpen={interactions.isQuickViewOpen}
        isWishlisted={interactions.wishlistedProducts.has(
          interactions.quickViewProduct?.slug,
        )}
        onAddToCart={interactions.addToCart}
        onAddToWishlist={interactions.toggleWishlist}
        onAfterClose={interactions.clearQuickView}
        onClose={interactions.closeQuickView}
        product={interactions.quickViewProduct}
      />
    </>
  );
};

export default Products;
