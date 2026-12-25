import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import SignIn from "./SignIn";
import Addresses from "./Addresses";
import Orders from "./Orders";
import OrderDetail from "./OrderDetail";
import { storeRequest } from "../../services/storeApi";
let mockAuth;
jest.mock("../../context/AuthContext", () => ({ useAuth: () => mockAuth }));
jest.mock("../../services/storeApi", () => ({
  ...jest.requireActual("../../services/storeApi"),
  storeRequest: jest.fn(),
}));
beforeEach(() => {
  jest.clearAllMocks();
  mockAuth = {
    token: "customer-token",
    status: "anonymous",
    user: {
      id: "u",
      name: "A Customer",
      phone: "03001234567",
      savedAddresses: [],
    },
    authenticate: jest.fn().mockResolvedValue({ id: "u" }),
    applyUserPatch: jest.fn(),
  };
});
test("password sign-in uses existing credentials and returns to requested checkout", async () => {
  render(
    <MemoryRouter
      initialEntries={[{ pathname: "/sign-in", state: { from: "/checkout" } }]}
    >
      <Routes>
        <Route path="/sign-in" element={<SignIn />} />
        <Route path="/checkout" element={<p>Checkout destination</p>} />
      </Routes>
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: "USER@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "test-password" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  await screen.findByText("Checkout destination");
  expect(mockAuth.authenticate).toHaveBeenCalledWith(
    { email: "user@example.com", password: "test-password" },
    false,
  );
});
test("saved address creation updates the account from the server response", async () => {
  const addresses = [{ _id: "address-id", label: "Home" }];
  storeRequest.mockResolvedValue({ addresses });
  render(<Addresses />);
  fireEvent.change(screen.getByLabelText("House and street"), {
    target: { value: "Street 123" },
  });
  fireEvent.change(screen.getByLabelText("Area"), {
    target: { value: "Clifton" },
  });
  fireEvent.change(screen.getByLabelText("City"), {
    target: { value: "Karachi" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save address" }));
  await screen.findByText("Address saved.");
  expect(storeRequest).toHaveBeenCalledWith(
    "/auth/me/addresses",
    expect.objectContaining({
      method: "POST",
      token: "customer-token",
      body: expect.objectContaining({
        city: "Karachi",
        fullName: "A Customer",
      }),
    }),
  );
  expect(mockAuth.applyUserPatch).toHaveBeenCalledWith("customer-token", {
    savedAddresses: addresses,
  });
});
test("order history renders real returned orders without sample fallback", async () => {
  storeRequest.mockResolvedValue([
    {
      _id: "a".repeat(24),
      orderNumber: "PF-TEST",
      orderStatus: "preparing",
      total: 5200,
      createdAt: "2026-10-05T10:00:00Z",
      items: [{ quantity: 2 }],
    },
  ]);
  render(
    <MemoryRouter>
      <Orders />
    </MemoryRouter>,
  );
  await screen.findByText("PF-TEST");
  expect(screen.getByText("Packing")).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "View order details" }),
  ).toHaveAttribute("href", `/account/orders/${"a".repeat(24)}`);
  expect(storeRequest).toHaveBeenCalledWith(
    "/orders/my",
    expect.objectContaining({ token: "customer-token" }),
  );
});
test("denied order detail shows the server error and offers retry", async () => {
  storeRequest.mockRejectedValue(
    Object.assign(new Error("Insufficient permissions"), { status: 403 }),
  );
  render(
    <MemoryRouter initialEntries={[`/account/orders/${"a".repeat(24)}`]}>
      <Routes>
        <Route path="/account/orders/:id" element={<OrderDetail />} />
      </Routes>
    </MemoryRouter>,
  );
  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Insufficient permissions",
    ),
  );
  expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  expect(screen.queryByText("Delivery address")).not.toBeInTheDocument();
});
