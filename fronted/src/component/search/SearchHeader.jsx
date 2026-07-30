import { FiSearch, FiX } from "react-icons/fi";

const CloseSearchButton = ({ onClose }) => (
  <button
    aria-label="Close product search"
    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-950 transition-[background-color,color,transform] duration-300 hover:rotate-90 hover:bg-neutral-950 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2"
    onClick={onClose}
    type="button"
  >
    <FiX aria-hidden="true" className="h-5 w-5" />
  </button>
);

const SearchHeader = ({
  inputRef,
  onClose,
  query,
  resultCount,
  setQuery,
}) => {
  const hasQuery = Boolean(query.trim());

  return (
    <header className="shrink-0 border-b border-neutral-200 bg-white px-5 py-5 sm:px-8 sm:py-6 lg:px-12">
      <div className="mx-auto max-w-[82rem]">
        <div className="flex items-start justify-between gap-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-amber-800 sm:text-xs">
              Fragrance finder
            </p>
            <h2
              className="mt-1 text-2xl font-semibold tracking-[-0.04em] text-neutral-950 sm:text-3xl"
              id="product-search-heading"
            >
              Search the collection
            </h2>
          </div>
          <CloseSearchButton onClose={onClose} />
        </div>

        <div
          className="mt-5 flex min-h-14 items-center gap-3 rounded-full border border-neutral-300 bg-neutral-50 px-4 transition-[border-color,box-shadow,background-color] duration-300 focus-within:border-neutral-950 focus-within:bg-white focus-within:shadow-[0_0_0_4px_rgba(0,0,0,0.06)] sm:min-h-16 sm:px-5"
          role="search"
        >
          <FiSearch
            aria-hidden="true"
            className="h-5 w-5 shrink-0 text-neutral-500 sm:h-6 sm:w-6"
          />
          <label className="sr-only" htmlFor="product-search-input">
            Search products
          </label>
          <input
            aria-describedby="product-search-helper"
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-base text-neutral-950 outline-none placeholder:text-neutral-400 sm:text-lg"
            id="product-search-input"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by product, note or category..."
            ref={inputRef}
            type="text"
            value={query}
          />

          {hasQuery ? (
            <button
              aria-label="Clear product search"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-neutral-600 shadow-sm transition-colors hover:bg-neutral-950 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              type="button"
            >
              <FiX aria-hidden="true" className="h-4 w-4" />
            </button>
          ) : (
            <kbd className="hidden rounded-md border border-neutral-200 bg-white px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-400 sm:inline">
              Esc
            </kbd>
          )}
        </div>

        <div
          className="mt-3 flex items-center justify-between gap-4 text-xs text-neutral-500 sm:text-sm"
          id="product-search-helper"
        >
          <p>
            {hasQuery
              ? `${resultCount} ${
                  resultCount === 1 ? "product matches" : "products match"
                } your search`
              : "Discover perfumes, attars, bakhoor and signature scents."}
          </p>
          <p aria-live="polite" className="shrink-0 font-semibold text-neutral-800">
            {resultCount} {resultCount === 1 ? "result" : "results"}
          </p>
        </div>
      </div>
    </header>
  );
};

export default SearchHeader;
