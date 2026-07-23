import React, { useRef, useState } from "react";
import { FaStar } from "react-icons/fa";
import { FiCheckCircle, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { A11y, Keyboard, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";

import { customerReviewSummary, customerReviews } from "../data/tempData";

const StarRating = ({ rating, size = "md" }) => (
  <div
    aria-label={`${rating} out of 5 stars`}
    className={`flex items-center ${size === "lg" ? "gap-1" : "gap-0.5"}`}
    role="img"
  >
    {Array.from({ length: 5 }, (_, index) => (
      <FaStar
        aria-hidden="true"
        className={size === "lg" ? "h-5 w-5 sm:h-6 sm:w-6" : "h-4 w-4"}
        color={index < rating ? "#f97316" : "#525252"}
        key={index}
      />
    ))}
  </div>
);

const ReviewCard = ({ review }) => (
  <article className="group flex h-[31rem] flex-col overflow-hidden rounded-2xl border cursor-pointer border-white/10 bg-neutral-950 text-white shadow-[0_18px_50px_rgba(0,0,0,0.12)] transition-[transform,box-shadow] duration-500 ease-out hover:-translate-y-1 hover:shadow-[0_26px_65px_rgba(0,0,0,0.2)] sm:h-[33rem] lg:h-[34rem]">
    <div className="relative overflow-hidden h-52 shrink-0 bg-neutral-900 sm:h-56 lg:h-60 ">
      {review.image ? (
        <img
          alt={review.imageAlt}
          className="h-full w-full scale-100 object-cover transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]"
          decoding="async"
          draggable="false"
          loading="lazy"
          src={review.image}
        />
      ) : (
        <div className="flex h-full flex-col justify-between bg-[radial-gradient(circle_at_top_right,_rgba(14,116,144,0.45),_transparent_52%),linear-gradient(145deg,_#171717,_#262626)] p-6">
          <span
            aria-hidden="true"
            className="leading-none font-luxury text-7xl text-white/20"
          >
            &ldquo;
          </span>
          <p className="max-w-[13rem] text-xs font-semibold uppercase tracking-[0.2em] text-white/65">
            Real customer feedback
          </p>
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
      <span className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/45 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">
        <FiCheckCircle aria-hidden="true" className="h-3.5 w-3.5 text-emerald-400" />
        Verified purchase
      </span>
    </div>

    <div className="flex flex-col flex-1 p-5 sm:p-6">
      <StarRating rating={review.rating} />
      <blockquote className="customer-review-text mt-5 min-h-[7rem] text-base font-medium leading-7 text-white sm:text-lg">
        {review.review}
      </blockquote>

      <div className="pt-5 mt-auto border-t border-white/10">
        <p className="font-semibold text-white">{review.customerName}</p>
        <p className="mt-1 text-sm text-neutral-400">{review.productName}</p>
      </div>
    </div>
  </article>
);

const CustomersReviews = () => {
  const swiperRef = useRef(null);
  const [navigationState, setNavigationState] = useState({
    isBeginning: true,
    isEnd: false,
  });

  const updateNavigationState = (swiper) => {
    setNavigationState({
      isBeginning: swiper.isBeginning,
      isEnd: swiper.isEnd,
    });
  };

  return (
    <section
      aria-labelledby="customer-reviews-heading"
      className="overflow-hidden bg-[#f7f7f5] px-4 py-10 sm:px-6 sm:py-16 lg:px-8 lg:py-20"
      id="customer-reviews"
    >
      <div className="mx-auto max-w-[90rem]">
        <header className="max-w-3xl mx-auto text-center">
          <p className="text-[9px] font-bold uppercase tracking-[0.26em] text-neutral-500 ">
            Trusted by fragrance lovers
          </p>
          <h2
            className="mt-1 md:mt-2 text-3xl font-semibold tracking-[-0.03em] text-gray-900 lg:text-4xl"
            id="customer-reviews-heading"
          >
            Customers are saying
          </h2>

          <div className="flex flex-wrap items-center justify-center mt-3 md:mt-4 gap-x-4 gap-y-3 text-neutral-800">
            <StarRating rating={5} size="lg" />
            <p className="text-sm font-medium sm:text-base">
              <span className="font-bold text-neutral-950">
                {customerReviewSummary.average}
              </span>{" "}
              from {customerReviewSummary.totalReviews} reviews
            </p>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 sm:text-sm">
              <FiCheckCircle aria-hidden="true" className="w-4 h-4" />
              Verified reviews
            </span>
          </div>
        </header>

        <div className="relative mt-8 sm:mt-10 lg:mt-12">
          <Swiper
            a11y={{
              enabled: true,
              nextSlideMessage: "Show next customer reviews",
              prevSlideMessage: "Show previous customer reviews",
              slideLabelMessage: "Review {{index}} of {{slidesLength}}",
            }}
            breakpoints={{
              640: {
                slidesPerGroup: 1,
                slidesPerView: 3,
                spaceBetween: 20,
              },
              1024: {
                slidesPerGroup: 1,
                slidesPerView: 4,
                spaceBetween: 22,
              },
              1280: {
                slidesPerGroup: 1,
                slidesPerView: 5,
                spaceBetween: 24,
              },
            }}
            className="customer-reviews-swiper"
            grabCursor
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
              bulletActiveClass: "customer-reviews-pagination-bullet-active",
              bulletClass: "customer-reviews-pagination-bullet",
              clickable: true,
              el: ".customer-reviews-pagination",
            }}
            slidesPerGroup={1}
            slidesPerView={1.12}
            spaceBetween={14}
            speed={800}
            watchOverflow
          >
            {customerReviews?.map((review) => (
              <SwiperSlide className="h-auto" key={review.id}>
                <ReviewCard review={review} />
              </SwiperSlide>
            ))}
          </Swiper>

          <button
            aria-label="Show previous customer reviews"
            className="absolute left-0 top-1/2 z-20 hidden h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center 
            justify-center rounded-full border border-neutral-200 bg-white text-neutral-950 shadow-[0_12px_35px_rgba(0,0,0,0.16)]
             transition-[background-color,color,box-shadow] duration-300 hover:bg-neutral-950 hover:text-white
              hover:shadow-[0_16px_42px_rgba(0,0,0,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-35 sm:flex"
            disabled={navigationState.isBeginning}
            onClick={() => swiperRef.current?.slidePrev()}
            type="button"
          >
            <FiChevronLeft aria-hidden="true" className="w-6 h-6" />
          </button>

          <button
            aria-label="Show next customer reviews"
            className="absolute right-0 top-1/2 z-20 hidden h-12 w-12 translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-950 shadow-[0_12px_35px_rgba(0,0,0,0.16)] transition-[background-color,color,box-shadow] duration-300 hover:bg-neutral-950 hover:text-white hover:shadow-[0_16px_42px_rgba(0,0,0,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-35 sm:flex"
            disabled={navigationState.isEnd}
            onClick={() => swiperRef.current?.slideNext()}
            type="button"
          >
            <FiChevronRight aria-hidden="true" className="w-6 h-6" />
          </button>
        </div>

        <div
          aria-label="Choose customer review slide"
          className="flex items-center justify-center gap-3 customer-reviews-pagination mt-9 min-h-3"
        />
      </div>
    </section>
  );
};

export default CustomersReviews;
