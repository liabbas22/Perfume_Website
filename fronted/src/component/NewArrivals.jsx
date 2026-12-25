import { useCollectionProducts } from "../context/CatalogContext";
import React, { useMemo, useRef, useState } from "react";
import { A11y, Keyboard, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";

import {
  newArrivalSliderCategories,
  newArrivalSliderPromo,
} from "../data/tempData";
import NewArrivalSliderCard from "./NewArrivalSliderCard";

const NewArrivals = ({ onAddToCart, onAddToWishlist, onQuickView }) => {
  const newArrivalSliderProducts = useCollectionProducts("new-arrivals");
  const [activeCategory, setActiveCategory] = useState(
    newArrivalSliderCategories[0].id,
  );
  const [navigationState, setNavigationState] = useState({
    isBeginning: true,
    isEnd: false,
  });
  const swiperRef = useRef(null);

  const visibleProducts = useMemo(
    () =>
      newArrivalSliderProducts.filter(
        (product) => ({ perfumes: ["perfume"], "oud-attar": ["attar", "oud-attar"], bakhoor: ["bakhoor", "bakhoor-wood", "electric-burner", "non-electric-burner"] }[activeCategory] || []).includes(product.productType),
      ),
    [activeCategory, newArrivalSliderProducts],
  );

  const activeCategoryLabel =
    newArrivalSliderCategories.find(
      (category) => category.id === activeCategory,
    )?.label || "products";

  const updateNavigationState = (swiper) => {
    setNavigationState({
      isBeginning: swiper.isBeginning,
      isEnd: swiper.isEnd,
    });
  };

  const handleCategoryChange = (categoryId) => {
    if (categoryId === activeCategory) return;
    setActiveCategory(categoryId);
    setNavigationState({ isBeginning: true, isEnd: false });
  };

  return (
    <section
      aria-labelledby="new-arrivals-heading"
      className="px-4 py-10 overflow-hidden bg-white sm:px-6 sm:py-12 lg:px-8 lg:py-16"
      id="new-arrivals"
    >
      <div className="mx-auto max-w-[118rem]">
        <div className="text-center">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-neutral-500 ">
            Discover the latest
          </p>
          <h2
            className="text-3xl font-bold tracking-wide text-gray-900"
            id="new-arrivals-heading"
          >
            New Arrivals
          </h2>
        </div>

        <div
          aria-label="New arrival categories"
          className="mt-3 lg:mt-4 flex snap-x snap-mandatory items-center gap-8 overflow-x-auto px-1 pb-2 sm:justify-center sm:gap-12 [&::-webkit-scrollbar]:hidden"
          role="tablist"
        >
          {newArrivalSliderCategories?.map((category) => {
            const isActive = category.id === activeCategory;

            return (
              <button
                aria-controls="new-arrivals-product-panel"
                aria-selected={isActive}
                className={`relative shrink-0 snap-start pb-2 text-base transition-colors duration-300 after:absolute after:bottom-0 after:left-0 after:h-px 
                  after:w-full after:origin-left after:bg-neutral-950 after:transition-transform after:duration-300 focus-visible:outline-none 
                  focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-4 sm:text-lg ${
                  isActive
                    ? "font-semibold text-neutral-950 after:scale-x-100"
                    : "font-normal text-neutral-600 after:scale-x-0 hover:text-neutral-950 hover:after:scale-x-100"
                }`}
                id={`new-arrivals-tab-${category.id}`}
                key={category.id}
                onClick={() => handleCategoryChange(category.id)}
                role="tab"
                type="button"
              >
                {category.label}
              </button>
            );
          })}
        </div>

        <div
          aria-labelledby={`new-arrivals-tab-${activeCategory}`}
          className="relative mt-4 sm:mt-6 lg:mt-8"
          id="new-arrivals-product-panel"
          role="tabpanel"
        >
          <div className="grid items-stretch gap-4 md:grid-cols-[minmax(10rem,0.9fr)_minmax(0,2.1fr)] lg:grid-cols-[minmax(17rem,0.9fr)_minmax(0,3.1fr)] lg:gap-5 xl:gap-6">
            <div className="relative hidden overflow-hidden isolate bg-neutral-950 md:block">
              <img
                alt={newArrivalSliderPromo.imageAlt}
                className="absolute inset-0 object-cover w-full h-full"
                decoding="async"
                draggable="false"
                loading="lazy"
                src={newArrivalSliderPromo.image}
              />
            </div>

            <div className="relative min-w-0">
              <Swiper
            a11y={{
              enabled: true,
              nextSlideMessage: "Show next three products",
              prevSlideMessage: "Show previous three products",
              slideLabelMessage: "{{index}} of {{slidesLength}}",
            }}
            breakpoints={{
              640: {
                slidesPerGroup: 2,
                slidesPerView: 2,
                spaceBetween: 14,
              },
              1024: {
                slidesPerGroup: 3,
                slidesPerView: 3,
                spaceBetween: 22,
              },
              1280: {
                slidesPerGroup: 3,
                slidesPerView: 3,
                spaceBetween: 24,
              },
            }}
            className="new-arrivals-product-swiper"
            grabCursor
            key={activeCategory}
            keyboard={{ enabled: true, onlyInViewport: true }}
            modules={[A11y, Keyboard, Pagination]}
            onBeforeDestroy={() => {
              swiperRef.current = null;
            }}
            onFromEdge={updateNavigationState}
            onReachBeginning={updateNavigationState}
            onReachEnd={updateNavigationState}
            onSlideChange={updateNavigationState}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
              updateNavigationState(swiper);
            }}
            pagination={{
              bulletActiveClass:
                "new-arrivals-slider-pagination-bullet-active",
              bulletClass: "new-arrivals-slider-pagination-bullet",
              clickable: true,
              el: ".new-arrivals-slider-pagination",
            }}
            slidesPerGroup={2}
            slidesPerView={2}
            spaceBetween={12}
            speed={750}
            watchOverflow
              >
                {visibleProducts?.map((product) => (
                  <SwiperSlide className="h-auto" key={product.id}>
                    <NewArrivalSliderCard
                      onAddToCart={onAddToCart}
                      onAddToWishlist={onAddToWishlist}
                      onQuickView={onQuickView}
                      product={product}
                    />
                  </SwiperSlide>
                ))}
              </Swiper>

              <div
                aria-label="Choose product slide"
                className="flex items-center justify-center gap-3 mt-10 new-arrivals-slider-pagination min-h-3 lg:hidden"
              />

              <button
            aria-label={`Show previous ${activeCategoryLabel} products`}
            className="absolute left-3 top-[42%] z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full 
            border border-neutral-200 bg-white text-neutral-950 shadow-[0_10px_30px_rgba(0,0,0,0.15)] 
            transition-[background-color,color,box-shadow,opacity,transform] duration-300 hover:bg-gray-50 
            hover:shadow-[0_14px_36px_rgba(0,0,0,0.2)] focus-visible:outline-none focus-visible:ring-2
             focus-visible:ring-neutral-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-35 lg:left-4 lg:flex"
            disabled={navigationState.isBeginning}
            onClick={() => swiperRef.current?.slidePrev()}
            type="button"
          >
            <svg
              aria-hidden="true"
              className="w-6 h-6"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                d="m15 18-6-6 6-6"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
              />
            </svg>
              </button>

              <button
            aria-label={`Show next ${activeCategoryLabel} products`}
            className="absolute right-3 top-[42%] z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full 
            border border-neutral-200 bg-white text-neutral-950 shadow-[0_10px_30px_rgba(0,0,0,0.15)]
             transition-[background-color,color,box-shadow,opacity,transform] duration-300 hover:bg-gray-50 hover:shadow-[0_14px_36px_rgba(0,0,0,0.2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-35 lg:right-4 lg:flex"
            disabled={navigationState.isEnd}
            onClick={() => swiperRef.current?.slideNext()}
            type="button"
          >
            <svg
              aria-hidden="true"
              className="w-6 h-6"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                d="m9 6 6 6-6 6"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
              />
            </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default NewArrivals;
