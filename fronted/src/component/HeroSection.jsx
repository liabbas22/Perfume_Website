import { useRef, useState } from "react";
import { A11y, Autoplay, Keyboard } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import {heroSlides} from "../data/tempData";

const carouselSlides = [
  ...heroSlides,
  {
    ...heroSlides[0],
    id: `${heroSlides[0].id}-forward-clone`,
    isClone: true,
  },
];

function resumeAutoplay(swiper) {
  if (!swiper.autoplay) return;

  if (!swiper.autoplay.running) {
    swiper.autoplay.start();
  } else if (swiper.autoplay.paused) {
    swiper.autoplay.resume();
  }
}

function HeroSlide({ slide, index }) {
  const shouldContainImage = slide.objectFit === "contain";
  const imageFitClass =
    slide.objectFit === "fill"
      ? "object-fill"
      : shouldContainImage
        ? "relative z-10 object-contain"
        : "object-cover";

  return (
    <div className="relative h-[calc(100svh-76px)] min-h-[520px] w-full overflow-hidden xl:h-[calc(100svh-90px)] xl:min-h-[620px] xl:max-h-[980px]">
      {shouldContainImage && (
        <>
          <div
            aria-hidden="true"
            className="absolute -inset-8 scale-110 bg-cover bg-center opacity-50 blur-2xl"
            style={{ backgroundImage: `url("${slide.image}")` }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-neutral-950/55"
          />
        </>
      )}

      <img
        alt={slide.isClone ? "" : slide.imageAlt}
        className={`h-full w-full select-none hero-slide-image ${imageFitClass}`}
        decoding="async"
        draggable="false"
        fetchPriority={index === 0 ? "high" : "auto"}
        loading={index === 0 ? "eager" : "lazy"}
        src={slide.image}
        style={{ objectPosition: slide.objectPosition }}
      />
    </div>
  );
}

export default function HeroSection() {
  const swiperRef = useRef(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const handleTransitionEnd = (swiper) => {
    const isForwardClone = swiper.activeIndex === carouselSlides.length - 1;

    if (isForwardClone) {
      swiper.slideTo(0, 0, false);
      setActiveSlide(0);
    }

    resumeAutoplay(swiper);
  };

  const handlePaginationClick = (targetIndex) => {
    const swiper = swiperRef.current;
    if (!swiper || swiper.animating || targetIndex === activeSlide) return;

    const targetSlide =
      targetIndex === 0 && swiper.activeIndex === heroSlides.length - 1
        ? carouselSlides.length - 1
        : targetIndex;

    swiper.slideTo(targetSlide);
  };

  return (
    <section
      aria-label="Featured fragrance collections"
      className="relative overflow-hidden bg-neutral-950"
    >
      <h1 className="sr-only">Luxury fragrance collections</h1>

      <Swiper
        a11y={{
          enabled: true,
          firstSlideMessage: "This is the first fragrance collection",
          lastSlideMessage: "This is the last fragrance collection",
          nextSlideMessage: "Show next fragrance collection",
          prevSlideMessage: "Show previous fragrance collection",
          slideLabelMessage: "{{index}} of {{slidesLength}}",
        }}
        autoplay={{
          delay: 5000,
          disableOnInteraction: false,
          pauseOnMouseEnter: false,
          stopOnLastSlide: false,
        }}
        className="luxury-hero-swiper"
        grabCursor
        keyboard={{ enabled: true, onlyInViewport: true }}
        modules={[A11y, Autoplay, Keyboard]}
        onSlideChange={(swiper) =>
          setActiveSlide(swiper.activeIndex % heroSlides.length)
        }
        onSlideChangeTransitionEnd={handleTransitionEnd}
        onSwiper={(swiper) => {
          swiperRef.current = swiper;
        }}
        onTouchEnd={resumeAutoplay}
        slidesPerView={1}
        speed={950}
      >
        {carouselSlides.map((slide, index) => (
          <SwiperSlide aria-hidden={slide.isClone || undefined} key={slide.id}>
            <HeroSlide index={index} slide={slide} />
          </SwiperSlide>
        ))}
      </Swiper>

      <div
        aria-label="Choose featured fragrance"
        className="luxury-hero-pagination"
        role="group"
      >
        {heroSlides.map((slide, index) => (
          <button
            aria-current={activeSlide === index ? "true" : undefined}
            aria-label={`Show fragrance slide ${index + 1}`}
            className={`luxury-hero-pagination-bullet ${
              activeSlide === index
                ? "luxury-hero-pagination-bullet-active"
                : ""
            }`}
            key={slide.id}
            onClick={() => handlePaginationClick(index)}
            type="button"
          />
        ))}
      </div>
    </section>
  );
}
