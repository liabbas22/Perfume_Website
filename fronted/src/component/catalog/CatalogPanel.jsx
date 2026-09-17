import { useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { FiX } from "react-icons/fi";
import useModalAccessibility from "../../hooks/useModalAccessibility";

const CatalogPanel = ({
  children,
  isOpen,
  onClose,
  title,
  variant = "drawer",
}) => {
  const closeButtonRef = useRef(null);
  const dialogRef = useRef(null);

  useModalAccessibility({
    dialogRef,
    initialFocusRef: closeButtonRef,
    isOpen,
    onClose,
  });

  if (typeof document === "undefined") return null;

  const isDrawer = variant === "drawer";
  const panelVariants = isDrawer
    ? {
        closed: {
          x: -390,
          transition: {
            duration: 0.46,
            ease: "easeIn",
          },
        },
        open: {
          x: 0,
          transition: {
            duration: 0.58,
            ease: "easeOut",
          },
        },
      }
    : {
        closed: {
          opacity: 0.96,
          y: "100%",
          transition: {
            duration: 0.58,
            ease: [0.65, 0, 0.35, 1],
          },
        },
        open: {
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.72,
            ease: [0.65, 0, 0.35, 1],
          },
        },
      };

  return createPortal(
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.div
          animate={{ opacity: 1 }}
          aria-hidden="true"
          className="overlay-close-cursor fixed inset-0 z-[90] bg-black/60 backdrop-blur-[2px]"
          exit={{ opacity: 0 }}
          initial={{ opacity: 0 }}
          key={`${variant}-backdrop`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
          transition={{ duration: 0.46, ease: "easeOut" }}
        />
      )}

      {isOpen && (
        <motion.div
          animate="open"
          className={`pointer-events-none fixed inset-0 z-[91] flex ${
            isDrawer ? "justify-start" : "items-end"
          }`}
          exit="closed"
          initial="closed"
          key={`${variant}-panel`}
          variants={panelVariants}
        >
          <aside
            aria-labelledby={`catalog-${variant}-title`}
            aria-modal="true"
            className={
              isDrawer
                ? "pointer-events-auto relative flex h-[100dvh] w-[min(88vw,24rem)] flex-col bg-white shadow-2xl"
                : "pointer-events-auto relative max-h-[82dvh] w-full overflow-hidden rounded-t-[1.75rem] bg-white shadow-2xl sm:mx-auto sm:max-w-2xl"
            }
            ref={dialogRef}
            role="dialog"
          >
            <header className="flex min-h-16 items-center justify-between border-b border-neutral-200 px-5">
              <h2
                className="text-base font-bold uppercase tracking-[0.06em] text-neutral-950"
                id={`catalog-${variant}-title`}
              >
                {title}
              </h2>
              <button
                aria-label={`Close ${title?.toLowerCase()}`}
                className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-950 transition-colors hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
                onClick={onClose}
                ref={closeButtonRef}
                type="button"
              >
                <FiX aria-hidden="true" className="h-5 w-5" />
              </button>
            </header>
            {children}
          </aside>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export default CatalogPanel;
