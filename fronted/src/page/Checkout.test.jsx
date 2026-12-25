import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Checkout from "./Checkout";
import { storeRequest } from "../services/storeApi";
import {
  readAttempt,
  writeAttempt,
  createAttempt,
  checkoutBody,
} from "../utils/checkoutState";
const mockUser = {
  id: "c".repeat(24),
  name: "Customer",
  savedAddresses: [
    {
      _id: "d".repeat(24),
      label: "Home",
      isDefault: true,
      fullName: "Customer",
      phone: "03001234567",
      line1: "Street 123",
      area: "Clifton",
      city: "Karachi",
    },
  ],
};
let mockCart;
jest.mock("../context/AuthContext", () => ({
  useAuth: () => ({ user: mockUser, token: "token" }),
}));
jest.mock("../context/CartContext", () => ({ useCart: () => mockCart }));
jest.mock("../services/storeApi", () => ({
  ...jest.requireActual("../services/storeApi"),
  storeRequest: jest.fn(),
}));
const product = "a".repeat(24),
  variant = "b".repeat(24),
  order = "e".repeat(24);
const quote = {
  items: [
    {
      product,
      variantId: variant,
      name: "Oud",
      optionName: "30 ml",
      quantity: 2,
      price: 100,
    },
  ],
  subtotal: 200,
  deliveryFee: 50,
  total: 250,
};
const view = () => (
  <MemoryRouter initialEntries={["/checkout"]}>
    <Routes>
      <Route path="/checkout" element={<Checkout />} />
      <Route
        path="/order-confirmation/:id"
        element={<p>Confirmed order page</p>}
      />
    </Routes>
  </MemoryRouter>
);
beforeEach(() => {
  sessionStorage.clear();
  jest.clearAllMocks();
  mockCart = {
    intents: [{ productId: product, variantId: variant, quantity: 2 }],
    ready: true,
    closeCart: jest.fn(),
    openCart: jest.fn(),
    restoreIfEmpty: jest.fn(),
    clearIfUnchanged: jest.fn(),
  };
});
afterEach(() => jest.restoreAllMocks());
const quoteResponses = (path) => {
  if (path === "/cart") return Promise.resolve({ revision: 7 });
  if (path === "/orders/quote") return Promise.resolve(quote);
  if (path === "/cart/clear-checked-out")
    return Promise.resolve({ cleared: true });
  return Promise.resolve({ _id: order });
};
async function review() {
  fireEvent.click(screen.getByRole("button", { name: "Review order total" }));
  return screen.findByRole("button", { name: /Place order/ });
}
test("review obtains server total, double-click submits once and cleans only the quoted revision", async () => {
  storeRequest.mockImplementation(quoteResponses);
  render(view());
  const place = await review();
  fireEvent.click(place);
  fireEvent.click(place);
  expect(await screen.findByText("Confirmed order page")).toBeInTheDocument();
  const calls = storeRequest.mock.calls.filter(
    ([path]) => path === "/orders/checkout",
  );
  expect(calls).toHaveLength(1);
  expect(calls[0][1].body.expectedTotal).toBe(250);
  expect(calls[0][1].key).toMatch(/^[a-zA-Z0-9_-]{16,128}$/);
  expect(storeRequest).toHaveBeenCalledWith(
    "/cart/clear-checked-out",
    expect.objectContaining({ body: { orderId: order, revision: 7 } }),
  );
  expect(mockCart.clearIfUnchanged).toHaveBeenCalledWith(
    mockCart.intents,
    mockUser.id,
  );
});
test("lost checkout response retries the exact body and key", async () => {
  let checkoutCalls = 0;
  storeRequest.mockImplementation((path) =>
    path === "/orders/checkout" && ++checkoutCalls === 1
      ? Promise.reject(new Error("Network interrupted"))
      : quoteResponses(path),
  );
  render(view());
  fireEvent.click(await review());
  const retry = await screen.findByRole("button", {
    name: "Check / retry this order",
  });
  await waitFor(() => expect(retry).not.toBeDisabled());
  const persisted = readAttempt(mockUser.id);
  expect(persisted.status).toBe("pending");
  fireEvent.click(retry);
  await screen.findByText("Confirmed order page");
  const calls = storeRequest.mock.calls.filter(
    ([path]) => path === "/orders/checkout",
  );
  expect(calls[0][1].key).toBe(calls[1][1].key);
  expect(calls[0][1].body).toEqual(calls[1][1].body);
});
test("refresh with a pending order works even when the current cart is empty", async () => {
  const pending = createAttempt(
    {
      ...checkoutBody(mockCart.intents, mockUser.savedAddresses[0]),
      expectedTotal: 250,
    },
    mockCart.intents,
  );
  writeAttempt(mockUser.id, { ...pending, cartRevision: 7 });
  mockCart.intents = [];
  storeRequest.mockImplementation(quoteResponses);
  render(view());
  fireEvent.click(
    screen.getByRole("button", { name: "Check / retry this order" }),
  );
  await screen.findByText("Confirmed order page");
  expect(storeRequest).toHaveBeenCalledWith(
    "/orders/checkout",
    expect.objectContaining({ key: pending.key, body: pending.body }),
  );
  expect(
    storeRequest.mock.calls.some(([path]) => path === "/orders/quote"),
  ).toBe(false);
});
test("changing the delivery address invalidates the displayed quote", async () => {
  storeRequest.mockImplementation(quoteResponses);
  render(view());
  await review();
  fireEvent.change(screen.getByLabelText("City"), {
    target: { value: "Lahore" },
  });
  expect(
    screen.queryByRole("button", { name: /Place order/ }),
  ).not.toBeInTheDocument();
});
test("storage failure prevents any checkout network call", async () => {
  storeRequest.mockImplementation(quoteResponses);
  render(view());
  const place = await review();
  jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("quota");
  });
  fireEvent.click(place);
  expect(await screen.findByRole("alert")).toHaveTextContent("session storage");
  expect(
    storeRequest.mock.calls.some(([path]) => path === "/orders/checkout"),
  ).toBe(false);
});
test("stock rejection permits editing; no automatic second order is submitted", async () => {
  storeRequest.mockImplementation((path) =>
    path === "/orders/checkout"
      ? Promise.reject(
          Object.assign(new Error("Stock changed"), { status: 409 }),
        )
      : quoteResponses(path),
  );
  render(view());
  fireEvent.click(await review());
  const edit = await screen.findByRole("button", {
    name: "Update checkout details",
  });
  fireEvent.click(edit);
  expect(
    screen.getByRole("button", { name: "Review order total" }),
  ).toBeInTheDocument();
  expect(readAttempt(mockUser.id)).toBeNull();
  expect(
    storeRequest.mock.calls.filter(([path]) => path === "/orders/checkout"),
  ).toHaveLength(1);
});


