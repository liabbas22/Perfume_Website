import React, { useRef, useState } from "react";
import { CollectionData } from "../data/tempData";
import CollectionCard from "./CollectionCard";

import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import "swiper/css";
const carouselSlides = [...CollectionData, ...CollectionData];

const Collections = () => {
  const swiperRef = useRef(null);
  const [activeCollection, setActiveCollection] = useState(0);

  const goToCollection = (index) => {
    swiperRef.current?.slideToLoop(index);
  };

  return (
    <div className="w-full my-10 overflow-hidden text-center">
      <h1 className="mb-6 text-3xl font-extrabold tracking-wide text-gray-900">
        Collections
      </h1>
      <div className="relative w-full">
        <Swiper
          modules={[Autoplay]}
          spaceBetween={16}
          slidesPerView={1.4}
          speed={850}
          centeredSlides={true}      
          loop={true}                
          loopPreventsSliding={false}
          autoplay={{
            delay: 5000,        
            disableOnInteraction: false,
          }}
          onSwiper={(swiper) => {
            swiperRef.current = swiper;
          }}
          onRealIndexChange={(swiper) => {
            setActiveCollection(swiper.realIndex % CollectionData.length);
          }}
          breakpoints={{
            640: {
              slidesPerView: 2.5,
              centeredSlides: true,
            },
            768: {
              slidesPerView: 3.5,
              centeredSlides: true,
            },
            1024: {
              slidesPerView: 5.5,
              centeredSlides: true,
            },
          }}
          className="mySwiper"
        >
          {carouselSlides.map((data, index) => (
            <SwiperSlide key={`${data?.id || index}-${index}`}>
              <CollectionCard
                title={data?.title || data?.name}
                image={data?.image || data?.img}
                link={data?.link}
              />
            </SwiperSlide>
          ))}
        </Swiper>

        <button
          aria-label="Show previous collection"
          className="absolute left-5 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white text-black shadow-[0_10px_30px_rgba(0,0,0,0.18)] transition-all duration-300 hover:scale-105 hover:border-gray-300 hover:bg-gray-50 hover:shadow-[0_14px_34px_rgba(0,0,0,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 lg:flex"
          onClick={() => swiperRef.current?.slidePrev()}
          type="button"
        >
          <svg
            aria-hidden="true"
            className="h-5 w-5"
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
          aria-label="Show next collection"
          className="absolute right-5 top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white text-black shadow-[0_10px_30px_rgba(0,0,0,0.18)] transition-all duration-300 hover:scale-105 hover:border-gray-300 hover:bg-gray-50 hover:shadow-[0_14px_34px_rgba(0,0,0,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 lg:flex"
          onClick={() => swiperRef.current?.slideNext()}
          type="button"
        >
          <svg
            aria-hidden="true"
            className="h-5 w-5"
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

        <div
          aria-label="Choose a collection"
          className="mt-7 flex min-h-6 items-center justify-center gap-2.5 overflow-visible py-1"
          role="group"
        >
          {CollectionData.map((data, index) => (
            <button
              aria-label={`Show ${data?.title || data?.name} collection`}
              aria-pressed={activeCollection === index}
              className={`block h-2.5 w-2.5 shrink-0 rounded-full border-0 p-0 transition-all duration-300 ${
                activeCollection === index
                  ? "scale-[1.2] bg-black shadow-[0_0_0_2px_rgba(0,0,0,0.08)]"
                  : "bg-gray-300 hover:bg-gray-500"
              }`}
              key={data?.id || index}
              onClick={() => goToCollection(index)}
              type="button"
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default Collections;
