import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useCatalog } from "./CatalogContext";
import { useAuth } from "./AuthContext";
import { cartKey, cartLine, reconcileCart } from "../utils/cartLines";
import {
  cartFingerprint,
  cleanIntents,
  mergeGuestCart,
} from "../utils/checkoutState";

const CartContext = createContext(null);
const storageKey = (owner) =>
  owner === "guest" ? "al-firdous-cart-v2" : `perfume-cart-v4:${owner}`;
const load = (owner) => {
  try {
    return cleanIntents(
      JSON.parse(localStorage.getItem(storageKey(owner)) || "[]"),
    );
  } catch {
    return [];
  }
};
const persist = (owner, intents) => {
  try {
    localStorage.setItem(storageKey(owner), JSON.stringify(intents));
    return true;
  } catch {
    return false;
  }
};
export function CartProvider({ children }) {
  const { user, status } = useAuth();
  const { products, loading: catalogLoading, error } = useCatalog();
  const [basket, setBasket] = useState(() => ({
    owner: "guest",
    intents: load("guest"),
  }));
  const basketRef = useRef(basket);
  basketRef.current = basket;
  const [isCartOpen, setIsCartOpen] = useState(false);
  const owner = user?.id || "guest";
  const ready =
    ["authenticated", "anonymous"].includes(status) && basket.owner === owner;
  const commit = useCallback((next) => {
    basketRef.current = next;
    persist(next.owner, next.intents);
    setBasket(next);
  }, []);
  useEffect(() => {
    if (
      !["authenticated", "anonymous"].includes(status) ||
      basketRef.current.owner === owner
    )
      return;
    const current = basketRef.current;
    const intents =
      owner !== "guest" && current.owner === "guest"
        ? mergeGuestCart(load(owner), current.intents)
        : load(owner);
    const transferred = persist(owner, intents);
    if (owner !== "guest" && current.owner === "guest" && transferred)
      persist("guest", []);
    basketRef.current = { owner, intents };
    setBasket(basketRef.current);
  }, [owner, status]);
  useEffect(() => {
    const changed = (event) => {
      if (
        event.storageArea !== localStorage ||
        (event.key !== null &&
          event.key !== storageKey(basketRef.current.owner))
      )
        return;
      const next = {
        owner: basketRef.current.owner,
        intents: load(basketRef.current.owner),
      };
      basketRef.current = next;
      setBasket(next);
    };
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);
  const change = useCallback(
    (fn) => {
      if (!ready || basketRef.current.owner !== owner) return false;
      const current = basketRef.current;
      commit({ ...current, intents: cleanIntents(fn(current.intents)) });
      return true;
    },
    [ready, owner, commit],
  );
  const intents = useMemo(
    () => (ready ? basket.intents : []),
    [ready, basket.intents],
  );
  const items = useMemo(
    () => reconcileCart(intents, products),
    [intents, products],
  );
  const issues = useMemo(
    () =>
      catalogLoading || error
        ? []
        : intents.filter((intent) => {
            const display = items.find(
              (item) =>
                item.itemKey === cartKey(intent.productId, intent.variantId),
            );
            return !display || display.quantity !== intent.quantity;
          }),
    [intents, items, catalogLoading, error],
  );
  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);
  const addItem = useCallback(
    (selected, quantity = 1) => {
      const product = products.find((entry) => entry.id === selected?.id);
      if (!product || !ready) return false;
      const variantId =
        selected.selectedVariantId || product.selectedVariantId || null;
      const existing = basketRef.current.intents.find(
        (row) =>
          cartKey(row.productId, row.variantId) ===
          cartKey(product.id, variantId),
      );
      const line = cartLine(
        product,
        variantId,
        (existing?.quantity || 0) + Number(quantity),
      );
      if (!line) return false;
      change((current) => [
        ...current.filter(
          (row) => cartKey(row.productId, row.variantId) !== line.itemKey,
        ),
        { productId: product.id, variantId, quantity: line.quantity },
      ]);
      setIsCartOpen(true);
      return true;
    },
    [products, ready, change],
  );
  const removeItem = useCallback(
    (key) =>
      change((current) =>
        current.filter((row) => cartKey(row.productId, row.variantId) !== key),
      ),
    [change],
  );
  const updateQuantity = useCallback(
    (key, quantity) => {
      if (
        !Number.isSafeInteger(Number(quantity)) ||
        Number(quantity) < 1 ||
        Number(quantity) > 99
      )
        return;
      change((current) =>
        current.map((row) =>
          cartKey(row.productId, row.variantId) === key
            ? { ...row, quantity: Number(quantity) }
            : row,
        ),
      );
    },
    [change],
  );
  const replaceItemOptions = useCallback(
    (key, configurations) => {
      const source = basketRef.current.intents.find(
        (row) => cartKey(row.productId, row.variantId) === key,
      );
      const product = products.find((entry) => entry.id === source?.productId);
      if (!product || !configurations.length) return;
      const replacements = configurations.map((row) => {
        const variantId =
          product.variants.find((v) => v.label === row.selectedSize)?.id ||
          null;
        return cartLine(product, variantId, row.quantity);
      });
      if (replacements.some((row) => !row)) return;
      change((current) => [
        ...current.filter(
          (row) => cartKey(row.productId, row.variantId) !== key,
        ),
        ...replacements.map(({ productId, variantId, quantity }) => ({
          productId,
          variantId,
          quantity,
        })),
      ]);
    },
    [products, change],
  );
  const restoreIfEmpty = useCallback(
    (saved, requestOwner) => {
      if (
        basketRef.current.owner !== requestOwner ||
        basketRef.current.intents.length ||
        load(requestOwner).length
      )
        return;
      commit({ owner: requestOwner, intents: cleanIntents(saved) });
    },
    [commit],
  );
  const clearIfUnchanged = useCallback(
    (snapshot, requestOwner) => {
      if (basketRef.current.owner !== requestOwner) return false;
      // Read storage again: a newer cart in another tab must not be erased.
      let current = basketRef.current.intents;
      try {
        const raw = localStorage.getItem(storageKey(requestOwner));
        if (raw !== null) current = cleanIntents(JSON.parse(raw));
      } catch {
        /* Use in-memory basket. */
      }
      if (cartFingerprint(current) !== cartFingerprint(snapshot)) return false;
      commit({ owner: requestOwner, intents: [] });
      return true;
    },
    [commit],
  );
  const value = useMemo(
    () => ({
      intents,
      items,
      issues,
      ready,
      addItem,
      removeItem,
      updateQuantity,
      replaceItemOptions,
      restoreIfEmpty,
      clearIfUnchanged,
      openCart,
      closeCart,
      isCartOpen,
      loading: catalogLoading || !ready,
      error,
      itemCount: intents.reduce((sum, row) => sum + row.quantity, 0),
      subtotal: items.reduce((sum, row) => sum + row.price * row.quantity, 0),
    }),
    [
      intents,
      items,
      issues,
      ready,
      addItem,
      removeItem,
      updateQuantity,
      replaceItemOptions,
      restoreIfEmpty,
      clearIfUnchanged,
      openCart,
      closeCart,
      isCartOpen,
      catalogLoading,
      error,
    ],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart requires CartProvider");
  return context;
}