test("coupon is server-quoted, displayed and included in the submitted order", async () => {
  storeRequest.mockImplementation((path) => path === "/orders/quote"
    ? Promise.resolve({ ...quote, discount: 20, total: 230, coupon: { code: "WELCOME10" } }) : quoteResponses(path));
  render(view());
  fireEvent.change(screen.getByLabelText("Coupon code (optional)"), { target: { value: "welcome10" } });
  const place = await review();
  expect(screen.getByText("Coupon WELCOME10")).toBeInTheDocument();
  expect(storeRequest).toHaveBeenCalledWith("/orders/quote", expect.objectContaining({ body: expect.objectContaining({ couponCode: "WELCOME10" }) }));
  fireEvent.click(place);
  await screen.findByText("Confirmed order page");
  expect(storeRequest).toHaveBeenCalledWith("/orders/checkout", expect.objectContaining({ body: expect.objectContaining({ couponCode: "WELCOME10", expectedTotal: 230 }) }));
});
test("editing or removing a coupon invalidates the previous quote", async () => {
  storeRequest.mockImplementation(quoteResponses);
  render(view());
  await review();
  fireEvent.change(screen.getByLabelText("Coupon code (optional)"), { target: { value: "WELCOME10" } });
  expect(screen.queryByRole("button", { name: /Place order/ })).not.toBeInTheDocument();
  await review();
  fireEvent.click(screen.getByRole("button", { name: "Remove coupon" }));
  expect(screen.getByLabelText("Coupon code (optional)")).toHaveValue("");
  expect(screen.queryByRole("button", { name: /Place order/ })).not.toBeInTheDocument();
});
test("expired coupon blocks placement and can be removed before re-quoting", async () => {
  storeRequest.mockImplementation((path, options) => path === "/orders/quote" && options.body.couponCode
    ? Promise.reject(Object.assign(new Error("This coupon has expired."), { status: 422 })) : quoteResponses(path));
  render(view());
  fireEvent.change(screen.getByLabelText("Coupon code (optional)"), { target: { value: "EXPIRED" } });
  fireEvent.click(screen.getByRole("button", { name: "Review order total" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("expired");
  expect(screen.queryByRole("button", { name: /Place order/ })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Remove coupon" }));
  await review();
});
test("lost coupon checkout response recovers the same code, total and key", async () => {
  let sends = 0;
  storeRequest.mockImplementation((path) => {
    if (path === "/orders/quote") return Promise.resolve({ ...quote, discount: 20, total: 230, coupon: { code: "WELCOME10" } });
    if (path === "/orders/checkout" && ++sends === 1) return Promise.reject(new Error("Network interrupted"));
    return quoteResponses(path);
  });
  render(view());
  fireEvent.change(screen.getByLabelText("Coupon code (optional)"), { target: { value: "WELCOME10" } });
  fireEvent.click(await review());
  const retry = await screen.findByRole("button", { name: "Check / retry this order" });
  await waitFor(() => expect(retry).not.toBeDisabled());
  expect(readAttempt(mockUser.id).body.couponCode).toBe("WELCOME10");
  fireEvent.click(retry);
  await screen.findByText("Confirmed order page");
  const calls = storeRequest.mock.calls.filter(([path]) => path === "/orders/checkout");
  expect(calls[0][1]).toEqual(calls[1][1]);
});
