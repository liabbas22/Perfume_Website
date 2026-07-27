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

const Home = () => {
  const { addItem } = useCart();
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
      <NewArrivalCollection
        onAddToCart={addItem}
        onQuickView={openQuickView}
      />
      <PureAttarCollection
        onAddToCart={addItem}
        onQuickView={openQuickView}
      />
      <NewPerfume />
      <NewArrivals onAddToCart={addItem} onQuickView={openQuickView} />
      <CustomersReviews/>
      <VisitShop/>
      <ProductQuickView
        isOpen={isQuickViewOpen}
        onAfterClose={clearQuickViewProduct}
        onAddToCart={addItem}
        onClose={closeQuickView}
        product={quickViewProduct}
      />
    </main>
  );
};

export default Home;
