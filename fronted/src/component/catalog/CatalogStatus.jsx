export default function CatalogStatus({ loading, error, onRetry }) {
  if (!loading && !error) return null;
  return (
    <div
      className="max-w-4xl px-5 py-12 mx-auto text-center"
      role={error ? "alert" : "status"}
    >
      <p className="text-sm text-neutral-600">
        {loading ? "Loading fragrances..." : error}
      </p>
      {error && (
        <button
          className="px-6 py-3 mt-4 text-sm font-bold text-white rounded-full bg-neutral-950"
          type="button"
          onClick={onRetry}
        >
          Try again
        </button>
      )}
    </div>
  );
}
