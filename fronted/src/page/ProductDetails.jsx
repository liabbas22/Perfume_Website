import { useCallback, useEffect, useMemo, useState } from "react";
import { FiChevronRight } from "react-icons/fi";
import { Link, useParams } from "react-router-dom";

import ProductQuickView from "../component/ProductQuickView";
import ProductGallery from "../component/product/ProductGallery";
import ProductInformation from "../component/product/ProductInformation";
import ProductPurchasePanel from "../component/product/ProductPurchasePanel";
import ProductRail from "../component/product/ProductRail";
import { useCatalog } from "../context/CatalogContext";
import useLiveProduct from "../hooks/useLiveProduct";
import CatalogStatus from "../component/catalog/CatalogStatus";
import { useCart } from "../context/CartContext";
import { useRecentlyViewed } from "../context/RecentlyViewedContext";
import { useWishlist } from "../context/WishlistContext";
import useProductOrigin from "../hooks/useProductOrigin";

const ProductDetails = () => {
  const { addItem } = useCart();
  const { toggleWishlist, wishlistedProducts } = useWishlist();
  const { recentlyViewedProducts: recentlyViewedHistory, trackProduct } =
    useRecentlyViewed();
  const productOrigin = useProductOrigin();
  const { slug } = useParams();
  const { product, loading, error, retry } = useLiveProduct(slug);
  const {
    products,
    loading: catalogLoading,
    error: catalogError,
    retry: retryCatalog,
  } = useCatalog();
  const relatedProducts = useMemo(
    () =>
      products
        .filter(
          (entry) =>
            entry.id !== product?.id &&
            entry.productType === product?.productType,
        )
        .slice(0, 8),
    [products, product],
  );
  const recentlyViewedProducts = recentlyViewedHistory.slice(0, 8);
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const openQuickView = useCallback((selectedProduct) => {
    setQuickViewProduct(selectedProduct);
    setIsQuickViewOpen(true);
  }, []);

  const closeQuickView = useCallback(() => {
    setIsQuickViewOpen(false);
  }, []);

  const clearQuickViewProduct = useCallback(() => {
    setQuickViewProduct(null);
  }, []);

  useEffect(() => {
    const previousTitle = document.title;

    if (product) {
      document.title =
        product.seo?.title ||
        [product.name, product.brand].filter(Boolean).join(" | ");
    }

    window.scrollTo({ top: 0, behavior: "auto" });

    return () => {
      document.title = previousTitle;
    };
  }, [product]);

  useEffect(() => {
    if (product) trackProduct(product);
  }, [product, trackProduct]);

  if (loading || error)
    return (
      <main>
        <CatalogStatus loading={loading} error={error} onRetry={retry} />
      </main>
    );

  if (!product) {
    return (
      <main
        className="flex min-h-[60vh] items-center justify-center bg-white px-5 py-20 text-center"
        id="main-content"
      >
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-800">
            Product unavailable
          </p>
          <h1 className="mt-3 text-4xl font-semibold text-neutral-950">
            We could not find this fragrance.
          </h1>
          <Link
            className="inline-flex items-center justify-center mt-8 text-sm font-bold text-white transition-colors rounded-full min-h-12 bg-neutral-950 px-7 hover:bg-amber-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
            to="/"
          >
            Return to shop
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main id="main-content">
      <div className="px-4 pt-6 pb-16 bg-white sm:px-6 sm:pb-20 sm:pt-8 lg:px-8 lg:pb-24">
        <div className="mx-auto max-w-[90rem]">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2 text-sm text-neutral-500">
              <li>
                <Link
                  className="transition-colors rounded-sm hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
                  to="/"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true">
                <FiChevronRight className="w-4 h-4" />
              </li>
              {productOrigin.pathname !== "/" && (
                <>
                  <li>
                    <Link
                      className="transition-colors rounded-sm hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
                      to={productOrigin.pathname}
                    >
                      {productOrigin.label}
                    </Link>
                  </li>
                  <li aria-hidden="true">
                    <FiChevronRight className="w-4 h-4" />
                  </li>
                </>
              )}
              <li aria-current="page" className="font-medium text-neutral-950">
                {product?.name}
              </li>
            </ol>
          </nav>

          <div className="mt-7 grid items-start gap-10 xl:grid-cols-[minmax(0,1.08fr)_minmax(25rem,0.92fr)] xl:gap-14 2xl:gap-20">
            <ProductGallery
              images={product?.gallery}
              productName={product?.name}
            />

            <div className="min-w-0">
              <ProductPurchasePanel
                canAddToCart={!catalogLoading && !catalogError}
                isWishlisted={wishlistedProducts.has(product.slug)}
                onAddToCart={addItem}
                onToggleWishlist={toggleWishlist}
                product={product}
              />
              <ProductInformation product={product} />
              {(catalogLoading || catalogError) && (
                <CatalogStatus
                  loading={catalogLoading}
                  error={catalogError}
                  onRetry={retryCatalog}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      <ProductRail
        eyebrow="Complete your collection"
        id="related-products"
        onAddToCart={addItem}
        onAddToWishlist={toggleWishlist}
        onQuickView={openQuickView}
        products={relatedProducts}
        title="Related products"
        wishlistedProducts={wishlistedProducts}
      />

      <ProductRail
        eyebrow="Continue exploring"
        id="recently-viewed-products"
        onAddToCart={addItem}
        onAddToWishlist={toggleWishlist}
        onQuickView={openQuickView}
        products={recentlyViewedProducts}
        title="Recently viewed products"
        wishlistedProducts={wishlistedProducts}
      />

      <ProductQuickView
        isOpen={isQuickViewOpen}
        isWishlisted={wishlistedProducts.has(quickViewProduct?.slug)}
        onAddToCart={addItem}
        onAddToWishlist={toggleWishlist}
        onAfterClose={clearQuickViewProduct}
        onClose={closeQuickView}
        product={quickViewProduct}
      />
    </main>
  );
};

export default ProductDetails;
