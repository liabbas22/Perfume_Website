import {
  FaFacebookF,
  FaInstagram,
  FaYoutube,
} from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";

export const staticData = {
  navigation: [
    { label: "Perfumes", href: "#perfumes" },
    { label: "Shop", href: "#shop", badge: "New" },
    { label: "Best Sellers", href: "#best-sellers" },
    { label: "New Arrivals", href: "#new-arrivals" },
    { label: "Bakhoor", href: "#bakhoor" },
    { label: "Oud Attar", href: "#oud-attar" },
  ],
};
export const shopLinks = [
  { label: "New arrivals", href: "#new-arrivals" },
  { label: "Pure attars", href: "#pure-attars" },
  { label: "Premium perfumes", href: "#new-arrivals" },
  { label: "Bakhoor", href: "#bakhoor" },
  { label: "Best sellers", href: "#best-sellers" },
];

export const customerLinks = [
  { label: "Contact us", href: "#visit-shop" },
  { label: "Customer reviews", href: "#customer-reviews" },
  { label: "Shipping policy", href: "/shipping-policy" },
  { label: "Privacy policy", href: "/privacy-policy" },
  { label: "Terms & conditions", href: "/terms-and-conditions" },
  { label: "Return & refund policy", href: "/return-refund-policy" },
];

export const socialLinks = [
  { label: "Facebook", href: "https://www.facebook.com", icon: FaFacebookF },
  { label: "Instagram", href: "https://www.instagram.com", icon: FaInstagram },
  { label: "YouTube", href: "https://www.youtube.com", icon: FaYoutube },
  { label: "X", href: "https://x.com", icon: FaXTwitter },
];
export const STORE_ADDRESS =
  "BF3-01 First Floor Northern Ext. Commercial, Gate No 1, Bahria Orchard, Raiwind Road, Lahore.";

export const STORE_MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  STORE_ADDRESS,
)}`;

