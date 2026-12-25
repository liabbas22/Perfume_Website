import { apiBase, fetchCatalog, fetchProductBySlug } from "./catalogApi";

afterEach(() => {
  jest.restoreAllMocks();
});
test("API configuration accepts both origin and /api forms", () => {
  expect(apiBase("http://localhost:5000/")).toBe("http://localhost:5000/api");
  expect(apiBase("http://localhost:5000/api/")).toBe(
    "http://localhost:5000/api",
  );
});
test("catalog fetch follows all pages and deduplicates products", async () => {
  global.fetch = jest
    .fn()
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        products: [{ _id: "one" }],
        pagination: { pages: 2 },
      }),
    })
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        products: [{ _id: "one" }, { _id: "two" }],
        pagination: { pages: 2 },
      }),
    });
  expect(await fetchCatalog()).toHaveLength(2);
  expect(fetch.mock.calls[1][0]).toContain("page=2");
});
test("detail fetch preserves HTTP status instead of falling back to demo data", async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: false,
    status: 404,
    json: async () => ({ message: "Product not found" }),
  });
  await expect(fetchProductBySlug("missing")).rejects.toMatchObject({
    status: 404,
  });
});
test("malformed pagination cannot produce a silently incomplete catalog", async () => {
  global.fetch = jest
    .fn()
    .mockResolvedValue({ ok: true, json: async () => ({ products: [] }) });
  await expect(fetchCatalog()).rejects.toThrow("invalid pagination");
});
