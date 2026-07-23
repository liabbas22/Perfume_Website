import React from "react";

const Features = () => {
  return (
    <section
      aria-labelledby="trust-features-heading"
      className="border-b-2 border-solid border-gray-200 bg-[#fafafa] px-4 py-8 pb-10 md:px-10 md:py-10 lg:py-12"
    >
      <div className="mx-auto max-w-7xl">
        <div
          className="
            flex w-full gap-4 overflow-x-auto pb-2
            snap-x snap-mandatory scroll-smooth
            [scrollbar-width:none] [&::-webkit-scrollbar]:hidden

            sm:gap-5 sm:px-6
            md:gap-6 

            lg:grid lg:grid-cols-3 lg:gap-8
            lg:overflow-visible lg:px-8 lg:pb-0
          "
        >
          <article
            className="
              w-[88%] shrink-0 snap-start
              sm:w-[calc(50%-10px)]
              md:w-[calc(50%-12px)]
              lg:w-auto lg:shrink lg:snap-none
            "
          >
            <div
              className="
                group flex h-full items-start gap-4
                rounded-2xl border border-gray-200/80 bg-white
                p-5 shadow-[0_8px_30px_rgba(0,0,0,0.04)]
                transition-all duration-300 ease-out
                hover:-translate-y-1 hover:border-gray-300
                hover:shadow-[0_14px_40px_rgba(0,0,0,0.08)]
                sm:p-6
              "
            >
              <div
                aria-hidden="true"
                className="flex items-center justify-center w-12 h-12 text-gray-900 transition-colors duration-300 border border-gray-200 shrink-0 rounded-xl bg-gray-50 group-hover:bg-gray-900 group-hover:text-white"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-7 w-7"
                >
                  <path d="M12 3 4.5 6v5.2c0 4.8 3.1 8.2 7.5 9.8 4.4-1.6 7.5-5 7.5-9.8V6L12 3Z" />
                  <path d="M8.5 12a3.5 3.5 0 0 1 6-2.4" />
                  <path d="m14.5 7.8.1 2.2-2.2.1" />
                  <path d="M15.5 12a3.5 3.5 0 0 1-6 2.4" />
                  <path d="m9.5 16.2-.1-2.2 2.2-.1" />
                </svg>
              </div>

              <div className="min-w-0 pt-0.5">
                <h3 className="text-base font-semibold leading-snug tracking-tight text-gray-900">
                  Long-Lasting &amp; Easy Exchange
                </h3>

                <p className="mt-2 text-sm font-light leading-6 text-gray-500">
                  All-day freshness with a simple 15-day exchange policy.
                </p>
              </div>
            </div>
          </article>

          {/* Feature 2 */}
          <article
            className="
              w-[88%] shrink-0 snap-start
              sm:w-[calc(50%-10px)]
              md:w-[calc(50%-12px)]
              lg:w-auto lg:shrink lg:snap-none
            "
          >
            <div
              className="
                group flex h-full items-start gap-4
                rounded-2xl border border-gray-200/80 bg-white
                p-5 shadow-[0_8px_30px_rgba(0,0,0,0.04)]
                transition-all duration-300 ease-out
                hover:-translate-y-1 hover:border-gray-300
                hover:shadow-[0_14px_40px_rgba(0,0,0,0.08)]
                sm:p-6
              "
            >
              <div
                aria-hidden="true"
                className="flex items-center justify-center w-12 h-12 text-gray-900 transition-colors duration-300 border border-gray-200 shrink-0 rounded-xl bg-gray-50 group-hover:bg-gray-900 group-hover:text-white"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-7 w-7"
                >
                  <path d="M3 6h11v10H3z" />
                  <path d="M14 9h3.5l3.5 3.5V16h-7z" />
                  <circle cx="6.5" cy="18" r="2" />
                  <circle cx="18.5" cy="18" r="2" />
                  <path d="M1.5 9H6" />
                  <path d="M1.5 12H5" />
                  <path d="M1.5 15H4" />
                </svg>
              </div>

              <div className="min-w-0 pt-0.5">
                <h3 className="text-base font-semibold leading-snug tracking-tight text-gray-900">
                  Fast Delivery
                </h3>

                <p className="mt-2 text-sm font-light leading-6 text-gray-500">
                  4–5 working days delivery across Pakistan.
                </p>
              </div>
            </div>
          </article>

          {/* Feature 3 */}
          <article
            className="
              w-[88%] shrink-0 snap-start
              sm:w-[calc(50%-10px)]
              md:w-[calc(50%-12px)]
              lg:w-auto lg:shrink lg:snap-none
            "
          >
            <div
              className="
                group flex h-full items-start gap-4
                rounded-2xl border border-gray-200/80 bg-white
                p-5 shadow-[0_8px_30px_rgba(0,0,0,0.04)]
                transition-all duration-300 ease-out
                hover:-translate-y-1 hover:border-gray-300
                hover:shadow-[0_14px_40px_rgba(0,0,0,0.08)]
                sm:p-6
              "
            >
              <div
                aria-hidden="true"
                className="flex items-center justify-center w-12 h-12 text-gray-900 transition-colors duration-300 border border-gray-200 shrink-0 rounded-xl bg-gray-50 group-hover:bg-gray-900 group-hover:text-white"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-7 w-7"
                >
                  <path d="M4 13v-2a8 8 0 0 1 16 0v2" />
                  <path d="M4 12h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a1 1 0 0 1-1-1v-6Z" />
                  <path d="M20 12h-2a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h1a1 1 0 0 0 1-1v-6Z" />
                  <path d="M16 19c-.8 1.3-2.1 2-4 2h-1" />
                  <path d="M9.5 21h2" />
                </svg>
              </div>

              <div className="min-w-0 pt-0.5">
                <h3 className="text-base font-semibold leading-snug tracking-tight text-gray-900">
                  24/7 Customer Support
                </h3>

                <p className="mt-2 text-sm font-light leading-6 text-gray-500">
                  We’re available 24/7 to assist you anytime.
                </p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};

export default Features;
