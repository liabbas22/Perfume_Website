import { useCallback, useState } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import CartDrawer from "./CartDrawer";

let mockCart;
let mockReducedMotion = false;
jest.mock("framer-motion", () => ({
  ...jest.requireActual("framer-motion"),
  useReducedMotion: () => mockReducedMotion,
}));
jest.mock("../context/CartContext", () => ({ useCart: () => mockCart }));
jest.mock("../context/CatalogContext", () => ({ useCatalog: () => ({ products: [], retry: jest.fn() }) }));
jest.mock("swiper/modules", () => ({ A11y: {}, Keyboard: {} }), { virtual: true });
jest.mock("swiper/react", () => ({ Swiper: ({ children }) => <div>{children}</div>, SwiperSlide: ({ children }) => <div>{children}</div> }), { virtual: true });
jest.mock("swiper/css", () => ({}), { virtual: true });

const productId = "a".repeat(24), variantId = "b".repeat(24);
const itemKey = `${productId}::${variantId}`;
const fixture = () => ({
  intents: [{ productId, variantId, quantity: 2 }],
  items: [{ itemKey, productId, variantId, name: "Mughal Oud", image: "/product-placeholder.svg", imageAlt: "Mughal Oud", productPath: "/products/mughal-oud", quantity: 2, stock: 5, price: 2500, selectedSize: "30 ml", size: "30 ml", availableSizes: ["30 ml", "100 ml"], variants: [{ label: "30 ml", price: 2500 }, { label: "100 ml", price: 6000 }] }],
  issues: [], loading: false, error: "", itemCount: 2, subtotal: 5000,
  addItem: jest.fn(), removeItem: jest.fn(), updateQuantity: jest.fn(), replaceItemOptions: jest.fn(),
});
function Harness({ value, initialOpen = true }) {
  const [open, setOpen] = useState(initialOpen);
  const closeCart = useCallback(() => setOpen(false), []);
  const location = useLocation();
  mockCart = { ...value, isCartOpen: open, closeCart };
  return <><button onClick={() => setOpen(true)}>Open cart</button><output data-testid="location">{location.pathname}</output><CartDrawer /></>;
}
const mount = (value = fixture(), initialOpen = true) => render(<MemoryRouter><Harness value={value} initialOpen={initialOpen} /></MemoryRouter>);

beforeEach(() => {
  mockReducedMotion = false;
  jest.spyOn(window, "scrollTo").mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

test.each([false, true])("drawer slides open and closed with system reduced motion set to %s", async (reducedMotion) => {
  mockReducedMotion = reducedMotion;
  mount(fixture(), false);
  expect(screen.queryByRole("dialog", { name: "Shopping cart" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Open cart" }));
  const drawer = screen.getByRole("dialog", { name: "Shopping cart" });
  expect(drawer.style.transform).toContain("100%");
  await waitFor(() => expect(drawer.style.transform).toBe("none"), { timeout: 2500 });
  const closeStarted = performance.now();
  fireEvent.click(screen.getByRole("button", { name: "Close shopping cart" }));
  expect(drawer).toBeInTheDocument();
  await waitFor(() => expect(drawer).not.toBeInTheDocument(), { timeout: 2500 });
  expect(performance.now() - closeStarted).toBeGreaterThan(500);
  expect(document.body.style.overflow).not.toBe("hidden");
});

test("restored checkout button navigates to the Phase 4 checkout", async () => {
  mount();
  fireEvent.click(screen.getByRole("link", { name: "Checkout" }));
  expect(screen.getByTestId("location")).toHaveTextContent("/checkout");
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Shopping cart" })).not.toBeInTheDocument(), { timeout: 2500 });
});

test("quantity controls use the saved intent and retain exact variant identity", () => {
  const value = fixture();
  value.intents[0].quantity = 8;
  value.issues = [value.intents[0]];
  mount(value);
  expect(screen.getByText("8", { selector: "output" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Increase quantity for Mughal Oud" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Decrease quantity for Mughal Oud" }));
  expect(value.updateQuantity).toHaveBeenCalledWith(itemKey, 7);
});

test("unavailable saved products remain removable without disappearing from the cart", () => {
  const value = fixture();
  value.items = [];
  value.error = "Offline";
  mount(value);
  expect(screen.getByText("Catalog unavailable. Your cart is saved. Checkout can check current availability.")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Remove Product awaiting availability check from cart" }));
  expect(value.removeItem).toHaveBeenCalledWith(itemKey);
});

test("restored size editor saves options and Escape only dismisses the editor", async () => {
  const value = fixture();
  mount(value);
  fireEvent.click(screen.getByRole("button", { name: "Edit options for Mughal Oud" }));
  const editor = screen.getByRole("dialog", { name: "Edit options" });
  fireEvent.click(within(editor).getByRole("button", { name: "100 ml" }));
  fireEvent.click(within(editor).getByRole("button", { name: "Save to cart" }));
  expect(value.replaceItemOptions).toHaveBeenCalledWith(itemKey, [{ selectedSize: "100 ml", quantity: 2 }]);
  await waitFor(() => expect(editor).not.toBeInTheDocument(), { timeout: 2000 });
  fireEvent.click(screen.getByRole("button", { name: "Edit options for Mughal Oud" }));
  fireEvent.keyDown(document, { key: "Escape" });
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Edit options" })).not.toBeInTheDocument(), { timeout: 2000 });
  expect(screen.getByRole("dialog", { name: "Shopping cart" })).toBeInTheDocument();
  expect(document.body.style.overflow).toBe("hidden");
  fireEvent.click(screen.getByRole("button", { name: "Close shopping cart" }));
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Shopping cart" })).not.toBeInTheDocument(), { timeout: 2500 });
  expect(document.body.style.overflow).not.toBe("hidden");
});
