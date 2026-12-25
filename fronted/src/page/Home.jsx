import { useCatalog } from "../context/CatalogContext";
import CatalogStatus from "../component/catalog/CatalogStatus";
import { useCallback, useState } from "react";
import Collections from "../component/Collections";
import CustomersReviews from "../component/CustomersReviews";
import Features from "../component/Features";
import HeroSection from "../component/HeroSection";
import NewArrivalCollection from "../component/NewArrivalCollection";
import NewArrivals from "../component/NewArrivals";
import NewPerfume from "../component/NewPerfume";
import ProductQuickView from "../component/ProductQuickView";
import PureAttarCollection from "../component/PureAttarCollection";
import VisitShop from "../component/VisitShop";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";

const Home = () => {
  const { loading, error, retry } = useCatalog();
  const { addItem } = useCart();
  const { toggleWishlist, wishlistedProducts } = useWishlist();
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const openQuickView = useCallback((product) => {
    setQuickViewProduct(product);
    setIsQuickViewOpen(true);
  }, []);

  const closeQuickView = useCallback(() => {
    setIsQuickViewOpen(false);
  }, []);

  const clearQuickViewProduct = useCallback(() => {
    setQuickViewProduct(null);
  }, []);

  return (
    <main id="main-content">
      <HeroSection />
      <Features />
      <Collections />
      <CatalogStatus loading={loading} error={error} onRetry={retry} />
      <NewArrivalCollection
        onAddToCart={addItem}
        onAddToWishlist={toggleWishlist}
        onQuickView={openQuickView}
      />
      <PureAttarCollection
        onAddToCart={addItem}
        onAddToWishlist={toggleWishlist}
        onQuickView={openQuickView}
      />
      <NewPerfume />
      <NewArrivals
        onAddToCart={addItem}
        onAddToWishlist={toggleWishlist}
        onQuickView={openQuickView}
      />
      <CustomersReviews/>
      <VisitShop/>
      <ProductQuickView
        isOpen={isQuickViewOpen}
        isWishlisted={wishlistedProducts.has(quickViewProduct?.slug)}
        onAfterClose={clearQuickViewProduct}
        onAddToCart={addItem}
        onAddToWishlist={toggleWishlist}
        onClose={closeQuickView}
        product={quickViewProduct}
      />
    </main>
  );
};

export default Home;
