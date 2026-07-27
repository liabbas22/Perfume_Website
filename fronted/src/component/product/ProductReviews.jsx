import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FaStar } from "react-icons/fa";
import { FiCheckCircle, FiFilter, FiSliders } from "react-icons/fi";

const REVIEW_BATCH_SIZE = 6;

const formatReviewDate = (date) =>
  new Intl.DateTimeFormat("en-PK", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));

const StarRating = ({ rating, size = "h-4 w-4" }) => (
  <span
    aria-label={`${rating} out of 5 stars`}
    className="inline-flex items-center gap-1 text-neutral-950"
    role="img"
  >
    {Array.from({ length: 5 }, (_, index) => (
      <FaStar
        aria-hidden="true"
        className={`${size} ${
          index < rating ? "text-neutral-950" : "text-neutral-200"
        }`}
        key={index}
      />
    ))}
  </span>
);

const ProductReviews = ({ product, reviews }) => {
  const [filterFiveStars, setFilterFiveStars] = useState(false);
  const [isReviewFormOpen, setIsReviewFormOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewMessage, setReviewMessage] = useState("");
  const [sortOrder, setSortOrder] = useState("recent");
  const [visibleCount, setVisibleCount] = useState(REVIEW_BATCH_SIZE);

  const processedReviews = useMemo(() => {
    const filtered = filterFiveStars
      ? reviews.filter((review) => review.rating === 5)
      : [...reviews];

    return filtered.sort((first, second) => {
      const firstTime = new Date(first.date).getTime();
      const secondTime = new Date(second.date).getTime();
      return sortOrder === "recent"
        ? secondTime - firstTime
        : firstTime - secondTime;
    });
  }, [filterFiveStars, reviews, sortOrder]);

  const visibleReviews = processedReviews.slice(0, visibleCount);
  const hasMoreReviews = visibleCount < processedReviews.length;

  const handleReviewSubmit = (event) => {
    event.preventDefault();

    if (!reviewRating) {
      setReviewMessage("Please select a star rating.");
      return;
    }

    setReviewMessage(
      "Thank you. Your review has been received for verification.",
    );
    setReviewRating(0);
    event.currentTarget.reset();
  };

  return (
    <section
      aria-labelledby="reviews-heading"
      className="border-t border-neutral-200 bg-[#fafafa] px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24"
      id="product-reviews"
    >
      <div className="mx-auto max-w-[90rem]">
        <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-amber-800">
              Verified experiences
            </p>
            <h2
              className="mt-3 text-3xl font-semibold tracking-[-0.035em] text-neutral-950 sm:text-4xl"
              id="reviews-heading"
            >
              What customers are saying
            </h2>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="text-3xl font-bold text-neutral-950">
                {product.rating}
              </span>
              <StarRating rating={5} />
              <span className="text-sm text-neutral-600">
                {product.reviewCount} reviews
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800">
                <FiCheckCircle aria-hidden="true" className="h-4 w-4" />
                Verified
              </span>
            </div>

            <div className="mt-6 h-24 w-24 overflow-hidden rounded-xl border border-neutral-200 bg-white">
              <img
                alt={`${product.name} customer review thumbnail`}
                className="h-full w-full object-cover"
                loading="lazy"
                src={product.gallery[1].src}
              />
            </div>
          </div>

          <button
            aria-expanded={isReviewFormOpen}
            className="inline-flex min-h-[52px] w-full items-center justify-center rounded-full border border-neutral-950 bg-neutral-950 px-8 text-sm font-bold text-white transition-[background-color,color] duration-300 hover:bg-white hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 lg:min-w-[18rem]"
            onClick={() => setIsReviewFormOpen((current) => !current)}
            type="button"
          >
            {isReviewFormOpen ? "Close review form" : "Write a review"}
          </button>
        </div>

        <AnimatePresence initial={false}>
          {isReviewFormOpen && (
            <motion.div
              animate={{ height: "auto", opacity: 1 }}
              className="overflow-hidden"
              exit={{ height: 0, opacity: 0 }}
              initial={{ height: 0, opacity: 0 }}
            >
              <form
                className="mt-10 grid gap-4 rounded-3xl border border-neutral-200 bg-white p-5 sm:grid-cols-2 sm:p-8"
                onSubmit={handleReviewSubmit}
              >
                <div>
                  <label
                    className="text-xs font-bold uppercase tracking-[0.12em] text-neutral-600"
                    htmlFor="review-name"
                  >
                    Your name
                  </label>
                  <input
                    className="mt-2 h-12 w-full rounded-xl border border-neutral-300 px-4 outline-none focus:border-neutral-950 focus:ring-4 focus:ring-neutral-950/10"
                    id="review-name"
                    required
                    type="text"
                  />
                </div>
                <div>
                  <label
                    className="text-xs font-bold uppercase tracking-[0.12em] text-neutral-600"
                    htmlFor="review-email"
                  >
                    Email address
                  </label>
                  <input
                    className="mt-2 h-12 w-full rounded-xl border border-neutral-300 px-4 outline-none focus:border-neutral-950 focus:ring-4 focus:ring-neutral-950/10"
                    id="review-email"
                    required
                    type="email"
                  />
                </div>
                <fieldset className="sm:col-span-2">
                  <legend className="text-xs font-bold uppercase tracking-[0.12em] text-neutral-600">
                    Your rating
                  </legend>
                  <div
                    aria-label="Choose a rating from 1 to 5 stars"
                    className="mt-2 inline-flex items-center gap-1 rounded-xl border border-neutral-300 bg-[#fafafa] p-2"
                    role="radiogroup"
                  >
                    {Array.from({ length: 5 }, (_, index) => {
                      const rating = index + 1;
                      const isSelected = rating <= reviewRating;

                      return (
                        <button
                          aria-checked={reviewRating === rating}
                          aria-label={`${rating} star${rating > 1 ? "s" : ""}`}
                          className="group flex h-10 w-10 items-center justify-center rounded-lg transition-[background-color,transform] hover:scale-105 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
                          key={rating}
                          onClick={() => {
                            setReviewRating(rating);
                            setReviewMessage("");
                          }}
                          role="radio"
                          type="button"
                        >
                          <FaStar
                            aria-hidden="true"
                            className={`h-6 w-6 transition-colors ${
                              isSelected
                                ? "text-neutral-950"
                                : "text-neutral-300 group-hover:text-neutral-500"
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-xs text-neutral-500">
                    {reviewRating
                      ? `${reviewRating} out of 5 stars selected`
                      : "No rating selected"}
                  </p>
                </fieldset>
                <div className="sm:col-span-2">
                  <label
                    className="text-xs font-bold uppercase tracking-[0.12em] text-neutral-600"
                    htmlFor="review-text"
                  >
                    Your review
                  </label>
                  <textarea
                    className="mt-2 min-h-32 w-full resize-y rounded-xl border border-neutral-300 p-4 outline-none focus:border-neutral-950 focus:ring-4 focus:ring-neutral-950/10"
                    id="review-text"
                    required
                  />
                </div>
                <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
                  <p
                    aria-live="polite"
                    className={`text-sm ${
                      reviewMessage.startsWith("Please")
                        ? "text-red-700"
                        : "text-emerald-700"
                    }`}
                    role="status"
                  >
                    {reviewMessage}
                  </p>
                  <button
                    className="min-h-12 rounded-full bg-neutral-950 px-7 text-sm font-bold text-white transition-colors hover:bg-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
                    type="submit"
                  >
                    Submit review
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-12 flex flex-col gap-3 border-b border-neutral-200 pb-5 sm:flex-row sm:items-center sm:justify-end">
          <button
            aria-pressed={filterFiveStars}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 ${
              filterFiveStars
                ? "border-neutral-950 bg-neutral-950 text-white"
                : "border-neutral-300 bg-white text-neutral-700 hover:border-neutral-950"
            }`}
            onClick={() => {
              setFilterFiveStars((current) => !current);
              setVisibleCount(REVIEW_BATCH_SIZE);
            }}
            type="button"
          >
            <FiFilter aria-hidden="true" className="h-4 w-4" />
            5-star reviews
          </button>

          <label className="sr-only" htmlFor="review-sort">
            Sort reviews
          </label>
          <div className="relative">
            <FiSliders
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500"
            />
            <select
              className="min-h-11 w-full appearance-none rounded-full border border-neutral-300 bg-white py-2 pl-10 pr-10 text-sm font-semibold text-neutral-700 outline-none focus:border-neutral-950 focus:ring-2 focus:ring-neutral-950 sm:w-auto"
              id="review-sort"
              onChange={(event) => {
                setSortOrder(event.target.value);
                setVisibleCount(REVIEW_BATCH_SIZE);
              }}
              value={sortOrder}
            >
              <option value="recent">Most recent</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleReviews.map((review) => (
            <article
              className="flex min-h-56 flex-col rounded-2xl border border-neutral-200 bg-white p-6 transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-1 hover:border-neutral-300 hover:shadow-[0_18px_45px_rgba(0,0,0,0.07)]"
              key={review.id}
            >
              <StarRating rating={review.rating} size="h-[18px] w-[18px]" />
              <div className="mt-5">
                <h3 className="font-bold text-neutral-950">{review.name}</h3>
                <time
                  className="mt-1 block text-xs text-neutral-500"
                  dateTime={review.date}
                >
                  {formatReviewDate(review.date)}
                </time>
              </div>
              {review.title && (
                <p className="mt-5 text-sm font-bold text-neutral-950">
                  {review.title}
                </p>
              )}
              <p
                className={`text-sm leading-7 text-neutral-600 ${
                  review.title ? "mt-2" : "mt-5"
                }`}
              >
                {review.text}
              </p>
              <span className="mt-auto pt-5 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">
                Verified purchase
              </span>
            </article>
          ))}
        </div>

        {hasMoreReviews && (
          <div className="mt-10 flex justify-center">
            <button
              className="min-h-12 rounded-full border border-neutral-950 bg-white px-8 text-sm font-bold text-neutral-950 transition-colors hover:bg-neutral-950 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
              onClick={() =>
                setVisibleCount((current) =>
                  Math.min(current + REVIEW_BATCH_SIZE, processedReviews.length),
                )
              }
              type="button"
            >
              Show more reviews
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default ProductReviews;
