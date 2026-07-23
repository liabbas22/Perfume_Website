import { useId, useState } from "react";
import {
  FiArrowUpRight,
  FiChevronDown,
  FiMapPin,
  FiPhone,
} from "react-icons/fi";
import {
  FaFacebookF,
  FaInstagram,
  FaWhatsapp,
  FaYoutube,
} from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";

const STORE_ADDRESS =
  "BF3-01 First Floor Northern Ext. Commercial, Gate No 1, Bahria Orchard, Raiwind Road, Lahore.";

const STORE_MAP_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  STORE_ADDRESS,
)}`;

const shopLinks = [
  { label: "New arrivals", href: "#new-arrivals" },
  { label: "Pure attars", href: "#pure-attars" },
  { label: "Premium perfumes", href: "#new-arrivals" },
  { label: "Bakhoor", href: "#bakhoor" },
  { label: "Best sellers", href: "#best-sellers" },
];

const customerLinks = [
  { label: "Contact us", href: "#visit-shop" },
  { label: "Customer reviews", href: "#customer-reviews" },
  { label: "Shipping policy", href: "/shipping-policy" },
  { label: "Privacy policy", href: "/privacy-policy" },
  { label: "Terms & conditions", href: "/terms-and-conditions" },
  { label: "Return & refund policy", href: "/return-refund-policy" },
];

const socialLinks = [
  { label: "Facebook", href: "https://www.facebook.com", icon: FaFacebookF },
  { label: "Instagram", href: "https://www.instagram.com", icon: FaInstagram },
  { label: "YouTube", href: "https://www.youtube.com", icon: FaYoutube },
  { label: "X", href: "https://x.com", icon: FaXTwitter },
];

function FooterLink({ href, label }) {
  return (
    <a
      className="group inline-flex w-fit items-center gap-1.5 text-sm leading-6 text-white/70 transition-colors duration-300 hover:text-[#d8b878] focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b878] focus-visible:ring-offset-4 focus-visible:ring-offset-[#151513]"
      href={href}
    >
      <span>{label}</span>
      <FiArrowUpRight
        aria-hidden="true"
        className="h-3.5 w-3.5 -translate-x-1 translate-y-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100"
      />
    </a>
  );
}

function LinkList({ items }) {
  return (
    <ul className="mt-5 space-y-2.5">
      {items.map((item) => (
        <li key={item.label}>
          <FooterLink {...item} />
        </li>
      ))}
    </ul>
  );
}

function SectionHeading({ children }) {
  return (
    <h2 className="text-sm font-semibold uppercase tracking-[0.15em] text-white">
      {children}
    </h2>
  );
}

function MobileAccordion({ defaultOpen = false, items, title }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const contentId = useId();

  return (
    <div className="border-b border-white/15">
      <button
        aria-controls={contentId}
        aria-expanded={isOpen}
        className="flex min-h-14 w-full items-center justify-between gap-4 py-3 text-left text-sm font-semibold uppercase tracking-[0.13em] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#d8b878]"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        <span>{title}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.04]">
          <FiChevronDown
            aria-hidden="true"
            className={`h-4 w-4 transition-transform duration-300 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </span>
      </button>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
        id={contentId}
      >
        <div className="overflow-hidden">
          <ul className="pt-1 pb-6 space-y-3">
            {items.map((item) => (
              <li key={item.label}>
                <FooterLink {...item} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function SocialLinks() {
  return (
    <div>
      <SectionHeading>Follow us</SectionHeading>
      <ul className="mt-5 flex flex-wrap gap-2.5">
        {socialLinks.map(({ href, icon: Icon, label }) => (
          <li key={label}>
            <a
              aria-label={`Follow Al Firdous Fragrances on ${label}`}
              className="group flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white transition-[background-color,border-color,color,transform] duration-300 hover:-translate-y-1 hover:border-[#d8b878] hover:bg-[#d8b878] hover:text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b878] focus-visible:ring-offset-4 focus-visible:ring-offset-[#151513]"
              href={href}
              rel="noreferrer"
              target="_blank"
            >
              <Icon aria-hidden="true" className="h-[17px] w-[17px]" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();

    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      setMessage("Please enter your email address.");
      return;
    }

    const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);
    if (!isValidEmail) {
      setMessage("Please enter a valid email address.");
      return;
    }

    setEmail("");
    setMessage("Thank you. You are on our fragrance list.");
  };

  return (
    <div>
      <SectionHeading>Member's benefit</SectionHeading>
      <p className="max-w-md mt-4 text-sm leading-6 text-white/65">
        Join our private list for new launches, scent stories and members-only
        offers.
      </p>

      <form className="mt-5" noValidate onSubmit={handleSubmit}>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <label className="sr-only" htmlFor="footer-email">
            Email address
          </label>
          <input
            autoComplete="email"
            className="h-13 min-w-0 flex-1 rounded-full border border-white/15 bg-white px-5 py-3.5 text-sm text-neutral-950 outline-none transition-shadow placeholder:text-neutral-500 focus:ring-4 focus:ring-[#d8b878]/25"
            id="footer-email"
            inputMode="email"
            onChange={(event) => {
              setEmail(event.target.value);
              if (message) setMessage("");
            }}
            placeholder="Enter your email address"
            required
            type="email"
            value={email}
          />
          <button
            className="group inline-flex h-[50px] shrink-0 items-center justify-center gap-2 rounded-full border border-[#d8b878] bg-[#d8b878] px-6 text-xs font-bold uppercase tracking-[0.12em] text-neutral-950 transition-[background-color,color,transform] duration-300 hover:bg-transparent hover:text-[#efd59e] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b878] focus-visible:ring-offset-4 focus-visible:ring-offset-[#151513]"
            type="submit"
          >
            Join now
            <FiArrowUpRight
              aria-hidden="true"
              className="w-4 h-4 transition-transform duration-300 group-hover:rotate-45"
            />
          </button>
        </div>

        <p
          aria-live="polite"
          className={`mt-3 min-h-5 text-xs ${
            message.startsWith("Thank") ? "text-[#efd59e]" : "text-red-300"
          }`}
          role="status"
        >
          {message}
        </p>
      </form>
    </div>
  );
}

function ContactDetails() {
  return (
    <div>
      <a
        aria-label="Al Firdous Fragrances homepage"
        className="group inline-flex items-center gap-3 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b878] focus-visible:ring-offset-4 focus-visible:ring-offset-[#151513]"
        href="/"
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#d8b878]/45 bg-[#d8b878]/10 font-luxury text-2xl font-semibold italic text-[#efd59e] transition-colors duration-300 group-hover:bg-[#d8b878] group-hover:text-neutral-950">
          AF
        </span>
        <span>
          <span className="block text-2xl font-semibold leading-none text-white font-luxury">
            Al Firdous
          </span>
          <span className="mt-1 block text-[9px] font-semibold uppercase tracking-[0.28em] text-[#d8b878]">
            Fragrances
          </span>
        </span>
      </a>

      <div className="mt-7">
        <SectionHeading>Visit our store</SectionHeading>
        <address className="mt-5 not-italic">
          <a
            className="group flex max-w-sm items-start gap-3 text-sm leading-6 text-white/70 transition-colors hover:text-white focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b878] focus-visible:ring-offset-4 focus-visible:ring-offset-[#151513]"
            href={STORE_MAP_URL}
            rel="noreferrer"
            target="_blank"
          >
            <FiMapPin
              aria-hidden="true"
              className="mt-1 h-[18px] w-[18px] shrink-0 text-[#d8b878]"
            />
            <span>{STORE_ADDRESS}</span>
          </a>

          <a
            className="mt-4 flex w-fit items-center gap-3 text-sm font-medium text-white transition-colors hover:text-[#efd59e] focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d8b878] focus-visible:ring-offset-4 focus-visible:ring-offset-[#151513]"
            href="tel:+923234706471"
          >
            <FiPhone
              aria-hidden="true"
              className="h-[18px] w-[18px] text-[#d8b878]"
            />
            <span>0323-4706471</span>
          </a>
        </address>
      </div>
    </div>
  );
}

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden bg-[#151513] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-6 top-4 hidden select-none font-luxury text-[18rem] font-semibold leading-none text-white/[0.018] lg:block"
      >
        AF
      </div>

      <div className="h-px bg-gradient-to-r from-transparent via-[#d8b878]/80 to-transparent" />

      <div className="relative mx-auto max-w-[90rem] px-5 py-14 sm:px-8 sm:py-16 lg:px-10 lg:py-20 xl:px-12">
        <div className="grid gap-10 md:grid-cols-3 md:gap-x-8 md:gap-y-12 xl:grid-cols-[1.2fr_0.7fr_0.9fr_1.25fr] xl:gap-x-14">
          <ContactDetails />

          <nav
            aria-label="Mobile footer navigation"
            className="border-t border-white/15 md:hidden"
          >
            <MobileAccordion items={shopLinks} title="Shop by" />
            <MobileAccordion
              defaultOpen
              items={customerLinks}
              title="Customer service"
            />
          </nav>

          <nav
            aria-label="Footer shop navigation"
            className="hidden md:block"
          >
            <SectionHeading>Shop by</SectionHeading>
            <LinkList items={shopLinks} />
          </nav>

          <nav
            aria-label="Footer customer service navigation"
            className="hidden md:block"
          >
            <SectionHeading>Customer service</SectionHeading>
            <LinkList items={customerLinks} />
          </nav>

          <div className="space-y-10 md:col-span-3 md:grid md:grid-cols-[0.75fr_1.25fr] md:gap-12 md:space-y-0 xl:col-span-1 xl:block xl:space-y-10">
            <SocialLinks />
            <NewsletterForm />
          </div>
        </div>
      </div>

      <div className="bg-white border-t border-white/10">
        <div className="mx-auto flex justify-center items-center max-w-[90rem] flex-col gap-3 px-5 py-5 
        text-sm font-medium text-gray-900 sm:px-8 lg:px-10 xl:px-12">
          <p>
            &copy; {currentYear} Al Firdous Fragrances. All rights reserved.
          </p>
          {/* <p className="text-gray-900">
            Crafted for those who leave a lasting impression.
          </p> */}
        </div>
      </div>

      <a
        aria-label="Chat with Al Firdous Fragrances on WhatsApp"
        className="group fixed bottom-8 right-2 z-40 flex h-14 w-14 items-center justify-center 
        rounded-full bg-[#25D366] text-white shadow-[0_14px_35px_rgba(0,0,0,0.28)] transition-transform duration-300
         hover:-translate-y-1 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white 
         focus-visible:ring-offset-4 focus-visible:ring-offset-[#25D366]  sm:right-4"
        href="https://wa.me/923234706471"
        rel="noreferrer"
        target="_blank"
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 animate-ping rounded-full bg-[#25D366]/35"
        />
        <FaWhatsapp aria-hidden="true" className="relative z-10 h-7 w-7" />
        <span className="absolute hidden px-3 py-2 mr-3 text-xs font-semibold text-white transition-opacity rounded-full shadow-lg opacity-0 pointer-events-none right-full whitespace-nowrap bg-neutral-950 group-hover:opacity-100 sm:block">
          Chat with us
        </span>
      </a>
    </footer>
  );
};

export default Footer;
