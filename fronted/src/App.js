import { BrowserRouter, Route, Routes } from "react-router-dom";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import AnnouncementBar from "./component/AnnouncementBar";
import CartDrawer from "./component/CartDrawer";
import Navbar from "./component/Navbar";
import Footer from "./component/Footer";
import { CartProvider } from "./context/CartContext";
import { RecentlyViewedProvider } from "./context/RecentlyViewedContext";
import Bakhoor from "./page/Bakhoor";
import Home from "./page/Home.jsx";
import ProductDetails from "./page/ProductDetails";
import Products from "./page/Products";

function App() {
  return (
    <CartProvider>
      <RecentlyViewedProvider>
        <BrowserRouter>
          <AnnouncementBar />
          <Navbar />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route
              path="/best-sellers"
              element={<Products collectionKey="best-sellers" />}
            />
            <Route
              path="/new-arrivals"
              element={<Products collectionKey="new-arrivals" />}
            />
            <Route path="/bakhoor" element={<Bakhoor />} />
            <Route
              path="/bakhoor/electric-bakhoor-burner"
              element={<Products collectionKey="electric-bakhoor-burner" />}
            />
            <Route
              path="/bakhoor/non-electric-bakhoor-burner"
              element={<Products collectionKey="non-electric-bakhoor-burner" />}
            />
            <Route
              path="/bakhoor/bakhoor-wood"
              element={<Products collectionKey="bakhoor-wood" />}
            />
            <Route
              path="/oud-attar"
              element={<Products collectionKey="oud-attar" />}
            />
            <Route
              path="/perfumes"
              element={<Products collectionKey="perfumes" />}
            />
            <Route
              path="/products"
              element={<Products collectionKey="shop" />}
            />
            <Route path="/products/:slug" element={<ProductDetails />} />
          </Routes>
          <Footer />
          <CartDrawer />
        </BrowserRouter>
      </RecentlyViewedProvider>
    </CartProvider>
  );
}
export default App;
