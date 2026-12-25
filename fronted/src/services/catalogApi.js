// Frontend accepts either http://localhost:5000 or http://localhost:5000/api.
export function apiBase(
  value = process.env.REACT_APP_API_URL || "http://localhost:5000",
) {
  const base = value.replace(/\/+$/, "");
  return base.endsWith("/api") ? base : `${base}/api`;
}

export async function catalogRequest(path, signal) {
  const response = await fetch(`${apiBase()}${path}`, {
    signal,
    headers: { Accept: "application/json" },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw Object.assign(
      new Error(
        data?.message || "Could not load the catalog. Please try again.",
      ),
      { status: response.status },
    );
  if (!data) throw new Error("The catalog returned an invalid response.");
  return data;
}

// Load every page, not just the API's first 24 items. This keeps the existing
// storefront's local filters/search accurate for a small catalog.
export async function fetchCatalog(signal) {
  const products = new Map();
  let page = 1;
  let pages = 1;
  do {
    const data = await catalogRequest(
      `/products?page=${page}&limit=100`,
      signal,
    );
    if (
      !Array.isArray(data.products) ||
      !Number.isInteger(data.pagination?.pages) ||
      data.pagination.pages < 0
    ) {
      throw new Error("The catalog returned invalid pagination.");
    }
    pages = data.pagination.pages;
    data.products.forEach((product) =>
      products.set(String(product._id), product),
    );
    page += 1;
  } while (page <= pages);
  return [...products.values()];
}

export const fetchProductBySlug = (slug, signal) =>
  catalogRequest(`/products/slug/${encodeURIComponent(slug)}`, signal);
