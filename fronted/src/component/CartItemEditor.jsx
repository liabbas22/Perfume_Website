import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { FiMinus, FiPlus, FiX } from "react-icons/fi";

const priceFormatter = new Intl.NumberFormat("en-PK");
const formatPrice = (price) => `Rs.${priceFormatter.format(price)}`;
const createOptionId = () =>
  `option-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const CartItemEditor = ({
  isOpen,
  item,
  onAfterClose,
  onClose,
  onSave,
}) => {
  const closeButtonRef = useRef(null);
  const [configurations, setConfigurations] = useState([]);

  const availableSizes = useMemo(() => {
    if (!item) return [];
    if (item.availableSizes?.length > 1) return item.availableSizes;

    const sizeValue = Number?.parseFloat(item.selectedSize);
    const isSmallOilSize =
      item.selectedSize?.toLowerCase().includes("ml") &&
      Number.isFinite(sizeValue) &&
      sizeValue <= 12;

    return isSmallOilSize
      ? ["3 ml", "6 ml", "12 ml"]
      : [item.selectedSize || "Standard"];
  }, [item]);

  useEffect(() => {
    if (!item) return;

    setConfigurations([
      {
        id: createOptionId(),
        quantity: item.quantity,
        selectedSize: item.selectedSize,
      },
    ]);
  }, [item]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const focusFrame = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });
    const handleEscape = (event) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose]);

  const updateConfiguration = (optionId, updates) => {
    setConfigurations((currentConfigurations) =>
      currentConfigurations.map((configuration) =>
        configuration.id === optionId
          ? { ...configuration, ...updates }
          : configuration,
      ),
    );
  };

  const addConfiguration = () => {
    const lastConfiguration =
      configurations[configurations.length - 1];

    setConfigurations((currentConfigurations) => [
      ...currentConfigurations,
      {
        id: createOptionId(),
        quantity: 1,
        selectedSize:
          lastConfiguration?.selectedSize ||
          item?.selectedSize ||
          availableSizes[0],
      },
    ]);
  };

  const removeConfiguration = (optionId) => {
    setConfigurations((currentConfigurations) =>
      currentConfigurations?.filter(
        (configuration) => configuration.id !== optionId,
      ),
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSave(
      configurations?.map(({ quantity, selectedSize }) => ({
        quantity,
        selectedSize,
      })),
    );
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence initial={false} onExitComplete={onAfterClose}>
      {isOpen && item && (
        <motion.div
          animate={{ opacity: 1 }}
          aria-label="Edit cart product options overlay"
          className="overlay-close-cursor fixed inset-0 z-[220] flex items-center justify-center bg-black/60 p-0 backdrop-blur-[2px] sm:p-5"
          exit={{ opacity: 0, transition: { duration: 0.28 } }}
          initial={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
          transition={{ duration: 0.32, ease: "easeOut" }}
        >
          <motion.form
            animate={{ opacity: 1, scale: 1, y: 0 }}
            aria-labelledby="cart-item-editor-heading"
            aria-modal="true"
            className="relative flex h-[100dvh] w-full max-w-5xl cursor-auto flex-col overflow-hidden bg-white shadow-[0_30px_100px_rgba(0,0,0,0.35)] sm:h-auto sm:max-h-[calc(100dvh-2.5rem)] sm:rounded-2xl"
            exit={{
              opacity: 0,
              scale: 0.975,
              y: 24,
              transition: {
                duration: 0.3,
                ease: [0.4, 0, 1, 1],
              },
            }}
            initial={{ opacity: 0, scale: 0.96, y: 28 }}
            onSubmit={handleSubmit}
            role="dialog"
            transition={{
              duration: 0.46,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <header className="flex items-center justify-between border-b border-neutral-200 px-5 py-5 sm:px-8">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-800">
                  Customize your selection
                </p>
                <h2
                  className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-neutral-950 sm:text-3xl"
                  id="cart-item-editor-heading"
                >
                  Edit options
                </h2>
              </div>
              <button
                aria-label="Close product option editor"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-neutral-950 text-white transition-transform duration-300 hover:rotate-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
                onClick={onClose}
                ref={closeButtonRef}
                type="button"
              >
                <FiX aria-hidden="true" className="h-5 w-5" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-5 sm:px-8">
              <AnimatePresence initial={false}>
                {configurations.map((configuration, index) => (
                  <motion.section
                    animate={{ height: "auto", opacity: 1, y: 0 }}
                    className="relative border-b border-neutral-200 py-6"
                    exit={{ height: 0, opacity: 0, y: -12 }}
                    initial={
                      index === 0
                        ? false
                        : { height: 0, opacity: 0, y: -12 }
                    }
                    key={configuration.id}
                    transition={{
                      duration: 0.36,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    {index > 0 && (
                      <button
                        aria-label={`Remove option ${index + 1}`}
                        className="absolute -left-2 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-neutral-950 text-white shadow-md transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 sm:-left-4"
                        onClick={() =>
                          removeConfiguration(configuration.id)
                        }
                        type="button"
                      >
                        <FiX aria-hidden="true" className="h-4 w-4" />
                      </button>
                    )}

                    <div className="grid gap-5 sm:grid-cols-[7.5rem_minmax(0,1fr)] lg:grid-cols-[8rem_minmax(12rem,0.8fr)_minmax(18rem,1.2fr)] lg:items-center">
                      <div className="mx-auto aspect-square w-full max-w-32 overflow-hidden rounded-xl bg-[#f4f3f0] sm:mx-0">
                        <img
                          alt={item.imageAlt}
                          className="h-full w-full object-cover"
                          src={item.image}
                        />
                      </div>

                      <div>
                        <h3 className="font-semibold text-neutral-950">
                          {item.name}
                        </h3>
                        <p className="mt-1 text-sm text-neutral-500">
                          {configuration.selectedSize}
                        </p>
                        <p className="mt-3 font-bold text-neutral-950">
                          {formatPrice(item.price)}
                        </p>
                        <p className="mt-4 text-xs font-bold uppercase tracking-[0.12em] text-neutral-500">
                          Quantity
                        </p>
                        <div className="mt-2 inline-flex h-11 items-center rounded-full border border-neutral-300">
                          <button
                            aria-label={`Decrease quantity for option ${index + 1}`}
                            className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-neutral-100 disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
                            disabled={configuration.quantity === 1}
                            onClick={() =>
                              updateConfiguration(configuration.id, {
                                quantity: configuration.quantity - 1,
                              })
                            }
                            type="button"
                          >
                            <FiMinus
                              aria-hidden="true"
                              className="h-4 w-4"
                            />
                          </button>
                          <output
                            aria-live="polite"
                            className="min-w-9 text-center text-sm font-semibold"
                          >
                            {configuration.quantity}
                          </output>
                          <button
                            aria-label={`Increase quantity for option ${index + 1}`}
                            className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
                            onClick={() =>
                              updateConfiguration(configuration.id, {
                                quantity: Math.min(
                                  99,
                                  configuration.quantity + 1,
                                ),
                              })
                            }
                            type="button"
                          >
                            <FiPlus
                              aria-hidden="true"
                              className="h-4 w-4"
                            />
                          </button>
                        </div>
                      </div>

                      <fieldset className="sm:col-span-2 lg:col-span-1">
                        <legend className="text-sm font-semibold text-neutral-950">
                          Size:{" "}
                          <span className="font-normal text-neutral-500">
                            {configuration.selectedSize}
                          </span>
                        </legend>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {availableSizes.map((availableSize) => {
                            const isSelected =
                              configuration.selectedSize === availableSize;

                            return (
                              <button
                                aria-pressed={isSelected}
                                className={`min-h-11 min-w-16 rounded-lg border px-4 text-xs font-bold uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 ${
                                  isSelected
                                    ? "border-neutral-950 bg-neutral-950 text-white"
                                    : "border-neutral-300 bg-white text-neutral-700 hover:border-neutral-950"
                                }`}
                                key={availableSize}
                                onClick={() =>
                                  updateConfiguration(configuration.id, {
                                    selectedSize: availableSize,
                                  })
                                }
                                type="button"
                              >
                                {availableSize}
                              </button>
                            );
                          })}
                        </div>
                      </fieldset>
                    </div>
                  </motion.section>
                ))}
              </AnimatePresence>

              <button
                className="my-5 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-bold uppercase tracking-[0.06em] text-neutral-950 underline decoration-1 underline-offset-4 transition-colors hover:text-amber-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
                onClick={addConfiguration}
                type="button"
              >
                <FiPlus aria-hidden="true" className="h-4 w-4" />
                Add more
              </button>
            </div>

            <footer className="border-t border-neutral-200 bg-white p-4 sm:p-6">
              <button
                className="inline-flex min-h-14 w-full items-center justify-center rounded-full bg-neutral-950 px-6 text-sm font-bold text-white transition-[background-color,box-shadow] hover:bg-amber-800 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
                type="submit"
              >
                Save to cart
              </button>
            </footer>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export default CartItemEditor;
