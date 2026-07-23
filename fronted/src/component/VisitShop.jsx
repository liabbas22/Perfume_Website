import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { FiArrowUpRight, FiClock, FiMapPin } from "react-icons/fi";
import assets from "../assets/assets";
const STORE_MAP_URL =
  "https://www.google.com/maps/search/?api=1&query=Al+Firdous+Fragrances";

const revealContainer = {
  hidden: {},
  visible: {
    transition: {
      delayChildren: 0.12,
      staggerChildren: 0.11,
    },
  },
};

const revealItem = {
  hidden: { opacity: 0, y: 22 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  },
};

const visitDetails = [
  {
    icon: FiMapPin,
    label: "Boutique experience",
    value: "Personalized fragrance guidance",
  },
  {
    icon: FiClock,
    label: "Before your visit",
    value: "Contact us to confirm store timings",
  },
];

const VisitShop = () => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      aria-labelledby="visit-shop-heading"
      className="px-4 py-12 bg-white sm:px-6 sm:py-16 lg:px-8 lg:py-20"
      id="visit-shop"
    >
      <div
        className="mx-auto max-w-[90rem] overflow-hidden
       rounded-[1.75rem] border border-neutral-200 bg-[#f3efe6] shadow-[0_24px_70px_rgba(30,25,18,0.11)] 
       lg:grid lg:min-h-[44rem] lg:grid-cols-[1.06fr_0.94fr] lg:rounded-[2.25rem]"
      >
        <motion.div
          className="group relative isolate min-h-[26rem] cursor-pointer overflow-hidden
           bg-[#d4c1a7] sm:min-h-[32rem] lg:min-h-full"
          initial={
            shouldReduceMotion
              ? false
              : { clipPath: "inset(0 100% 0 0)", opacity: 0.75 }
          }
          transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
          viewport={{ amount: 0.18, once: true }}
          whileInView={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
        >
          <img
            alt="Elegant black and gold perfume boutique with illuminated fragrance displays"
            className="absolute inset-0 h-full w-full scale-100 object-cover object-center transition-transform duration-[1600ms]
            ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform [backface-visibility:hidden] group-hover:scale-[1.025]"
            decoding="async"
            loading="lazy"
            src={assets?.visitShopImage}
          />

          <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-white/5" />

          <div className="absolute flex items-end justify-between gap-4 bottom-5 left-5 right-5 sm:bottom-7 sm:left-7 sm:right-7">
            <div className="px-4 py-3 text-white border rounded-2xl border-white/20 bg-black/35 backdrop-blur-md sm:px-5 sm:py-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/65 sm:text-xs">
                In-store experience
              </p>
              <p className="mt-1 text-sm font-semibold sm:text-base">
                Private scent consultations
              </p>
            </div>

            <span
              aria-hidden="true"
              className="items-center justify-center hidden w-12 h-12 text-lg text-white border rounded-full border-white/25 bg-white/10 font-luxury backdrop-blur-md sm:flex"
            >
              AF
            </span>
          </div>
        </motion.div>

        <motion.div
          className="flex items-center px-6 py-8 sm:px-10 sm:py-12 lg:px-12 lg:py-16 xl:px-16"
          initial={shouldReduceMotion ? false : "hidden"}
          variants={revealContainer}
          viewport={{ amount: 0.25, once: true }}
          whileInView="visible"
        >
          <div className="w-full max-w-2xl">
            <motion.div
              className="flex items-center gap-4"
              variants={revealItem}
            >
              <span aria-hidden="true" className="w-12 h-px bg-neutral-900" />
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-neutral-600 sm:text-xs">
                Visit our boutique
              </p>
            </motion.div>

            <motion.h2
              className="mt-4 sm:mt-5 text-3xl font-semibold leading-[0.98] tracking-[-0.045em] text-neutral-950 sm:text-4xl "
              id="visit-shop-heading"
              variants={revealItem}
            >
              Discover fragrance,
              <span className="mt-1 block font-luxury text-[1.08em] font-medium italic text-amber-800">
                in person.
              </span>
            </motion.h2>

            <motion.p
              className="max-w-xl mt-4 text-base leading-8 md:mt-7 text-neutral-600 sm:text-lg"
              variants={revealItem}
            >
              Step into a considered world of fine perfumery. Explore our
              signature scents, premium attars and distinctive blends with
              guidance tailored to your personal style.
            </motion.p>

            <motion.p
              className="max-w-xl mt-2 text-base leading-8 text-neutral-600"
              variants={revealItem}
            >
              Experience every note on skin, compare compositions at your own
              pace and leave with a fragrance that feels unmistakably yours.
            </motion.p>

            <motion.dl
              className="grid gap-3 mt-8 sm:grid-cols-2"
              variants={revealItem}
            >
              {visitDetails?.map(({ icon: Icon, label, value }) => (
                <div
                  className="p-4 border rounded-2xl border-neutral-300/80 bg-white/55 backdrop-blur-sm"
                  key={label}
                >
                  <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-neutral-500">
                    <Icon
                      aria-hidden="true"
                      className="w-4 h-4 text-amber-800"
                    />
                    {label}
                  </dt>
                  <dd className="mt-2 text-sm font-medium leading-6 text-neutral-900">
                    {value}
                  </dd>
                </div>
              ))}
            </motion.dl>

            <motion.div
              className="flex flex-col gap-3 mt-6 sm:mt-8 sm:flex-row sm:items-center"
              variants={revealItem}
            >
              <motion.a
                aria-label="Find Al Firdous Fragrances on Google Maps"
                className="group inline-flex min-h-14 items-center justify-between gap-6 rounded-full border border-neutral-950 bg-neutral-950 px-5 py-2 text-sm font-bold uppercase tracking-[0.08em] text-white shadow-[0_12px_30px_rgba(0,0,0,0.15)] transition-[background-color,color,box-shadow] duration-400 hover:bg-white hover:text-neutral-950 hover:shadow-[0_16px_38px_rgba(0,0,0,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-4 focus-visible:ring-offset-[#f3efe6] sm:min-w-[14.5rem]"
                href={STORE_MAP_URL}
                rel="noreferrer"
                target="_blank"
                whileHover={shouldReduceMotion ? undefined : { scale: 1.015 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
              >
                <span>Get directions</span>
                <span className="flex items-center justify-center w-10 h-10 transition-transform duration-500 bg-white rounded-full shrink-0 text-neutral-950 group-hover:rotate-45">
                  <FiArrowUpRight aria-hidden="true" className="w-5 h-5" />
                </span>
              </motion.a>

              <a
                className="inline-flex items-center justify-center px-5 text-sm font-semibold underline transition-colors rounded-full min-h-12 text-neutral-700 decoration-neutral-400 underline-offset-4 hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
                href="#new-arrivals"
              >
                Explore fragrances
              </a>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default VisitShop;
