import { useState } from "react";
import { useCart } from "../context/CartContext";

const useProductInteractions = () => {
  const { addItem } = useCart();
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [wishlistedProducts, setWishlistedProducts] = useState(() => new Set());

  const addToCart = (product, quantity = 1) => {
    addItem(product, quantity);
    setIsQuickViewOpen(false);
  };

  const openQuickView = (product) => {
    setQuickViewProduct(product);
    setIsQuickViewOpen(true);
  };

  const toggleWishlist = (product) => {
    setWishlistedProducts((currentProducts) => {
      const nextProducts = new Set(currentProducts);

      if (nextProducts.has(product.slug)) {
        nextProducts.delete(product.slug);
      } else {
        nextProducts.add(product.slug);
      }

      return nextProducts;
    });
  };

  return {
    addToCart,
    clearQuickView: () => setQuickViewProduct(null),
    closeQuickView: () => setIsQuickViewOpen(false),
    isQuickViewOpen,
    openQuickView,
    quickViewProduct,
    toggleWishlist,
    wishlistedProducts,
  };
};

export default useProductInteractions;
