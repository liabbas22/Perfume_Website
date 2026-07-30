import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  FiCheck,
  FiChevronLeft,
  FiChevronRight,
  FiClipboard,
  FiEdit2,
  FiMinus,
  FiPlus,
  FiShoppingBag,
  FiTag,
  FiTrash2,
  FiTruck,
  FiX,
} from "react-icons/fi";
import { Link } from "react-router-dom";
import { A11y, Keyboard } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";

import {
  overlayMotion,
  rightDrawerVariants,
} from "../animation/overlayMotion";
import { useCart } from "../context/CartContext";
import { productCatalog } from "../data/productDetailsData";
import useProductOrigin from "../hooks/useProductOrigin";
import CartItemEditor from "./CartItemEditor";

const FREE_SHIPPING_THRESHOLD = 3999;
const priceFormatter = new Intl.NumberFormat("en-PK");
const formatPrice = (price) => `Rs.${priceFormatter.format(price)}`;

const CartDrawer = () => {
  const recommendationSwiperRef = useRef(null);
  const productOrigin = useProductOrigin();
  const [activeUtilityPanel, setActiveUtilityPanel] = useState(null);
  const [couponCode, setCouponCode] = useState("");
  const [instructionDraft, setInstructionDraft] = useState("");
  const [savedCouponCode, setSavedCouponCode] = useState("");
  const [savedInstruction, setSavedInstruction] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [editingItem, setEditingItem] = useState(null);
  const [isItemEditorOpen, setIsItemEditorOpen] = useState(false);
  const [recommendationNavigation, setRecommendationNavigation] = useState({
    isBeginning: true,
    isEnd: false,
  });
  const {
    addItem,
    closeCart,
    isCartOpen,
    itemCount,
    items,
    removeItem,
    replaceItemOptions,
    subtotal,
    updateQuantity,
  } = useCart();

  const shippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const shippingProgress = Math.min(
    100,
    (subtotal / FREE_SHIPPING_THRESHOLD) * 100,
  );
  const recommendations = useMemo(
    () =>
      productCatalog
        .filter(
          (product) =>
            !items.some((item) => item.slug === (product.slug || product.id)),
        )
        .slice(0, 8),
    [items],
  );

  const updateRecommendationNavigation = (swiper) => {
    setRecommendationNavigation({
      isBeginning: swiper.isBeginning,
      isEnd: swiper.isEnd,
    });
  };

  const openUtilityPanel = (panel) => {
    setActiveUtilityPanel((currentPanel) =>
      currentPanel === panel ? null : panel,
    );
    setStatusMessage("");
  };

  const saveInstructions = (event) => {
    event.preventDefault();
    const normalizedInstruction = instructionDraft?.trim();

    setSavedInstruction(normalizedInstruction);
    setInstructionDraft(normalizedInstruction);
    setStatusMessage(
      normalizedInstruction
        ? "Order instructions saved."
        : "Order instructions cleared.",
    );
    setActiveUtilityPanel(null);
  };

  const saveCoupon = (event) => {
    event.preventDefault();
    const normalizedCoupon = couponCode.trim().toUpperCase();

    if (!normalizedCoupon) return;

    setCouponCode(normalizedCoupon);
    setSavedCouponCode(normalizedCoupon);
    setStatusMessage(
      `${normalizedCoupon} saved and will be validated at checkout.`,
    );
    setActiveUtilityPanel(null);
  };

  const cancelUtilityPanel = () => {
    setInstructionDraft(savedInstruction);
    setCouponCode(savedCouponCode);
    setActiveUtilityPanel(null);
    setStatusMessage("");
  };

  const openItemEditor = (item) => {
    setEditingItem(item);
    setIsItemEditorOpen(true);
  };

  const closeItemEditor = () => {
    setIsItemEditorOpen(false);
  };

  const saveItemOptions = (configurations) => {
    if (!editingItem) return;

    replaceItemOptions(editingItem.itemKey, configurations);
    setIsItemEditorOpen(false);
  };

  useEffect(() => {
    if (!isCartOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    const handleEscape = (event) => {
      if (event.key === "Escape" && !isItemEditorOpen) closeCart();
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [closeCart, isCartOpen, isItemEditorOpen]);

  return (
    <>
      <AnimatePresence initial={false}>
        {isCartOpen && (
          <motion.div
            animate={{ opacity: 1 }}
            aria-hidden="true"
            className="overlay-close-cursor fixed inset-0 z-[140] bg-black/30"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            key="cart-backdrop"
            onClick={closeCart}
            transition={overlayMotion.backdrop}
          />
        )}

        {isCartOpen && (
          <motion.aside
            animate="open"
            aria-label="Shopping cart"
            aria-modal="true"
            className="fixed bottom-0 right-0 top-0 z-[150] flex w-full max-w-[32rem] cursor-auto flex-col bg-white shadow-2xl"
            exit="closed"
            initial="closed"
            key="cart-drawer"
            role="dialog"
            variants={rightDrawerVariants}
          >
        <header className="flex items-start justify-between px-5 py-5 border-b border-neutral-200 sm:px-7 sm:py-6">
          <div>
            <h2 className="text-2xl font-semibold tracking-[-0.03em] text-neutral-950 sm:text-3xl">
              Shopping cart
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </p>
          </div>
          <button
            aria-label="Close shopping cart"
            className="flex h-11 w-11 items-center justify-center rounded-full text-neutral-950 transition-[background-color,transform]
             duration-300 hover:rotate-90 bg-gray-50 hover:bg-gray-950 hover:text-gray-50 focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-neutral-950"
            onClick={closeCart}
            type="button"
          >
            <FiX aria-hidden="true" className="w-6 h-6" />
          </button>
        </header>

        {items.length ? (
          <>
            <div className="px-5 py-4 border-b border-neutral-200 sm:px-7">
              <div className="flex items-center gap-2 text-sm font-medium text-neutral-700">
                <FiTruck
                  aria-hidden="true"
                  className="w-5 h-5 text-emerald-600"
                />
                <p>
                  {shippingRemaining
                    ? `${formatPrice(shippingRemaining)} away from free shipping`
                    : "You have unlocked free shipping"}
                </p>
              </div>
              <div
                aria-label={`${Math.round(shippingProgress)}% toward free shipping`}
                className="h-2 mt-3 overflow-hidden rounded-full bg-neutral-200"
                role="progressbar"
                aria-valuemax="100"
                aria-valuemin="0"
                aria-valuenow={Math.round(shippingProgress)}
              >
                <span
                  className="block h-full rounded-full bg-emerald-500 transition-[width] duration-500"
                  style={{ width: `${shippingProgress}%` }}
                />
              </div>
            </div>

            <div className="flex-1 px-5 overflow-y-auto sm:px-7">
              <ul className="divide-y divide-neutral-200">
                {items.map((item) => (
                  <li className="flex gap-4 py-6" key={item.itemKey}>
                    <Link
                      className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#f4f3f0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
                      onClick={closeCart}
                      state={{ productOrigin }}
                      to={item?.productPath}
                    >
                      <img
                        alt={item.imageAlt}
                        className="object-cover w-full h-full"
                        src={item?.image}
                      />
                    </Link>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <Link
                            className="font-semibold transition-colors line-clamp-2 text-neutral-950 hover:text-amber-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
                            onClick={closeCart}
                            state={{ productOrigin }}
                            to={item?.productPath}
                          >
                            {item.name}
                          </Link>
                          <div className="mt-1 flex items-center gap-1.5">
                            <p className="text-sm text-neutral-500">
                              {item?.selectedSize}
                            </p>
                            <button
                              aria-label={`Edit options for ${item.name}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-neutral-500 transition-[background-color,color,transform] duration-300 hover:scale-105 hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
                              onClick={() => openItemEditor(item)}
                              type="button"
                            >
                              <FiEdit2
                                aria-hidden="true"
                                className="h-3.5 w-3.5"
                              />
                            </button>
                          </div>
                        </div>
                        <button
                          aria-label={`Remove ${item?.name} from cart`}
                          className="flex items-center justify-center transition-colors rounded-full h-9 w-9 shrink-0 text-neutral-500 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
                          onClick={() => removeItem(item?.itemKey)}
                          type="button"
                        >
                          <FiTrash2 aria-hidden="true" className="w-4 h-4" />
                        </button>
                      </div>

                      <p className="mt-2 text-sm font-bold text-neutral-950">
                        {formatPrice(item.price)}
                      </p>

                      <div className="inline-flex items-center h-10 mt-3 border rounded-full border-neutral-300">
                        <button
                          aria-label={`Decrease quantity for ${item.name}`}
                          className="flex items-center justify-center transition-colors rounded-full h-9 w-9 hover:bg-neutral-100 disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
                          disabled={item.quantity === 1}
                          onClick={() =>
                            updateQuantity(item.itemKey, item.quantity - 1)
                          }
                          type="button"
                        >
                          <FiMinus aria-hidden="true" className="w-4 h-4" />
                        </button>
                        <output
                          aria-live="polite"
                          className="text-sm font-semibold text-center min-w-9"
                        >
                          {item.quantity}
                        </output>
                        <button
                          aria-label={`Increase quantity for ${item.name}`}
                          className="flex items-center justify-center transition-colors rounded-full h-9 w-9 hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
                          onClick={() =>
                            updateQuantity(item.itemKey, item.quantity + 1)
                          }
                          type="button"
                        >
                          <FiPlus aria-hidden="true" className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {recommendations.length > 0 && (
                <section
                  aria-labelledby="cart-recommendations-heading"
                  className="py-6 border-t border-neutral-200"
                >
                  <div className="flex items-center justify-between gap-4">
                    <h3
                      className="text-xl font-semibold tracking-[-0.02em] text-neutral-950"
                      id="cart-recommendations-heading"
                    >
                      You may also like
                    </h3>
                    <div className="flex gap-2">
                      <button
                        aria-label="Show previous recommended products"
                        className="flex items-center justify-center w-10 h-10 transition-colors bg-white border rounded-full border-neutral-300 text-neutral-950 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
                        disabled={recommendationNavigation.isBeginning}
                        onClick={() =>
                          recommendationSwiperRef.current?.slidePrev()
                        }
                        type="button"
                      >
                        <FiChevronLeft aria-hidden="true" className="w-5 h-5" />
                      </button>
                      <button
                        aria-label="Show next recommended products"
                        className="flex items-center justify-center w-10 h-10 transition-colors bg-white border rounded-full border-neutral-300 text-neutral-950 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
                        disabled={recommendationNavigation.isEnd}
                        onClick={() =>
                          recommendationSwiperRef.current?.slideNext()
                        }
                        type="button"
                      >
                        <FiChevronRight
                          aria-hidden="true"
                          className="w-5 h-5"
                        />
                      </button>
                    </div>
                  </div>

                  <Swiper
                    a11y={{ enabled: true }}
                    breakpoints={{
                      420: { slidesPerView: 2.1, spaceBetween: 12 },
                    }}
                    className="mt-4"
                    keyboard={{ enabled: true, onlyInViewport: true }}
                    modules={[A11y, Keyboard]}
                    onFromEdge={updateRecommendationNavigation}
                    onReachBeginning={updateRecommendationNavigation}
                    onReachEnd={updateRecommendationNavigation}
                    onSlideChange={updateRecommendationNavigation}
                    onSwiper={(swiper) => {
                      recommendationSwiperRef.current = swiper;
                      updateRecommendationNavigation(swiper);
                    }}
                    slidesPerView={1.65}
                    spaceBetween={10}
                    speed={600}
                    watchOverflow
                  >
                    {recommendations.map((product) => (
                      <SwiperSlide
                        className="h-auto"
                        key={product.slug || product.id}
                      >
                        <article className="flex flex-col h-full p-2 bg-white border rounded-xl border-neutral-200">
                          <Link
                            className="block aspect-square overflow-hidden rounded-lg bg-[#f4f3f0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
                            onClick={closeCart}
                            state={{ productOrigin }}
                            to={
                              product.productPath ||
                              `/products/${product.slug || product.id}`
                            }
                          >
                            <img
                              alt={product.imageAlt || product.name}
                              className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.04]"
                              loading="lazy"
                              src={product.image}
                            />
                          </Link>
                          <h4 className="mt-2 text-xs font-semibold leading-4 line-clamp-2 min-h-8 text-neutral-950">
                            {product.name}
                          </h4>
                          <div className="flex items-center justify-between gap-2 pt-2 mt-auto">
                            <span className="text-xs font-bold text-neutral-700">
                              {formatPrice(product.price)}
                            </span>
                            <button
                              aria-label={`Add ${product.name} to cart`}
                              className="flex items-center justify-center w-8 h-8 text-white transition-colors rounded-full shrink-0 bg-neutral-950 hover:bg-amber-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
                              onClick={() => addItem(product)}
                              type="button"
                            >
                              <FiPlus aria-hidden="true" className="w-4 h-4" />
                            </button>
                          </div>
                        </article>
                      </SwiperSlide>
                    ))}
                  </Swiper>
                </section>
              )}

              <section
                aria-label="Cart order options"
                className="py-6 border-t border-neutral-200"
              >
                <div className="mx-auto grid max-w-[15rem] grid-cols-2 overflow-hidden rounded-xl border border-neutral-300 bg-white">
                  <button
                    aria-expanded={activeUtilityPanel === "instructions"}
                    aria-label="Add order special instructions"
                    className={`relative flex h-16 items-center justify-center border-r border-neutral-300 transition-colors focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-950 ${
                      activeUtilityPanel === "instructions"
                        ? "bg-neutral-950 text-white"
                        : "bg-white text-neutral-700 hover:bg-neutral-100"
                    }`}
                    onClick={() => openUtilityPanel("instructions")}
                    type="button"
                  >
                    <FiClipboard aria-hidden="true" className="w-6 h-6" />
                    {savedInstruction && (
                      <span className="absolute flex items-center justify-center w-4 h-4 text-white rounded-full right-2 top-2 bg-emerald-500">
                        <FiCheck aria-hidden="true" className="w-3 h-3" />
                      </span>
                    )}
                  </button>
                  <button
                    aria-expanded={activeUtilityPanel === "coupon"}
                    aria-label="Add a coupon code"
                    className={`relative flex h-16 items-center justify-center transition-colors focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-950 ${
                      activeUtilityPanel === "coupon"
                        ? "bg-neutral-950 text-white"
                        : "bg-white text-neutral-700 hover:bg-neutral-100"
                    }`}
                    onClick={() => openUtilityPanel("coupon")}
                    type="button"
                  >
                    <FiTag aria-hidden="true" className="w-6 h-6" />
                    {savedCouponCode && (
                      <span className="absolute flex items-center justify-center w-4 h-4 text-white rounded-full right-2 top-2 bg-emerald-500">
                        <FiCheck aria-hidden="true" className="w-3 h-3" />
                      </span>
                    )}
                  </button>
                </div>

                <AnimatePresence initial={false} mode="wait">
                  {activeUtilityPanel === "instructions" && (
                    <motion.form
                      animate={{ height: "auto", opacity: 1 }}
                      className="overflow-hidden"
                      exit={{ height: 0, opacity: 0 }}
                      initial={{ height: 0, opacity: 0 }}
                      key="cart-instructions"
                      onSubmit={saveInstructions}
                      transition={{
                        duration: 0.4,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      <div className="pt-6">
                        <label
                          className="flex items-center gap-2 text-lg font-semibold text-neutral-950"
                          htmlFor="cart-order-instructions"
                        >
                          <FiClipboard aria-hidden="true" className="w-5 h-5" />
                          Order special instructions
                        </label>
                        <textarea
                          className="mt-3 min-h-28 w-full resize-y rounded-2xl border border-neutral-300 p-4 text-sm outline-none transition-[border-color,box-shadow] placeholder:text-neutral-400 focus:border-neutral-950 focus:ring-4 focus:ring-neutral-950/10"
                          id="cart-order-instructions"
                          onChange={(event) =>
                            setInstructionDraft(event.target.value)
                          }
                          placeholder="Add delivery or packaging instructions"
                          value={instructionDraft}
                          required
                        />
                        <div className="grid gap-2 mt-4">
                          <button
                            className="px-6 text-sm font-bold text-white transition-colors rounded-full min-h-12 bg-neutral-950 hover:bg-amber-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
                            type="submit"
                          >
                            Save instructions
                          </button>
                          <button
                            className="px-6 text-sm font-bold transition-colors bg-white border rounded-full min-h-12 border-neutral-300 text-neutral-950 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
                            onClick={cancelUtilityPanel}
                            type="button"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </motion.form>
                  )}

                  {activeUtilityPanel === "coupon" && (
                    <motion.form
                      animate={{ height: "auto", opacity: 1 }}
                      className="overflow-hidden"
                      exit={{ height: 0, opacity: 0 }}
                      initial={{ height: 0, opacity: 0 }}
                      key="cart-coupon"
                      onSubmit={saveCoupon}
                      transition={{
                        duration: 0.4,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      <div className="pt-6">
                        <label
                          className="flex items-center gap-2 text-lg font-semibold text-neutral-950"
                          htmlFor="cart-coupon-code"
                        >
                          <FiTag aria-hidden="true" className="w-5 h-5" />
                          Add a coupon
                        </label>
                        <p className="mt-1 text-sm text-neutral-500">
                          Enter your coupon code below. It will be validated at
                          checkout.
                        </p>
                        <input
                          autoComplete="off"
                          className="mt-4 h-13 min-h-[52px] w-full rounded-full border border-neutral-300 px-5 text-sm uppercase outline-none transition-[border-color,box-shadow] placeholder:normal-case placeholder:text-neutral-400 focus:border-neutral-950 focus:ring-4 focus:ring-neutral-950/10"
                          id="cart-coupon-code"
                          onChange={(event) =>
                            setCouponCode(event.target.value)
                          }
                          placeholder="Enter coupon code"
                          type="text"
                          value={couponCode}
                        />
                        <div className="grid gap-2 mt-4">
                          <button
                            className="px-6 text-sm font-bold text-white transition-colors rounded-full min-h-12 bg-neutral-950 hover:bg-amber-800 disabled:cursor-not-allowed disabled:bg-neutral-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
                            disabled={!couponCode.trim()}
                            type="submit"
                          >
                            Save coupon
                          </button>
                          <button
                            className="px-6 text-sm font-bold transition-colors bg-white border rounded-full min-h-12 border-neutral-300 text-neutral-950 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
                            onClick={cancelUtilityPanel}
                            type="button"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>

                <p
                  aria-live="polite"
                  className="mt-4 text-xs font-medium text-center min-h-5 text-emerald-700"
                  role="status"
                >
                  {statusMessage}
                </p>
              </section>
            </div>

            <footer className="border-t border-neutral-200 bg-white px-5 py-5 shadow-[0_-12px_30px_rgba(0,0,0,0.05)] sm:px-7">
              <div className="flex items-center justify-between text-lg font-semibold text-neutral-950">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                Tax and shipping are calculated at checkout.
              </p>
              <button
                className="mt-5 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-neutral-950 px-6 text-sm font-bold text-white transition-[background-color,box-shadow] hover:bg-amber-800 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
                type="button"
              >
                Checkout
                <FiChevronRight aria-hidden="true" className="w-5 h-5" />
              </button>
              <button
                className="inline-flex items-center justify-center w-full px-6 mt-3 text-sm font-bold transition-colors bg-white border rounded-full min-h-12 border-neutral-300 text-neutral-950 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
                onClick={closeCart}
                type="button"
              >
                Continue shopping
              </button>
            </footer>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center flex-1 px-6 text-center">
            <span className="flex items-center justify-center w-20 h-20 rounded-full bg-neutral-100 text-neutral-950">
              <FiShoppingBag aria-hidden="true" className="h-9 w-9" />
            </span>
            <h3 className="mt-6 text-2xl font-semibold text-neutral-950">
              Your cart is empty
            </h3>
            <p className="max-w-xs mt-2 text-sm leading-6 text-neutral-500">
              Explore our fragrances and add your favourites to begin your
              order.
            </p>
            <button
              className="inline-flex items-center justify-center text-sm font-bold text-white transition-colors rounded-full mt-7 min-h-12 bg-neutral-950 px-7 hover:bg-amber-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
              onClick={closeCart}
              type="button"
            >
              Continue shopping
            </button>
          </div>
        )}
          </motion.aside>
        )}
      </AnimatePresence>

      <CartItemEditor
        isOpen={isItemEditorOpen}
        item={editingItem}
        onAfterClose={() => setEditingItem(null)}
        onClose={closeItemEditor}
        onSave={saveItemOptions}
      />
    </>
  );
};

export default CartDrawer;
