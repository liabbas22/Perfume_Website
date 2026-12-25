import { useAuth } from "../context/AuthContext";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "react-router-dom";

import { leftDrawerVariants, overlayMotion } from "../animation/overlayMotion";
import StaticData from "../assets/assets";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { staticData } from "../data/staticdata";
import {
  BagIcon,
  HeartIcon,
  MenuIcon,
  SearchIcon,
  UserIcon,
  UserPlusIcon,
} from "../data/navbarIcons";
import { IoClose } from "react-icons/io5";
import SearchOverlay from "./search/SearchOverlay";

const navigationItems = staticData.navigation;

function CountBadge({ count = 0 }) {
  return (
    <span className="absolute -right-0.5 top-0 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-neutral-950 px-1 text-[9px] font-semibold leading-none text-white ring-2 ring-white">
      {count}
    </span>
  );
}

function IconButton({ label, children, className = "", count, onClick, to }) {
  const content = (
    <>
      {children}
      {count > 0 && <CountBadge count={count} />}
    </>
  );
  const sharedClassName = `relative inline-flex h-11 w-11 items-center justify-center rounded-full text-neutral-950 transition-colors duration-200 hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 ${className}`;

  if (to) {
    return (
      <Link
        aria-label={label}
        className={sharedClassName}
        onClick={onClick}
        to={to}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      aria-label={label}
      className={sharedClassName}
      onClick={onClick}
      type="button"
    >
      {content}
    </button>
  );
}

function BrandLogo() {
  return (
    <Link
      aria-label="Go to homepage"
      className="inline-flex h-16 w-28 items-center justify-center overflow-hidden rounded-sm xl:h-[82px] xl:w-36"
      to="/"
    >
      <img
        alt="Al Firdous Fragrances"
        className="h-[90px] w-auto max-w-none object-contain xl:h-[120px]"
        src={StaticData?.Logo}
      />
    </Link>
  );
}

function DesktopNavLink({ item }) {
  return (
    <Link
      className="relative whitespace-nowrap rounded-sm py-2 text-[13px] font-medium uppercase tracking-[0.055em] text-neutral-950
       after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:bg-current after:transition-[width] after:duration-300 after:ease-in-out hover:after:w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-4 focus-visible:after:w-full 2xl:text-[14px] 2xl:tracking-[0.065em]"
      to={item.href}
    >
      {item.label}
      {item.badge && (
        <span className="absolute -right-[-4px] -top-1 rounded-full bg-[#d71920] px-1.5 py-[2px] text-[8px] font-bold leading-none tracking-[0.08em] text-white">
          {item.badge}
        </span>
      )}
    </Link>
  );
}

function MobileNavLink({ item, onClick }) {
  return (
    <Link
      className="group flex items-center justify-between border-b border-neutral-200 py-4 text-[15px] font-medium uppercase tracking-[0.07em] text-neutral-950 transition-opacity hover:opacity-55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-950"
      onClick={onClick}
      to={item.href}
    >
      <span className="flex items-center gap-2.5">
        {item.label}
        {item.badge && (
          <span className="rounded-full bg-[#d71920] px-2 py-1 text-[9px] font-bold leading-none tracking-[0.08em] text-white">
            {item.badge}
          </span>
        )}
      </span>
      <span
        aria-hidden="true"
        className="text-lg transition-transform group-hover:translate-x-1"
      >
        →
      </span>
    </Link>
  );
}

function DrawerUtilityLink({ children, label, onClick, to }) {
  return (
    <Link
      className="group flex min-h-[58px] items-center gap-3.5 border-b border-neutral-200 px-1 text-[15px] font-medium tracking-[0.01em] text-neutral-800 transition-colors duration-200 hover:bg-neutral-50 hover:text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-950"
      onClick={onClick}
      to={to}
    >
      <span className="flex items-center justify-center w-10 h-10 transition-colors duration-200 border rounded-full shrink-0 border-neutral-300 text-neutral-700 group-hover:border-neutral-950 group-hover:bg-neutral-950 group-hover:text-white">
        {children}
      </span>
      <span>{label}</span>
    </Link>
  );
}

export default function Navbar() {
  const { user } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const { itemCount, openCart } = useCart();
  const { itemCount: wishlistCount } = useWishlist();

  useEffect(() => {
    if (!isMenuOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    const handleEscape = (event) => {
      if (event.key === "Escape") setIsMenuOpen(false);
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isMenuOpen]);

  const closeMenu = () => setIsMenuOpen(false);
  const closeSearch = useCallback(() => setIsSearchOpen(false), []);
  const openSearch = () => {
    setIsMenuOpen(false);
    setIsSearchOpen(true);
  };
  const handleOpenCart = () => {
    setIsMenuOpen(false);
    setIsSearchOpen(false);
    openCart();
  };

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-neutral-200/80 bg-white/95 text-neutral-950 backdrop-blur-md">
        {/* <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 xl:px-12"> */}
        <div className="px-4 mx-auto sm:px-6 lg:px-8">
          <div className="grid h-[76px] grid-cols-[1fr_auto_1fr] items-center xl:h-[90px]">
            <div className="hidden justify-self-start xl:block">
              <BrandLogo />
            </div>

            <div className="flex items-center justify-self-start xl:hidden">
              <button
                aria-controls="mobile-navigation"
                aria-expanded={isMenuOpen}
                aria-label={
                  isMenuOpen ? "Close navigation menu" : "Open navigation menu"
                }
                className="inline-flex items-center justify-center transition-colors rounded-full h-11 w-11 hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
                onClick={() => setIsMenuOpen((open) => !open)}
                type="button"
              >
                <MenuIcon open={isMenuOpen} />
              </button>
              <IconButton
                count={wishlistCount}
                label={`View wishlist with ${wishlistCount} ${
                  wishlistCount === 1 ? "item" : "items"
                }`}
                to="/wishlist"
              >
                <HeartIcon />
              </IconButton>
            </div>

            <div className="justify-self-center xl:hidden">
              <BrandLogo />
            </div>

            <nav aria-label="Primary navigation" className="hidden xl:block">
              <div className="flex items-center gap-5 2xl:gap-7">
                {navigationItems?.map((item) => (
                  <DesktopNavLink item={item} key={item?.label} />
                ))}
              </div>
            </nav>

            <div className="flex items-center justify-self-end xl:hidden">
              <IconButton label="Search" onClick={openSearch}>
                <SearchIcon />
              </IconButton>
              <IconButton
                count={itemCount}
                label={`View shopping cart with ${itemCount} ${
                  itemCount === 1 ? "item" : "items"
                }`}
                onClick={handleOpenCart}
              >
                <BagIcon />
              </IconButton>
            </div>

            <div className="hidden items-center justify-self-end gap-1.5 xl:flex">
              <Link
                className="relative mr-3 whitespace-nowrap rounded-sm py-2 text-[14px] font-medium tracking-[0.02em] text-neutral-950
                 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:bg-current after:transition-[width] after:duration-300
                  after:ease-in-out hover:after:w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 
                  focus-visible:ring-offset-4 focus-visible:after:w-full"
                to={user ? "/account/profile" : "/sign-in"}
              >
                {user ? "My account" : "Sign in"}
              </Link>
              <IconButton label="Search" onClick={openSearch}>
                <SearchIcon />
              </IconButton>
              <IconButton
                count={wishlistCount}
                label={`View wishlist with ${wishlistCount} ${
                  wishlistCount === 1 ? "item" : "items"
                }`}
                to="/wishlist"
              >
                <HeartIcon />
              </IconButton>
              <IconButton
                count={itemCount}
                label={`View shopping cart with ${itemCount} ${
                  itemCount === 1 ? "item" : "items"
                }`}
                onClick={handleOpenCart}
              >
                <BagIcon />
              </IconButton>
            </div>
          </div>
        </div>
      </header>

      <AnimatePresence initial={false}>
        {isMenuOpen && (
          <motion.div
            animate={{ opacity: 1 }}
            aria-hidden="true"
            className="fixed inset-0 z-40 overlay-close-cursor bg-black/30 xl:hidden"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            key="mobile-menu-backdrop"
            onClick={closeMenu}
            transition={overlayMotion.backdrop}
          />
        )}

        {isMenuOpen && (
          <motion.aside
            animate="open"
            aria-label="Mobile navigation"
            aria-modal="true"
            className="fixed bottom-0 left-0 top-0 z-[999] w-[min(88vw,390px)] bg-white shadow-2xl xl:hidden"
            exit="closed"
            id="mobile-navigation"
            initial="closed"
            key="mobile-menu-drawer"
            role="dialog"
            variants={leftDrawerVariants}
          >
            <div>
              <div className="flex items-center justify-between bg-black text-white px-6 sm:px-8 py-[23px] md:py-[13px]">
                <h3 className="text-xl">Menu</h3>
                <IoClose
                  onClick={closeMenu}
                  className="w-6 h-6 border-2 border-gray-900 rounded-full "
                ></IoClose>
              </div>
              <div className="flex flex-col h-full px-6 pt-3 pb-8 overflow-y-auto sm:px-8">
                <nav aria-label="Mobile primary navigation">
                  {navigationItems?.map((item) => (
                    <MobileNavLink
                      item={item}
                      key={item?.label}
                      onClick={closeMenu}
                    />
                  ))}
                </nav>

                <nav
                  aria-label="Account navigation"
                  className="absolute bottom-5 border-neutral-200"
                >
                  <DrawerUtilityLink
                    label={user ? "My account" : "Sign in"}
                    onClick={closeMenu}
                    to={user ? "/account/profile" : "/sign-in"}
                  >
                    <UserIcon className="h-[20px] w-[20px]" />
                  </DrawerUtilityLink>

                  <DrawerUtilityLink
                    label={user ? "My orders" : "Create an account"}
                    onClick={closeMenu}
                    to={user ? "/account/orders" : "/create-account"}
                  >
                    <UserPlusIcon className="h-[20px] w-[20px]" />
                  </DrawerUtilityLink>
                  <DrawerUtilityLink
                    label="Wishlist"
                    onClick={closeMenu}
                    to="/wishlist"
                  >
                    <HeartIcon className="h-[20px] w-[20px]" />
                  </DrawerUtilityLink>
                </nav>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <SearchOverlay isOpen={isSearchOpen} onClose={closeSearch} />
    </>
  );
}
