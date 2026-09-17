import { useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiChevronDown, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { A11y, Keyboard } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";

import NewArrivalSliderCard from "../NewArrivalSliderCard";

const FilterSection = ({ children, title }) => {
  const contentId = useId();
  const [isOpen, setIsOpen] = useState(true);

  return (
    <section className="border-b border-neutral-200 py-5">
      <button
        aria-controls={contentId}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between text-left text-sm font-bold uppercase tracking-[0.04em] text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
        onClick={() => setIsOpen((currentValue) => !currentValue)}
        type="button"
      >
        {title}
        <motion.span
          animate={{ rotate: isOpen ? 180 : 0 }}
          aria-hidden="true"
          transition={{
            duration: 0.3,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <FiChevronDown className="h-4 w-4" />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            id={contentId}
            initial={{ height: 0, opacity: 0 }}
            transition={{
              duration: 0.36,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <div className="pt-4">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

const AvailabilityOption = ({ checked, count, disabled, label, onChange }) => (
  <label
    className={`flex min-h-9 items-center gap-3 text-sm ${
      disabled
        ? "cursor-not-allowed text-neutral-400"
        : "cursor-pointer text-neutral-700"
    }`}
  >
    <input
      checked={checked}
      className="w-4 h-4 accent-neutral-950"
      disabled={disabled}
      onChange={onChange}
      type="radio"
    />
    <span>
      {label} <span className="text-neutral-400">({count})</span>
    </span>
  </label>
);

const PriceRange = ({ maximumPrice, onApply, onPriceChange, priceDraft }) => {
  const [minimum, maximum] = priceDraft;
  const minimumPercent = (minimum / maximumPrice) * 100;
  const maximumPercent = (maximum / maximumPrice) * 100;

  const updateMinimum = (value) =>
    onPriceChange([Math.min(Number(value), maximum - 500), maximum]);
  const updateMaximum = (value) =>
    onPriceChange([minimum, Math.max(Number(value), minimum + 500)]);

  return (
    <div>
      <div className="relative h-8">
        <span className="absolute left-0 right-0 h-1 rounded-full top-3 bg-neutral-200" />
        <span
          className="absolute h-1 rounded-full top-3 bg-neutral-950"
          style={{
            left: `${minimumPercent}%`,
            right: `${100 - maximumPercent}%`,
          }}
        />
        <input
          aria-label="Minimum product price"
          className="pointer-events-none absolute inset-x-0 top-0 h-7 w-full appearance-none bg-transparent accent-neutral-950 [&::-moz-range-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:pointer-events-auto"
          max={maximumPrice}
          min="0"
          onChange={(event) => updateMinimum(event.target.value)}
          step="500"
          type="range"
          value={minimum}
        />
        <input
          aria-label="Maximum product price"
          className="pointer-events-none absolute inset-x-0 top-0 h-7 w-full appearance-none bg-transparent accent-neutral-950 [&::-moz-range-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:pointer-events-auto"
          max={maximumPrice}
          min="0"
          onChange={(event) => updateMaximum(event.target.value)}
          step="500"
          type="range"
          value={maximum}
        />
      </div>

      <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <label className="px-3 py-2 text-xs border rounded-full border-neutral-300 text-neutral-500">
          Rs
          <input
            aria-label="Minimum price"
            className="ml-2 w-[4.5rem] bg-transparent text-sm text-neutral-950 outline-none"
            max={maximum - 500}
            min="0"
            onChange={(event) => updateMinimum(event.target.value)}
            type="number"
            value={minimum}
          />
        </label>
        <span className="text-xs text-neutral-500">to</span>
        <label className="px-3 py-2 text-xs border rounded-full border-neutral-300 text-neutral-500">
          Rs
          <input
            aria-label="Maximum price"
            className="ml-2 w-[4.5rem] bg-transparent text-sm text-neutral-950 outline-none"
            max={maximumPrice}
            min={minimum + 500}
            onChange={(event) => updateMaximum(event.target.value)}
            type="number"
            value={maximum}
          />
        </label>
      </div>

      <button
        className="inline-flex items-center justify-center w-full px-5 mt-4 text-sm font-semibold text-white transition-colors border rounded-full min-h-12 border-neutral-950 bg-neutral-950 hover:bg-white hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
        onClick={onApply}
        type="button"
      >
        Apply price
      </button>
    </div>
  );
};

const BestSellerPreview = ({
  onAddToCart,
  onAddToWishlist,
  onQuickView,
  products,
  wishlistedProducts,
}) => {
  const swiperRef = useRef(null);

  if (!products?.length) return null;

  return (
    <div className="relative">
      <Swiper
        a11y={{ enabled: true }}
        className="catalog-best-seller-swiper"
        grabCursor
        keyboard={{ enabled: true, onlyInViewport: true }}
        loop={products.length > 1}
        modules={[A11y, Keyboard]}
        onSwiper={(swiper) => {
          swiperRef.current = swiper;
        }}
        slidesPerView={1}
        speed={650}
      >
        {products.map((product) => (
          <SwiperSlide className="h-auto" key={product.slug}>
            <NewArrivalSliderCard
              isWishlisted={wishlistedProducts.has(product.slug)}
              onAddToCart={onAddToCart}
              onAddToWishlist={onAddToWishlist}
              onQuickView={onQuickView}
              product={product}
            />
          </SwiperSlide>
        ))}
      </Swiper>

      <button
        aria-label="Show previous best selling product"
        className="absolute left-1 top-[34%] z-30 flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 
        bg-white text-neutral-950 shadow-md transition-colors hover:bg-neutral-950 hover:text-white focus-visible:outline-none 
        focus-visible:ring-2 focus-visible:ring-neutral-950 disabled:cursor-not-allowed disabled:opacity-40"
        disabled={products.length < 2}
        onClick={() => swiperRef.current?.slidePrev()}
        type="button"
      >
        <FiChevronLeft aria-hidden="true" />
      </button>
      <button
        aria-label="Show next best selling product"
        className="absolute right-1 top-[34%] z-30 flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-950 shadow-md transition-colors hover:bg-neutral-950 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 disabled:cursor-not-allowed disabled:opacity-40"
        disabled={products.length < 2}
        onClick={() => swiperRef.current?.slideNext()}
        type="button"
      >
        <FiChevronRight aria-hidden="true" />
      </button>
    </div>
  );
};

const CatalogFilters = ({
  availability,
  categories,
  category,
  maximumPrice,
  onAddToCart,
  onAddToWishlist,
  onApplyPrice,
  onAvailabilityChange,
  onCategoryChange,
  onPriceDraftChange,
  onQuickView,
  priceDraft,
  products,
  wishlistedProducts,
}) => {
  const inStockCount = products?.filter((product) => product.inStock).length;
  const outOfStockCount = products.length - inStockCount;
  const bestSellers = [...products]
    .sort(
      (a, b) =>
        (b.reviewCount || b.recentSales || 0) -
        (a.reviewCount || a.recentSales || 0),
    )
    .slice(0, 5);

  return (
    <div>
      <FilterSection title="Categories">
        <div className="space-y-1">
          <button
            aria-pressed={category === "all"}
            className={`flex min-h-9 w-full items-center justify-between text-left text-sm transition-colors ${
              category === "all"
                ? "font-semibold text-neutral-950"
                : "text-neutral-600 hover:text-neutral-950"
            }`}
            onClick={() => onCategoryChange("all")}
            type="button"
          >
            All products
            <span className="text-xs text-neutral-400">{products?.length}</span>
          </button>
          {categories?.map((item) => (
            <button
              aria-pressed={category === item?.label}
              className={`flex min-h-9 w-full items-center justify-between text-left text-sm transition-colors ${
                category === item.label
                  ? "font-semibold text-neutral-950"
                  : "text-neutral-600 hover:text-neutral-950"
              }`}
              key={item?.label}
              onClick={() => onCategoryChange(item.label)}
              type="button"
            >
              {item?.label}
              <span className="text-xs text-neutral-400">{item?.count}</span>
            </button>
          ))}
        </div>
      </FilterSection>

      <FilterSection title="Availability">
        <fieldset>
          <legend className="sr-only">Filter by availability</legend>
          <AvailabilityOption
            checked={availability === "all"}
            count={products.length}
            label="All products"
            onChange={() => onAvailabilityChange("all")}
          />
          <AvailabilityOption
            checked={availability === "in-stock"}
            count={inStockCount}
            label="In stock"
            onChange={() => onAvailabilityChange("in-stock")}
          />
          <AvailabilityOption
            checked={availability === "out-of-stock"}
            count={outOfStockCount}
            disabled={!outOfStockCount}
            label="Out of stock"
            onChange={() => onAvailabilityChange("out-of-stock")}
          />
        </fieldset>
      </FilterSection>

      <FilterSection title="Price">
        <PriceRange
          maximumPrice={maximumPrice}
          onApply={onApplyPrice}
          onPriceChange={onPriceDraftChange}
          priceDraft={priceDraft}
        />
      </FilterSection>

      <FilterSection title="Best selling products">
        <BestSellerPreview
          onAddToCart={onAddToCart}
          onAddToWishlist={onAddToWishlist}
          onQuickView={onQuickView}
          products={bestSellers}
          wishlistedProducts={wishlistedProducts}
        />
      </FilterSection>
    </div>
  );
};

export default CatalogFilters;
