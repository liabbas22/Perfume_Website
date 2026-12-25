import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { FiChevronLeft, FiChevronRight, FiEdit2, FiMinus, FiPlus, FiShoppingBag, FiTrash2, FiTruck, FiX } from "react-icons/fi";
import { Link } from "react-router-dom";
import { A11y, Keyboard } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import { overlayMotion, rightDrawerVariants } from "../animation/overlayMotion";
import { useCart } from "../context/CartContext";
import { useCatalog } from "../context/CatalogContext";
import { cartKey } from "../utils/cartLines";
import useProductOrigin from "../hooks/useProductOrigin";
import useModalAccessibility from "../hooks/useModalAccessibility";
import CartItemEditor from "./CartItemEditor";

const priceFormatter = new Intl.NumberFormat("en-PK");
const formatPrice = price => "Rs." + priceFormatter.format(price);

const CartDrawer = () => {
  const { products: productCatalog, retry } = useCatalog();
  const { addItem, closeCart, isCartOpen, itemCount, intents, items, issues, loading, error, removeItem, replaceItemOptions, subtotal, updateQuantity } = useCart();
  const productOrigin = useProductOrigin();
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const recommendationSwiperRef = useRef(null);
  const [editingItem, setEditingItem] = useState(null);
  const [isItemEditorOpen, setIsItemEditorOpen] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const [recommendationNavigation, setRecommendationNavigation] = useState({ isBeginning: true, isEnd: false });
  const closeDrawer = useCallback(() => {
    setIsExiting(true);
    setIsItemEditorOpen(false);
    closeCart();
  }, [closeCart]);
  const closeItemEditor = useCallback(() => setIsItemEditorOpen(false), []);
  useModalAccessibility({ dialogRef, initialFocusRef: closeRef, isOpen: isCartOpen || isExiting, isEscapeBlocked: isItemEditorOpen, onClose: closeDrawer });
  useEffect(() => { if (!isCartOpen) setIsItemEditorOpen(false); }, [isCartOpen]);
  // Keep raw saved intentions visible when catalog items are unavailable.
  const displayItems = intents.map(intent => {
    const itemKey = cartKey(intent.productId, intent.variantId);
    const item = items.find(row => row.itemKey === itemKey);
    return item ? { ...item, quantity: intent.quantity } : {
      itemKey, quantity: intent.quantity, unavailable: true,
      name: "Product awaiting availability check", image: "/product-placeholder.svg",
      imageAlt: "", productPath: "/products", selectedSize: "", stock: 0,
    };
  });
  const recommendations = useMemo(() => productCatalog
    .filter(product => product.inStock && !intents.some(item => item.productId === product.id))
    .slice(0, 8), [intents, productCatalog]);
  const updateRecommendationNavigation = swiper => setRecommendationNavigation({ isBeginning: swiper.isBeginning, isEnd: swiper.isEnd });
  const openItemEditor = item => { setEditingItem(item); setIsItemEditorOpen(true); };
  const saveItemOptions = configurations => {
    if (!editingItem) return;
    replaceItemOptions(editingItem.itemKey, configurations);
    closeItemEditor();
  };

  // AnimatePresence stays mounted through closing so the exit animation completes.
  return createPortal(
    <>
      <AnimatePresence initial={false} onExitComplete={() => setIsExiting(false)}>
        {isCartOpen && (
          <motion.div
            animate={{ opacity: 1 }}
            aria-hidden="true"
            className="overlay-close-cursor fixed inset-0 z-[140] bg-black/30"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            key="cart-backdrop"
            onClick={closeDrawer}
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
            ref={dialogRef}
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
            ref={closeRef}
            aria-label="Close shopping cart"
            className="flex h-11 w-11 items-center justify-center rounded-full text-neutral-950 transition-[background-color,transform]
             duration-300 hover:rotate-90 bg-gray-50 hover:bg-gray-950 hover:text-gray-50 focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-neutral-950"
            onClick={closeDrawer}
            type="button"
          >
            <FiX aria-hidden="true" className="w-6 h-6" />
          </button>
        </header>

        {intents.length ? (
          <>
            <div className="shrink-0 px-5 py-4 border-b border-neutral-200 sm:px-7">
              <div className="flex items-center gap-2 text-sm font-medium text-neutral-700">
                <FiTruck aria-hidden="true" className="w-5 h-5 shrink-0 text-emerald-600" />
                <p>Delivery charges are confirmed at checkout.</p>
              </div>
            </div>
            <div className="min-h-0 flex-1 px-5 overflow-y-auto overscroll-contain sm:px-7">
              {loading && <p role="status" className="py-4 text-sm text-neutral-500">Loading your cart…</p>}
              {error && <div role="alert" className="my-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-950"><p>Catalog unavailable. Your cart is saved. Checkout can check current availability.</p><button type="button" className="mt-2 font-semibold underline underline-offset-4" onClick={retry}>Try again</button></div>}
              {!!issues.length && <p role="alert" className="my-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-950">Some quantities or products need checking. Update or remove them before ordering.</p>}
              <ul className="divide-y divide-neutral-200">
                {displayItems.map((item) => (
                  <li className="flex gap-4 py-6" key={item.itemKey}>
                    <Link
                      className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#f4f3f0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
                      onClick={closeDrawer}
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
                            onClick={closeDrawer}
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
                              disabled={item.unavailable}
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
                        {item.unavailable ? "Availability check needed" : formatPrice(item.price)}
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
                          disabled={item.unavailable || item.quantity >= Math.min(99, item.stock)}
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
                            onClick={closeDrawer}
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


            </div>

            <footer className="shrink-0 border-t border-neutral-200 bg-white px-5 py-5 shadow-[0_-12px_30px_rgba(0,0,0,0.05)] sm:px-7">
              <div className="flex items-center justify-between text-lg font-semibold text-neutral-950">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                Final item prices and delivery charges are confirmed at checkout.
              </p>
              <Link to="/checkout" onClick={closeDrawer}
                className="mt-5 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-neutral-950 px-6 text-sm font-bold text-white transition-[background-color,box-shadow] hover:bg-amber-800 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
              >
                Checkout
                <FiChevronRight aria-hidden="true" className="w-5 h-5" />
              </Link>
              <button
                className="inline-flex items-center justify-center w-full px-6 mt-3 text-sm font-bold transition-colors bg-white border rounded-full min-h-12 border-neutral-300 text-neutral-950 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
                onClick={closeDrawer}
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
            {loading && <p role="status" className="mt-4 text-sm text-neutral-500">Loading your cart…</p>}
            <h3 className="mt-6 text-2xl font-semibold text-neutral-950">
              {loading ? "Getting your cart ready" : "Your cart is empty"}
            </h3>
            <p className="max-w-xs mt-2 text-sm leading-6 text-neutral-500">
              Explore our fragrances and add your favourites to begin your
              order.
            </p>
            <button
              className="inline-flex items-center justify-center text-sm font-bold text-white transition-colors rounded-full mt-7 min-h-12 bg-neutral-950 px-7 hover:bg-amber-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
              onClick={closeDrawer}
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
    </>,
    document.body,
  );
};

export default CartDrawer;
