import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  FiChevronLeft,
  FiChevronRight,
  FiMaximize2,
  FiX,
} from "react-icons/fi";

const ProductGallery = ({ images, productName }) => {
  const [activeImageIndex, setActiveImageIndex] = useState(null);
  const shouldReduceMotion = useReducedMotion();
  const isLightboxOpen = activeImageIndex !== null;

  useEffect(() => {
    if (!isLightboxOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setActiveImageIndex(null);
      if (event.key === "ArrowLeft") {
        setActiveImageIndex(
          (current) => (current - 1 + images.length) % images.length,
        );
      }
      if (event.key === "ArrowRight") {
        setActiveImageIndex((current) => (current + 1) % images.length);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [images.length, isLightboxOpen]);

  const showPreviousImage = () => {
    setActiveImageIndex(
      (current) => (current - 1 + images.length) % images.length,
    );
  };

  const showNextImage = () => {
    setActiveImageIndex((current) => (current + 1) % images.length);
  };

  return (
    <>
      <div
        aria-label={`${productName} product gallery`}
        className="grid grid-cols-2 gap-2 sm:gap-3 lg:gap-4"
      >
        {images.map((image, index) => (
          <motion.button
            aria-label={`Open ${productName} image ${index + 1}`}
            className={`group relative isolate overflow-hidden bg-[#f2f0ec] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-4 ${
              image.layout === "large"
                ? "col-span-2 aspect-[16/10]"
                : "aspect-square"
            }`}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 22 }}
            key={image.id}
            onClick={() => setActiveImageIndex(index)}
            transition={{
              delay: shouldReduceMotion ? 0 : index * 0.06,
              duration: shouldReduceMotion ? 0 : 0.6,
              ease: [0.22, 1, 0.36, 1],
            }}
            type="button"
            viewport={{ amount: 0.15, once: true }}
            whileInView={{ opacity: 1, y: 0 }}
          >
            <img
              alt={image.alt}
              className="h-full w-full scale-100 object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]  group-hover:scale-[1.025]"
              decoding="async"
              loading={index > 1 ? "lazy" : "eager"}
              src={image.src}
              style={{ objectPosition: image.objectPosition || "center" }}
            />
            <span className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full border border-white/50 bg-white/85 text-neutral-950 opacity-0 shadow-md backdrop-blur-md transition-[opacity,transform] duration-300 group-hover:scale-100 group-hover:opacity-100 sm:right-4 sm:top-4">
              <FiMaximize2 aria-hidden="true" className="w-4 h-4" />
            </span>
          </motion.button>
        ))}
      </div>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isLightboxOpen && (
              <motion.div
                animate={{ opacity: 1 }}
                aria-label={`${productName} image viewer`}
                aria-modal="true"
                className="overlay-close-cursor fixed inset-0 z-[120] flex items-center justify-center bg-black/90 p-3 backdrop-blur-md sm:p-8"
                exit={{ opacity: 0 }}
                initial={shouldReduceMotion ? false : { opacity: 0 }}
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget) {
                    setActiveImageIndex(null);
                  }
                }}
                role="dialog"
              >
                <button
                  aria-label="Close image viewer"
                  className="absolute z-20 flex items-center justify-center w-12 h-12 text-white transition-colors border rounded-full right-4 top-4 border-white/25 bg-white/10 backdrop-blur-md hover:bg-white hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-7 sm:top-7"
                  onClick={() => setActiveImageIndex(null)}
                  type="button"
                >
                  <FiX aria-hidden="true" className="w-6 h-6" />
                </button>

                <button
                  aria-label="Show previous product image"
                  className="absolute z-20 flex items-center justify-center transition-transform bg-white rounded-full shadow-lg left-3 h-11 w-11 text-neutral-950 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-black sm:left-7 sm:h-12 sm:w-12"
                  onClick={showPreviousImage}
                  type="button"
                >
                  <FiChevronLeft aria-hidden="true" className="w-6 h-6" />
                </button>

                <AnimatePresence mode="wait">
                  <motion.img
                    alt={images[activeImageIndex].alt}
                    animate={{ opacity: 1, scale: 1 }}
                    className="max-h-[88dvh] max-w-[92vw] cursor-auto object-contain"
                    exit={{ opacity: 0, scale: 0.985 }}
                    initial={
                      shouldReduceMotion ? false : { opacity: 0, scale: 0.98 }
                    }
                    key={images[activeImageIndex].id}
                    src={images[activeImageIndex].src}
                    style={{
                      objectPosition:
                        images[activeImageIndex].objectPosition || "center",
                    }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.3 }}
                  />
                </AnimatePresence>

                <button
                  aria-label="Show next product image"
                  className="absolute z-20 flex items-center justify-center transition-transform bg-white rounded-full shadow-lg right-3 h-11 w-11 text-neutral-950 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-black sm:right-7 sm:h-12 sm:w-12"
                  onClick={showNextImage}
                  type="button"
                >
                  <FiChevronRight aria-hidden="true" className="w-6 h-6" />
                </button>

                <p className="absolute px-4 py-2 text-xs font-semibold text-white -translate-x-1/2 rounded-full bottom-5 left-1/2 bg-white/10 backdrop-blur-md">
                  {activeImageIndex + 1} / {images.length}
                </p>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
};

export default ProductGallery;
