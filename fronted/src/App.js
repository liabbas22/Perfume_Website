import { BrowserRouter, Route, Routes } from "react-router-dom";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import AnnouncementBar from "./component/AnnouncementBar";
import CartDrawer from "./component/CartDrawer";
import Navbar from "./component/Navbar";
import Footer from "./component/Footer";
import { CartProvider } from "./context/CartContext";
import Home from "./page/Home.jsx";
import ProductDetails from "./page/ProductDetails";

function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <AnnouncementBar />
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/products/:slug" element={<ProductDetails />} />
        </Routes>
        <Footer />
        <CartDrawer />
      </BrowserRouter>
    </CartProvider>
  );
}
export default App;
