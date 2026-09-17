import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiCheck, FiChevronDown } from "react-icons/fi";

const CatalogDropdown = ({
  label,
  onChange,
  options,
  panelClassName = "w-64",
  value,
}) => {
  const containerRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const selectedOption =
    options.find((option) => option.value === value) || options[0];

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const selectOption = (nextValue) => {
    onChange(nextValue);
    setIsOpen(false);
  };

  return (
    <div className="relative flex items-center gap-3" ref={containerRef}>
      <span className="text-sm font-semibold uppercase tracking-[0.04em] text-neutral-800">
        {label}
      </span>

      <button
        aria-label={`${label}: ${selectedOption?.label}`}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className="inline-flex min-h-12 min-w-[7rem] items-center justify-between gap-4 border border-neutral-300 bg-white px-4 text-left text-base font-normal text-neutral-950 transition-[border-color,box-shadow] duration-300 hover:border-neutral-950 focus-visible:border-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950/15"
        onClick={() => setIsOpen((currentValue) => !currentValue)}
        type="button"
      >
        <span className="truncate">{selectedOption?.label}</span>
        <motion.span
          animate={{ rotate: isOpen ? 180 : 0 }}
          aria-hidden="true"
          className="shrink-0"
          transition={{
            duration: 0.28,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <FiChevronDown className="h-4 w-4" />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.button
            animate={{ opacity: 1 }}
            aria-label={`Close ${label.toLowerCase()} options`}
            className="fixed inset-0 z-40 cursor-default bg-transparent"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            key={`${label}-backdrop`}
            onClick={() => setIsOpen(false)}
            type="button"
          />
        )}

        {isOpen && (
          <motion.div
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className={`absolute right-0 top-[calc(100%+0.65rem)] z-50 overflow-hidden border border-neutral-200 bg-white p-2 
              shadow-[0_22px_60px_rgba(0,0,0,0.16)] ${panelClassName}`}
            exit={{ opacity: 0, scale: 0.98, y: -8 }}
            initial={{ opacity: 0, scale: 0.98, y: -8 }}
            key={`${label}-panel`}
            role="listbox"
            transition={{
              duration: 0.3,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {options?.map((option) => {
              const isSelected = option.value === value;

              return (
                <button
                  aria-selected={isSelected}
                  className={`flex min-h-11 w-full items-center justify-between gap-4 px-3 text-left text-sm transition-colors ${
                    isSelected
                      ? "bg-neutral-950 font-semibold text-white"
                      : "text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950"
                  }`}
                  key={option?.value}
                  onClick={() => selectOption(option.value)}
                  role="option"
                  type="button"
                >
                  <span>{option?.label}</span>
                  {isSelected && (
                    <FiCheck aria-hidden="true" className="h-4 w-4 shrink-0" />
                  )}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CatalogDropdown;
