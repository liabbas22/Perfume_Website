import { useRef, useState } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { A11y, Keyboard } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";

import NewArrivalSliderCard from "../NewArrivalSliderCard";

const ProductRail = ({
  eyebrow,
  id,
  onAddToCart,
  onAddToWishlist,
  onQuickView,
  products,
  title,
  wishlistedProducts,
}) => {
  const swiperRef = useRef(null);
  const [navigationState, setNavigationState] = useState({
    isBeginning: true,
    isEnd: false,
  });
  const visibleProducts = products || [];

  const updateNavigationState = (swiper) => {
    setNavigationState({
      isBeginning: swiper.isBeginning,
      isEnd: swiper.isEnd,
    });
  };

  if (!visibleProducts.length) return null;

  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="border-t border-neutral-200 bg-white px-3 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20"
      id={id}
    >
      <div className="mx-auto max-w-[90rem]">
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-amber-800">
              {eyebrow}
            </p>
            <h2
              className="mt-2 text-2xl font-semibold tracking-[-0.035em] text-neutral-950 sm:text-3xl"
              id={`${id}-heading`}
            >
              {title}
            </h2>
          </div>

          <div className="hidden gap-2 sm:flex">
            <button
              aria-label={`Show previous ${title.toLowerCase()}`}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-neutral-300 bg-white text-neutral-950 transition-[background-color,color,opacity] hover:bg-neutral-950 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
              disabled={navigationState.isBeginning}
              onClick={() => swiperRef.current?.slidePrev()}
              type="button"
            >
              <FiChevronLeft aria-hidden="true" className="h-5 w-5" />
            </button>
            <button
              aria-label={`Show next ${title.toLowerCase()}`}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-neutral-300 bg-white text-neutral-950 transition-[background-color,color,opacity] hover:bg-neutral-950 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
              disabled={navigationState.isEnd}
              onClick={() => swiperRef.current?.slideNext()}
              type="button"
            >
              <FiChevronRight aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>
        </div>

        <Swiper
          a11y={{ enabled: true }}
          breakpoints={{
            640: { slidesPerView: 2.25, spaceBetween: 16 },
            768: { slidesPerView: 3, spaceBetween: 18 },
            1280: { slidesPerView: 5, spaceBetween: 24 },
          }}
          className="mt-8"
          keyboard={{ enabled: true, onlyInViewport: true }}
          modules={[A11y, Keyboard]}
          onFromEdge={updateNavigationState}
          onReachBeginning={updateNavigationState}
          onReachEnd={updateNavigationState}
          onSlideChange={updateNavigationState}
          onSwiper={(swiper) => {
            swiperRef.current = swiper;
            updateNavigationState(swiper);
          }}
          slidesPerView={2}
          spaceBetween={10}
          speed={650}
          watchOverflow
        >
          {visibleProducts.map((product) => (
            <SwiperSlide className="h-auto" key={product?.id}>
              <NewArrivalSliderCard
                isWishlisted={wishlistedProducts?.has(product.slug)}
                onAddToCart={onAddToCart}
                onAddToWishlist={onAddToWishlist}
                onQuickView={onQuickView}
                product={product}
              />
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
};

export default ProductRail;
