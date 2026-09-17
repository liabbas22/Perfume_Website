import { useMemo } from "react";
import { useLocation } from "react-router-dom";

const collectionOrigins = {
  "/bakhoor": { label: "Bakhoor", pathname: "/bakhoor" },
  "/bakhoor/bakhoor-wood": {
    label: "Bakhoor Wood",
    pathname: "/bakhoor/bakhoor-wood",
  },
  "/bakhoor/electric-bakhoor-burner": {
    label: "Electric Bakhoor Burner",
    pathname: "/bakhoor/electric-bakhoor-burner",
  },
  "/bakhoor/non-electric-bakhoor-burner": {
    label: "Non-Electric Bakhoor Burner",
    pathname: "/bakhoor/non-electric-bakhoor-burner",
  },
  "/best-sellers": {
    label: "Best Sellers",
    pathname: "/best-sellers",
  },
  "/new-arrivals": {
    label: "New Arrivals",
    pathname: "/new-arrivals",
  },
  "/oud-attar": { label: "Oud Attar", pathname: "/oud-attar" },
  "/perfumes": { label: "Perfumes", pathname: "/perfumes" },
  "/products": { label: "Products", pathname: "/products" },
};

const defaultOrigin = collectionOrigins["/products"];

const isValidOrigin = (origin) =>
  typeof origin?.label === "string" &&
  typeof origin?.pathname === "string";

const useProductOrigin = () => {
  const location = useLocation();

  return useMemo(() => {
    const inheritedOrigin = location.state?.productOrigin;

    if (
      location.pathname.startsWith("/products/") &&
      isValidOrigin(inheritedOrigin)
    ) {
      return inheritedOrigin;
    }

    if (location?.pathname === "/") {
      return { label: "Home", pathname: "/" };
    }

    return collectionOrigins[location.pathname] || defaultOrigin;
  }, [location.pathname, location.state]);
};

export default useProductOrigin;
