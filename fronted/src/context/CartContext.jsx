import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const CART_STORAGE_KEY = "al-firdous-cart";
const CartContext = createContext(null);

const getStoredCart = () => {
  if (typeof window === "undefined") return [];

  try {
    const storedCart = JSON.parse(
      window.localStorage.getItem(CART_STORAGE_KEY) || "[]",
    );

    return Array.isArray(storedCart) ? storedCart : [];
  } catch {
    return [];
  }
};

const getCartItemKey = (product, selectedSize) =>
  `${product.slug || product.id}::${selectedSize || product.size || "standard"}`;

const getCartItemBaseKey = (product, selectedSize) =>
  `${product.slug || product.id}::${selectedSize || product.size || "standard"}`;

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(getStoredCart);
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const addItem = useCallback((product, quantity = 1) => {
    if (!product?.id && !product?.slug) return;

    const selectedSize =
      product.selectedSize || product.size || "Standard";
    const itemKey = getCartItemKey(product, selectedSize);
    const baseKey = getCartItemBaseKey(product, selectedSize);
    const safeQuantity = Math.max(1, Number(quantity) || 1);

    setItems((currentItems) => {
      const existingItem = currentItems.find(
        (item) =>
          item.baseKey === baseKey ||
          (!item.baseKey && item.itemKey === itemKey),
      );

      if (existingItem) {
        return currentItems.map((item) =>
          item.itemKey === existingItem.itemKey
            ? {
                ...item,
                quantity: Math.min(99, item.quantity + safeQuantity),
              }
            : item,
        );
      }

      return [
        ...currentItems,
        {
          id: product.id || product.slug,
          availableSizes: product.availableSizes || [selectedSize],
          baseKey,
          category: product.category || product.categoryId || "",
          image: product.image || product.gallery?.[0]?.src,
          imageAlt: product.imageAlt || product.name,
          itemKey,
          name: product.name,
          price: Number(product.price) || 0,
          productPath:
            product.productPath ||
            `/products/${product.slug || product.id}`,
          quantity: safeQuantity,
          selectedSize,
          slug: product.slug || product.id,
        },
      ];
    });
    setIsCartOpen(true);
  }, []);

  const removeItem = useCallback((itemKey) => {
    setItems((currentItems) =>
      currentItems.filter((item) => item.itemKey !== itemKey),
    );
  }, []);

  const updateQuantity = useCallback((itemKey, quantity) => {
    setItems((currentItems) =>
      currentItems.map((item) =>
        item.itemKey === itemKey
          ? {
              ...item,
              quantity: Math.min(99, Math.max(1, Number(quantity) || 1)),
            }
          : item,
      ),
    );
  }, []);

  const replaceItemOptions = useCallback((itemKey, configurations) => {
    setItems((currentItems) => {
      const sourceIndex = currentItems.findIndex(
        (item) => item.itemKey === itemKey,
      );
      const sourceItem = currentItems[sourceIndex];

      if (!sourceItem || !configurations.length) return currentItems;

      const uniqueSuffix = Date.now();
      const replacementItems = configurations.map(
        ({ quantity, selectedSize }, index) => {
          const normalizedSize =
            selectedSize || sourceItem.selectedSize || "Standard";
          const baseKey = `${sourceItem.slug}::${normalizedSize}`;

          return {
            ...sourceItem,
            baseKey,
            itemKey: `${baseKey}::option-${uniqueSuffix}-${index}`,
            quantity: Math.min(99, Math.max(1, Number(quantity) || 1)),
            selectedSize: normalizedSize,
          };
        },
      );
      const nextItems = [...currentItems];

      nextItems.splice(sourceIndex, 1, ...replacementItems);
      return nextItems;
    });
  }, []);

  const itemCount = useMemo(
    () => items.reduce((total, item) => total + item.quantity, 0),
    [items],
  );
  const subtotal = useMemo(
    () =>
      items.reduce(
        (total, item) => total + item.price * item.quantity,
        0,
      ),
    [items],
  );

  const value = useMemo(
    () => ({
      addItem,
      closeCart,
      isCartOpen,
      itemCount,
      items,
      openCart,
      removeItem,
      replaceItemOptions,
      subtotal,
      updateQuantity,
    }),
    [
      addItem,
      closeCart,
      isCartOpen,
      itemCount,
      items,
      openCart,
      removeItem,
      replaceItemOptions,
      subtotal,
      updateQuantity,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider.");
  }

  return context;
};
