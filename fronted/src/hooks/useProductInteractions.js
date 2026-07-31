import { useState } from "react";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";

const useProductInteractions = () => {
  const { addItem } = useCart();
  const { toggleWishlist, wishlistedProducts } = useWishlist();
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const addToCart = (product, quantity = 1) => {
    addItem(product, quantity);
    setIsQuickViewOpen(false);
  };

  const openQuickView = (product) => {
    setQuickViewProduct(product);
    setIsQuickViewOpen(true);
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
