import React, { useEffect, useRef, useState } from "react";
import { useCollectionProducts } from "../context/CatalogContext";
import NewArrivalCard from "./NewArrivalCard";

const INITIAL_PRODUCT_COUNT = 8;
const PRODUCTS_PER_LOAD = 8;
const LOAD_DELAY_MS = 650;

const PureAttarCollection = ({ onAddToCart, onAddToWishlist, onQuickView }) => {
  const newArrivalProducts = useCollectionProducts("oud-attar");
  const [visibleProductCount, setVisibleProductCount] = useState(
    INITIAL_PRODUCT_COUNT,
  );
  const [isLoading, setIsLoading] = useState(false);
  const loadTimerRef = useRef(null);

  const visibleProducts = newArrivalProducts.slice(0, visibleProductCount);
  const hasMoreProducts = visibleProductCount < newArrivalProducts.length;

  useEffect(
    () => () => {
      if (loadTimerRef.current) clearTimeout(loadTimerRef.current);
    },
    [],
  );

  const handleLoadMore = () => {
    if (isLoading || !hasMoreProducts) return;

    setIsLoading(true);
    loadTimerRef.current = setTimeout(() => {
      setVisibleProductCount((currentCount) =>
        Math.min(currentCount + PRODUCTS_PER_LOAD, newArrivalProducts.length),
      );
      setIsLoading(false);
    }, LOAD_DELAY_MS);
  };

  return (
    <section
      aria-labelledby="pure-attars-heading"
      className="px-4 py-10 sm:px-6 sm:py-8 lg:px-8 lg:py-16"
      id="pure-attars"
    >
      <div className="mx-auto max-w-[90rem]">
        <div className="flex items-center gap-4 mb-10 sm:gap-7 lg:mb-12">
          <span aria-hidden="true" className="flex-1 h-px bg-neutral-800" />

          <div className="max-w-[18rem] text-center sm:max-w-md">
            <h2
              className="text-3xl font-bold leading-[1.05] tracking-wide text-gray-900"
              id="pure-attars-heading"
            >
              Pure Attars
              <br className="md:hidden" />
              <span className="md:ml-2">Collection</span>
            </h2>
          </div>

          <span aria-hidden="true" className="flex-1 h-px bg-neutral-800" />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 lg:gap-6">
          {visibleProducts.map((product) => (
            <NewArrivalCard
              key={product.id}
              onAddToCart={onAddToCart}
              onAddToWishlist={onAddToWishlist}
              onQuickView={onQuickView}
              product={product}
            />
          ))}
        </div>

        {hasMoreProducts && (
          <div className="flex justify-center mt-10 sm:mt-12">
            <button
              aria-busy={isLoading}
              className="group/load inline-flex min-h-12 min-w-[14rem] items-center justify-center rounded-full border
               border-neutral-950 bg-white px-7 py-3 text-sm font-semibold leading-5 tracking-[0.08em]
                text-neutral-950 transition-[background-color,color,box-shadow] duration-300 hover:bg-gray-900 hover:text-white hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 disabled:cursor-wait"
              disabled={isLoading}
              onClick={handleLoadMore}
              type="button"
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="w-4 h-4 transition-colors border-2 rounded-full animate-spin border-neutral-300 border-t-neutral-950 group-hover/load:border-white/40 group-hover/load:border-t-white"
                  />
                  <span>LOADING PRODUCTS</span>
                </span>
              ) : (
                "SHOP ALL PRODUCTS"
              )}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default PureAttarCollection;
