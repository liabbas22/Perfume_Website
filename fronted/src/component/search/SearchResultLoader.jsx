const SearchResultLoader = ({ isLoading, sentinelRef }) => (
  <div
    aria-live="polite"
    className="flex min-h-20 items-center justify-center gap-3"
    ref={sentinelRef}
    role="status"
  >
    {isLoading && (
      <>
        <span
          aria-hidden="true"
          className="h-7 w-7 animate-spin rounded-full border-2 border-neutral-200 border-t-neutral-950"
        />
        <span className="text-sm font-medium text-neutral-600">
          Loading more products...
        </span>
      </>
    )}
  </div>
);

export default SearchResultLoader;
