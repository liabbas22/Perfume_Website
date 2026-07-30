import { motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import { FiArrowUpRight } from "react-icons/fi";
import { Link } from "react-router-dom";

const ribbonTransition = {
  duration: 0.7,
  ease: [0.22, 1, 0.36, 1],
};

const BakhoorCategoryCard = ({ category, index = 0 }) => {
  const shouldReduceMotion = useReducedMotion();
  const [isHovered, setIsHovered] = useState(false);

  return (
    <article className="group min-w-0">
      <Link
        aria-label={`Shop ${category.title}`}
        className="relative isolate block aspect-square overflow-hidden rounded-2xl shadow-[0_18px_55px_rgba(0,0,0,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-4"
        onBlur={() => setIsHovered(false)}
        onFocus={() => setIsHovered(true)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{ backgroundColor: category.surface }}
        to={category.href}
      >
        <img
          alt={category.imageAlt}
          className="absolute inset-0 h-full w-full object-contain transition-opacity duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-80"
          decoding="async"
          loading="lazy"
          src={category.image}
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent transition-colors duration-500 group-hover:from-black/95 group-hover:via-black/15" />

        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 z-20 h-40 w-40 overflow-hidden"
          initial={
            shouldReduceMotion ? false : { opacity: 0, x: 120 }
          }
          transition={{
            ...ribbonTransition,
            delay: 0.12 + index * 0.09,
          }}
          viewport={{ amount: 0.55, once: true }}
          whileInView={{ opacity: 1, x: 0 }}
        >
          <motion.div
            animate={
              !isHovered
                ? { opacity: 1, x: 0 }
                : { opacity: [0.4, 1], x: [96, 0] }
            }
            className="absolute inset-0"
            transition={{
              duration: 0.85,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <div className="absolute -right-12 top-11 flex w-56 rotate-45 items-center justify-center bg-neutral-950 py-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white shadow-[0_8px_24px_rgba(0,0,0,0.28)] sm:text-[11px]">
              <span className="whitespace-nowrap">{category.badge}</span>
            </div>
          </motion.div>
        </motion.div>

        <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-7">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold leading-tight tracking-[-0.035em] sm:text-3xl">
                {category.title}
              </h2>
              <p className="mt-3 max-w-md text-sm leading-6 text-white/75">
                {category.description}
              </p>
            </div>

            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/35 bg-white text-neutral-950 transition-transform duration-500 group-hover:rotate-45">
              <FiArrowUpRight aria-hidden="true" className="h-5 w-5" />
            </span>
          </div>

          <span className="mt-5 inline-flex border-b border-white/70 pb-1 text-xs font-bold uppercase tracking-[0.16em]">
            Shop the collection
          </span>
        </div>
      </Link>
    </article>
  );
};

export default BakhoorCategoryCard;
