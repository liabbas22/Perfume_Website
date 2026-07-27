import { FiSearch, FiX } from "react-icons/fi";

const CloseSearchButton = ({ className, onClose }) => (
  <button
    aria-label="Close product search"
    className={`${className} items-center justify-center rounded-full text-neutral-950 transition-[background-color,transform] duration-300 hover:rotate-90 hover:bg-neutral-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950`}
    onClick={onClose}
    type="button"
  >
    <FiX aria-hidden="true" className="h-6 w-6" />
  </button>
);

const SearchHeader = ({ inputRef, onClose, query, setQuery }) => (
  <header className="border-b border-neutral-200 px-5 py-5 sm:px-8 lg:px-12 lg:py-8">
    <div className="flex items-center justify-between lg:hidden">
      <h2
        className="text-2xl font-semibold tracking-[-0.03em]"
        id="product-search-heading"
      >
        Search
      </h2>
      <CloseSearchButton
        className="inline-flex h-11 w-11"
        onClose={onClose}
      />
    </div>

    <div className="relative mt-5 lg:mx-auto lg:mt-0 lg:max-w-[1220px]">
      <label className="sr-only" htmlFor="product-search-input">
        Search products
      </label>
      <input
        autoComplete="off"
        className="h-14 w-full border-0 border-b border-neutral-200 bg-transparent pl-3 pr-24 text-base text-neutral-950 outline-none placeholder:text-neutral-400 focus:border-neutral-950 sm:text-lg lg:h-16 lg:px-0 lg:pr-24"
        id="product-search-input"
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search products..."
        ref={inputRef}
        type="search"
        value={query}
      />
      <FiSearch
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 h-6 w-6 -translate-y-1/2 lg:right-2"
      />
      <CloseSearchButton
        className="absolute -top-6 right-0 hidden h-10 w-10 lg:inline-flex"
        onClose={onClose}
      />
    </div>
  </header>
);

export default SearchHeader;
