import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { CartProvider, useCart } from "./CartContext";
let mockAuth;
jest.mock("./AuthContext", () => ({ useAuth: () => mockAuth }));
jest.mock("./CatalogContext", () => ({
  useCatalog: () => ({ products: [], loading: false, error: "" }),
}));
const line = {
  productId: "a".repeat(24),
  variantId: "b".repeat(24),
  quantity: 2,
};
let cart;
function Probe() {
  cart = useCart();
  return (
    <>
      <output>{JSON.stringify(cart.intents)}</output>
      <button onClick={() => cart.clearIfUnchanged([line], "user1")}>
        Clear ordered cart
      </button>
    </>
  );
}
beforeEach(() => {
  localStorage.clear();
  mockAuth = { status: "anonymous", user: null };
});
test("guest cart transfers to the signed-in account and does not leak on logout", async () => {
  localStorage.setItem("al-firdous-cart-v2", JSON.stringify([line]));
  const view = render(
    <CartProvider>
      <Probe />
    </CartProvider>,
  );
  expect(cart.intents).toEqual([line]);
  mockAuth = { status: "authenticated", user: { id: "user1" } };
  view.rerender(
    <CartProvider>
      <Probe />
    </CartProvider>,
  );
  await waitFor(() => expect(cart.ready).toBe(true));
  expect(cart.intents).toEqual([line]);
  expect(JSON.parse(localStorage.getItem("al-firdous-cart-v2"))).toEqual([]);
  mockAuth = { status: "anonymous", user: null };
  view.rerender(
    <CartProvider>
      <Probe />
    </CartProvider>,
  );
  await waitFor(() => expect(cart.ready).toBe(true));
  expect(cart.intents).toEqual([]);
  expect(JSON.parse(localStorage.getItem("perfume-cart-v4:user1"))).toEqual([
    line,
  ]);
});
test("checkout cleanup preserves a cart changed in another tab", async () => {
  mockAuth = { status: "authenticated", user: { id: "user1" } };
  localStorage.setItem("perfume-cart-v4:user1", JSON.stringify([line]));
  render(
    <CartProvider>
      <Probe />
    </CartProvider>,
  );
  await waitFor(() => expect(cart.ready).toBe(true));
  localStorage.setItem(
    "perfume-cart-v4:user1",
    JSON.stringify([{ ...line, quantity: 3 }]),
  );
  fireEvent.click(screen.getByText("Clear ordered cart"));
  expect(
    JSON.parse(localStorage.getItem("perfume-cart-v4:user1"))[0].quantity,
  ).toBe(3);
});
test("catalog unavailability does not delete saved intents", async () => {
  localStorage.setItem("al-firdous-cart-v2", JSON.stringify([line]));
  render(
    <CartProvider>
      <Probe />
    </CartProvider>,
  );
  expect(cart.items).toEqual([]);
  expect(cart.intents).toEqual([line]);
  expect(cart.issues).toHaveLength(1);
  act(() => cart.removeItem(`${line.productId}::${line.variantId}`));
  expect(cart.intents).toEqual([]);
});
