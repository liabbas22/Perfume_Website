import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { WISHLIST_STORAGE_KEY } from "../data/wishlist/wishlistData";
import { useCatalog } from "./CatalogContext";
const defaultWishlistSlugs = [];

const WishlistContext = createContext(null);

const getProductKey = (product) => product?.slug || product?.id;

const getStoredWishlist = () => {
  if (typeof window === "undefined") return defaultWishlistSlugs;

  try {
    const storedWishlist = window.localStorage.getItem(WISHLIST_STORAGE_KEY);

    if (storedWishlist === null) return defaultWishlistSlugs;

    const parsedWishlist = JSON.parse(storedWishlist);
    return Array.isArray(parsedWishlist)
      ? parsedWishlist
      : defaultWishlistSlugs;
  } catch {
    return defaultWishlistSlugs;
  }
};

export const WishlistProvider = ({ children }) => {
  const { products } = useCatalog();
  const [wishlistSlugs, setWishlistSlugs] = useState(getStoredWishlist);

  useEffect(() => {
    window.localStorage.setItem(
      WISHLIST_STORAGE_KEY,
      JSON.stringify(wishlistSlugs),
    );
  }, [wishlistSlugs]);

  const toggleWishlist = useCallback((product, requestedState) => {
    const productKey = getProductKey(product);
    if (!productKey) return;

    setWishlistSlugs((currentSlugs) => {
      const isCurrentlySaved = currentSlugs.includes(productKey);
      const shouldSave =
        typeof requestedState === "boolean"
          ? requestedState
          : !isCurrentlySaved;

      if (shouldSave === isCurrentlySaved) return currentSlugs;

      return shouldSave
        ? [productKey, ...currentSlugs]
        : currentSlugs.filter((slug) => slug !== productKey);
    });
  }, []);

  const clearWishlist = useCallback(() => setWishlistSlugs([]), []);

  const wishlistedProducts = useMemo(
    () => new Set(wishlistSlugs),
    [wishlistSlugs],
  );

  const items = useMemo(
    () =>
      wishlistSlugs
        .map((slug) => products.find((product) => product.slug === slug))
        .filter(Boolean),
    [wishlistSlugs, products],
  );

  const value = useMemo(
    () => ({
      clearWishlist,
      itemCount: items.length,
      items,
      toggleWishlist,
      wishlistedProducts,
    }),
    [clearWishlist, items, toggleWishlist, wishlistedProducts],
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);

  if (!context) {
    throw new Error("useWishlist must be used inside WishlistProvider.");
  }

  return context;
};
