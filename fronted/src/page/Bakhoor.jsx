import { Link } from "react-router-dom";

import BakhoorCategoryCard from "../component/bakhoor/BakhoorCategoryCard";
import CatalogEditorial from "../component/catalog/CatalogEditorial";
import ProductQuickView from "../component/ProductQuickView";
import ProductRail from "../component/product/ProductRail";
import {
  bakhoorCategories,
  bakhoorEditorial,
} from "../data/bakhoorData";
import { useRecentlyViewed } from "../context/RecentlyViewedContext";
import useProductInteractions from "../hooks/useProductInteractions";

const Bakhoor = () => {
  const interactions = useProductInteractions();
  const { recentlyViewedProducts } = useRecentlyViewed();

  return (
    <>
      <main className="bg-white text-neutral-950">
        <section
          aria-labelledby="bakhoor-heading"
          className="mx-auto max-w-[100rem] px-4 pb-20 pt-6 sm:px-6 lg:px-8 lg:pb-24 xl:px-10"
        >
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
              <li aria-current="page">Bakhoor</li>
            </ol>
          </nav>

          <header className="mx-auto max-w-3xl pb-10 pt-14 text-center sm:pb-12 sm:pt-16 lg:pb-16 lg:pt-20">
            <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-amber-800">
              Scent your space
            </p>
            <h1
              className="mt-3 text-4xl font-semibold tracking-[-0.045em] sm:text-5xl lg:text-6xl"
              id="bakhoor-heading"
            >
              Bakhoor
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-neutral-600 sm:text-base sm:leading-8">
              Explore traditional and electric burners alongside aromatic
              bakhoor wood, selected for welcoming homes and memorable
              gatherings.
            </p>
          </header>

          <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 lg:gap-7">
            {bakhoorCategories.map((category, index) => (
              <BakhoorCategoryCard
                category={category}
                index={index}
                key={category.id}
              />
            ))}
          </div>
        </section>

        <CatalogEditorial sections={bakhoorEditorial} />

        <ProductRail
          eyebrow="Continue exploring"
          id="bakhoor-recently-viewed"
          onAddToCart={interactions.addToCart}
          onAddToWishlist={interactions.toggleWishlist}
          onQuickView={interactions.openQuickView}
          products={recentlyViewedProducts.slice(0, 8)}
          title="Recently Viewed Products"
        />
      </main>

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

export default Bakhoor;
