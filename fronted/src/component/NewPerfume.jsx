import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { FiArrowUpRight } from "react-icons/fi";
import wavePerfumeHero from "../assets/hero/wave-new-perfume-hero.png";

const revealContainer = {
  hidden: {},
  visible: {
    transition: {
      delayChildren: 0.12,
      staggerChildren: 0.12,
    },
  },
};

const revealItem = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.75,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

const fragranceNotes = ["Aquatic", "Citrus", "Woody"];

const NewPerfume = () => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      aria-labelledby="new-perfume-heading"
      className="overflow-hidden border-y border-neutral-200 bg-[#f4f5f2]"
      id="new-perfume"
    >
      <div className="grid min-h-[42rem] lg:grid-cols-2 ">
        <motion.div
          className="flex items-center order-2 px-5 py-8 sm:px-10 sm:py-16 lg:order-1 lg:px-14 xl:px-20 2xl:px-24"
          initial={shouldReduceMotion ? false : "hidden"}
          variants={revealContainer}
          viewport={{ amount: 0.3, once: true }}
          whileInView="visible"
        >
          <div className="w-full max-w-2xl mx-auto lg:mx-0">
            <motion.div
              className="flex items-center gap-4 mb-7"
              variants={revealItem}
            >
              <motion.span
                aria-hidden="true"
                className="w-12 h-px origin-left bg-neutral-950 sm:w-16"
                initial={shouldReduceMotion ? false : { scaleX: 0 }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                viewport={{ once: true }}
                whileInView={{ scaleX: 1 }}
              />
              <p className="text-xs font-bold uppercase tracking-[0.26em] text-neutral-600 sm:text-sm">
                New perfume / WAVE EDP
              </p>
            </motion.div>

            <motion.h2
              className="max-w-xl text-4xl font-semibold leading-[0.92] tracking-[-0.045em] text-neutral-950 sm:text-6xl lg:text-6xl"
              id="new-perfume-heading"
              variants={revealItem}
            >
              Freshness,
              <span className="block italic font-medium font-luxury text-sky-800">
                bottled.
              </span>
            </motion.h2>

            <motion.p
              className="max-w-xl my-6 text-base font-normal leading-8 text-neutral-600 sm:text-lg"
              variants={revealItem}
            >
              WAVE EDP blends vibrant citrus with a crisp aquatic heart and
              smooth woody undertones. Clean, modern and confidently
              long-lasting - crafted for effortless everyday wear.
            </motion.p>

            <motion.ul
              aria-label="Fragrance notes"
              className="flex flex-wrap gap-2.5"
              variants={revealItem}
            >
              {fragranceNotes.map((note) => (
                <li
                  className="rounded-full border border-neutral-300 bg-white/70 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-neutral-700"
                  key={note}
                >
                  {note}
                </li>
              ))}
            </motion.ul>

            <motion.div className="mt-8 md:mt-10 lg:mt-12" variants={revealItem}>
              <motion.a
                aria-label="Shop WAVE Eau de Parfum"
                className="group inline-flex sm:min-h-14 min-w-[12rem] items-center justify-between gap-1 sm:gap-5 rounded-full border border-neutral-950
                 bg-white px-5 py-2 text-sm font-bold uppercase tracking-[0.08em] text-neutral-950 shadow-[0_8px_25px_rgba(0,0,0,0.06)]
                  transition-[background-color,color,box-shadow] duration-500 hover:bg-neutral-950 hover:text-white hover:shadow-[0_16px_35px_rgba(0,0,0,0.18)] 
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-4 focus-visible:ring-offset-[#f4f5f2]"
                href="#new-arrivals"
                whileHover={shouldReduceMotion ? undefined : { scale: 1.018 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
              >
                <span className="pl-2">Shop now</span>
                <span className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-neutral-950 text-white 
                transition-[background-color,color,transform]
                 duration-500 group-hover:rotate-45 group-hover:bg-white group-hover:text-neutral-950">
                  <FiArrowUpRight aria-hidden="true" className="w-4 h-4 sm:w-5 sm:h-5" />
                </span>
              </motion.a>
            </motion.div>
          </div>
        </motion.div>

        <motion.div
          className="new-perfume-media order-1 relative isolate min-h-[28rem] cursor-zoom-in overflow-hidden bg-sky-950 sm:min-h-[36rem] lg:order-2 lg:min-h-full"
          initial={
            shouldReduceMotion
              ? false
              : { clipPath: "inset(0 0 0 100%)", opacity: 0.65 }
          }
          transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
          viewport={{ amount: 0.15, once: true }}
          whileInView={{ clipPath: "inset(0 0 0 0%)", opacity: 1 }}
        >
          <img
            alt="WAVE Eau de Parfum bottle and presentation box on a reflective ocean-blue set"
            className="new-perfume-image absolute inset-0 h-full w-full object-cover [backface-visibility:hidden] cursor-pointer"
            decoding="async"
            loading="lazy"
            src={wavePerfumeHero}
          />

          <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-sky-950/25 via-transparent to-white/5" />

          {!shouldReduceMotion && (
            <motion.div
              aria-hidden="true"
              className="absolute top-0 w-1/3 h-full -skew-x-12 pointer-events-none -left-1/3 bg-gradient-to-r from-transparent via-white/20 to-transparent blur-xl"
              initial={{ x: "0%", opacity: 0 }}
              transition={{ delay: 0.8, duration: 1.6, ease: "easeInOut" }}
              viewport={{ once: true }}
              whileInView={{ x: "500%", opacity: [0, 0.55, 0] }}
            />
          )}

          <div className="absolute bottom-5 left-5 rounded-full border border-white/25 bg-black/20 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-white backdrop-blur-md sm:bottom-7 sm:left-7">
            50 ml / Eau de Parfum
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default NewPerfume;
