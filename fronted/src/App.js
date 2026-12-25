import OrderTracking from "./page/account/OrderTracking";
import ForgotPassword from "./page/account/ForgotPassword";
import ResetPassword from "./page/account/ResetPassword";
import VerifyEmail from "./page/account/VerifyEmail";
import { AuthProvider } from "./context/AuthContext";
import { Navigate } from "react-router-dom";
import Checkout from "./page/Checkout";
import OrderDetail from "./page/account/OrderDetail";
import Addresses from "./page/account/Addresses";
import "./commerce.css";
import { CatalogProvider } from "./context/CatalogContext";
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
import { WishlistProvider } from "./context/WishlistContext";
import Bakhoor from "./page/Bakhoor";
import Home from "./page/Home.jsx";
import ProductDetails from "./page/ProductDetails";
import Products from "./page/Products";
import Wishlist from "./page/Wishlist";
import VerifyCode from "./page/account/VerifyCode.jsx";
import SignIn from "./page/account/SignIn.jsx";
import Orders from "./page/account/Orders.jsx";
import Profile from "./page/account/Profile.jsx";
import ProtectedRoute from "./component/account/ProtectedRoute";
import AccountLayout from "./component/account/AccountLayout";

function App() {
  return (
    <AuthProvider>
      <CatalogProvider>
        <CartProvider>
          <WishlistProvider>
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
                    element={
                      <Products collectionKey="electric-bakhoor-burner" />
                    }
                  />
                  <Route
                    path="/bakhoor/non-electric-bakhoor-burner"
                    element={
                      <Products collectionKey="non-electric-bakhoor-burner" />
                    }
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
                  <Route path="/wishlist" element={<Wishlist />} />
                  {/* Public account routes */}
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/verify-email" element={<VerifyEmail />} />
                  <Route path="/sign-in" element={<SignIn />} />
                  <Route
                    path="/signin"
                    element={<Navigate to="/sign-in" replace />}
                  />
                  <Route path="/create-account" element={<SignIn register />} />
                  <Route
                    path="/checkout"
                    element={
                      <ProtectedRoute>
                        <Checkout />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/order-confirmation/:id"
                    element={
                      <ProtectedRoute>
                        <OrderDetail confirmation />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/verify-code" element={<VerifyCode />} />

                  {/* Protected account routes */}
                  <Route
                    path="/account"
                    element={
                      <ProtectedRoute>
                        <AccountLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<Navigate to="orders" replace />} />
                    <Route path="orders" element={<Orders />} />
                    <Route path="orders/:id" element={<OrderDetail />} />
                    <Route
                      path="orders/:id/tracking"
                      element={<OrderTracking />}
                    />
                    <Route path="addresses" element={<Addresses />} />
                    <Route path="profile" element={<Profile />} />
                  </Route>
                  <Route
                    path="*"
                    element={
                      <main className="commerce">
                        <h1>Page not found</h1>
                        <a href="/products">Explore fragrances</a>
                      </main>
                    }
                  />
                </Routes>
                <Footer />
                <CartDrawer />
              </BrowserRouter>
            </RecentlyViewedProvider>
          </WishlistProvider>
        </CartProvider>
      </CatalogProvider>
    </AuthProvider>
  );
}
export default App;
