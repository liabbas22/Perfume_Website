import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CatalogProvider, useCatalog } from "./context/CatalogContext";
import CatalogStatus from "./component/catalog/CatalogStatus";
import { fetchCatalog } from "./services/catalogApi";

jest.mock("./services/catalogApi", () => ({ fetchCatalog: jest.fn() }));
function Probe() {
  const { products, loading, error, retry } = useCatalog();
  return (
    <>
      <CatalogStatus loading={loading} error={error} onRetry={retry} />
      <output>{products.length} products</output>
    </>
  );
}
afterEach(() => jest.resetAllMocks());
test("catalog failure can be retried and does not show demo products", async () => {
  fetchCatalog
    .mockRejectedValueOnce(new Error("Connection unavailable"))
    .mockResolvedValueOnce([]);
  render(
    <CatalogProvider>
      <Probe />
    </CatalogProvider>,
  );
  expect(screen.getByText("Loading fragrances...")).toBeInTheDocument();
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Connection unavailable",
  );
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await waitFor(() =>
    expect(screen.queryByText("Loading fragrances...")).not.toBeInTheDocument(),
  );
  expect(screen.getByText("0 products")).toBeInTheDocument();
  expect(fetchCatalog).toHaveBeenCalledTimes(2);
});
test("unmount aborts the pending catalog request", () => {
  fetchCatalog.mockImplementation(() => new Promise(() => {}));
  const { unmount } = render(
    <CatalogProvider>
      <Probe />
    </CatalogProvider>,
  );
  const signal = fetchCatalog.mock.calls[0][0];
  unmount();
  expect(signal.aborted).toBe(true);
});
