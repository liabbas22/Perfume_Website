import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useCatalog } from "./CatalogContext";

const RECENTLY_VIEWED_STORAGE_KEY = "al-firdous-recently-viewed";
const MAX_RECENTLY_VIEWED_ITEMS = 12;
const RecentlyViewedContext = createContext(null);

const getProductKey = (product) => product?.slug || product?.id;

const getStoredProductKeys = () => {
  if (typeof window === "undefined") return [];

  try {
    const storedKeys = JSON.parse(
      window.localStorage.getItem(RECENTLY_VIEWED_STORAGE_KEY) || "[]",
    );

    return Array.isArray(storedKeys)
      ? storedKeys.filter((key) => typeof key === "string")
      : [];
  } catch {
    return [];
  }
};

export const RecentlyViewedProvider = ({ children }) => {
  const { products } = useCatalog();
  const [productKeys, setProductKeys] = useState(getStoredProductKeys);

  useEffect(() => {
    window.localStorage.setItem(
      RECENTLY_VIEWED_STORAGE_KEY,
      JSON.stringify(productKeys),
    );
  }, [productKeys]);

  const trackProduct = useCallback((product) => {
    const productKey = getProductKey(product);
    if (!productKey) return;

    setProductKeys((currentKeys) =>
      [productKey, ...currentKeys.filter((key) => key !== productKey)].slice(
        0,
        MAX_RECENTLY_VIEWED_ITEMS,
      ),
    );
  }, []);

  const recentlyViewedProducts = useMemo(
    () =>
      productKeys
        .map((key) =>
          products.find(
            (product) => product.slug === key || product.id === key,
          ),
        )
        .filter(Boolean),
    [productKeys, products],
  );

  const value = useMemo(
    () => ({
      recentlyViewedProducts,
      trackProduct,
    }),
    [recentlyViewedProducts, trackProduct],
  );

  return (
    <RecentlyViewedContext.Provider value={value}>
      {children}
    </RecentlyViewedContext.Provider>
  );
};

export const useRecentlyViewed = () => {
  const context = useContext(RecentlyViewedContext);

  if (!context) {
    throw new Error(
      "useRecentlyViewed must be used within a RecentlyViewedProvider",
    );
  }

  return context;
};
