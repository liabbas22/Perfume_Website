import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { FiTruck, FiX } from "react-icons/fi";

const DISMISSED_DATE_KEY = "al-firdous:announcement-dismissed-date";

const getLocalDateKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getMillisecondsUntilTomorrow = () => {
  const now = new Date();
  const tomorrow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );

  return Math.max(tomorrow.getTime() - now.getTime(), 1_000);
};

const getInitialVisibility = () => {
  if (typeof window === "undefined") return true;

  try {
    return localStorage.getItem(DISMISSED_DATE_KEY) !== getLocalDateKey();
  } catch {
    return true;
  }
};

const AnnouncementBar = () => {
  const [isVisible, setIsVisible] = useState(getInitialVisibility);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (isVisible) return undefined;

    const showAgainTimer = window.setTimeout(() => {
      try {
        localStorage.removeItem(DISMISSED_DATE_KEY);
      } catch {
        // The banner can still reappear in the current session.
      }

      setIsVisible(true);
    }, getMillisecondsUntilTomorrow());

    return () => window.clearTimeout(showAgainTimer);
  }, [isVisible]);

  const dismissUntilTomorrow = () => {
    try {
      localStorage.setItem(DISMISSED_DATE_KEY, getLocalDateKey());
    } catch {
      // Keep dismissal working for the current page session.
    }

    setIsVisible(false);
  };

  return (
    <AnimatePresence initial={false}>
      {isVisible && (
        <motion.aside
          animate={{ height: "auto", opacity: 1 }}
          aria-label="Store announcement"
          className="relative z-[60] overflow-hidden bg-[#1c1c1a] text-white"
          exit={{ height: 0, opacity: 0 }}
          initial={
            shouldReduceMotion ? false : { height: 0, opacity: 0 }
          }
          transition={{
            duration: shouldReduceMotion ? 0 : 0.28,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <div className="relative mx-auto flex min-h-[50px] max-w-[1440px] items-center justify-center px-14 py-2 sm:min-h-[54px] sm:px-16">
            <a
              className="group inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-sm text-center text-xs font-semibold leading-5 tracking-[0.01em] text-white transition-colors hover:text-[#efd59e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#efd59e] focus-visible:ring-offset-4 focus-visible:ring-offset-[#1c1c1a] sm:text-sm"
              href="#new-arrivals"
            >
              <FiTruck
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-[#d8b878] sm:h-[18px] sm:w-[18px]"
              />
              <span>
                Free shipping on all products above{" "}
                <strong className="font-bold text-white">Rs. 3,999</strong>
                <span aria-hidden="true"> — </span>
                <span className="font-bold underline decoration-[#d8b878] underline-offset-4">
                  Shop now
                </span>
              </span>
            </a>

            <button
              aria-label="Dismiss announcement until tomorrow"
              className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-white/80 transition-[background-color,color,transform] duration-200 hover:bg-white/10 hover:text-white active:-translate-y-1/2 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-4"
              onClick={dismissUntilTomorrow}
              type="button"
            >
              <FiX aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};

export default AnnouncementBar;
