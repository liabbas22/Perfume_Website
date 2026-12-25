import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import OrderTracking from "./OrderTracking";
import { storeRequest, safeReturnPath } from "../../services/storeApi";
jest.mock("../../context/AuthContext", () => ({
  useAuth: () => ({ token: "customer-token" }),
}));
jest.mock("../../services/storeApi", () => ({
  ...jest.requireActual("../../services/storeApi"),
  storeRequest: jest.fn(),
}));
const id = "a".repeat(24);
const response = {
  orderId: id,
  orderNumber: "PF-TEST",
  orderStatus: "out_for_delivery",
  paymentStatus: "pending",
  deliveryFee: 250,
  shippingQuote: { minDays: 2, maxDays: 5 },
  previousShipments: [],
  shipment: {
    id: "b".repeat(24),
    courier: "Test Courier",
    trackingNumber: "ABC123",
    status: "in_transit",
    service: "Standard",
    updatedAt: "2026-10-12T10:00:00Z",
    events: [
      {
        status: "booked",
        note: "Parcel booked",
        recordedAt: "2026-10-12T09:00:00Z",
      },
    ],
  },
};
const view = (orderId = id) => (
  <MemoryRouter initialEntries={[`/account/orders/${orderId}/tracking`]}>
    <Routes>
      <Route path="/account/orders/:id/tracking" element={<OrderTracking />} />
    </Routes>
  </MemoryRouter>
);
beforeEach(() => jest.clearAllMocks());
test("sign-in can return to tracking while unsafe redirect paths remain blocked", () => {
  expect(safeReturnPath(`/account/orders/${id}/tracking`)).toBe(
    `/account/orders/${id}/tracking`,
  );
  for (const path of [
    "https://example.com",
    "//example.com",
    `/account/orders/${id}/tracking/extra`,
  ])
    expect(safeReturnPath(path)).toBe("/account/orders");
});
test("customer sees consignment, saved history, shipping estimate and refresh", async () => {
  storeRequest.mockResolvedValue(response);
  render(view());
  expect(await screen.findByText("ABC123")).toBeInTheDocument();
  expect(screen.getByText("Parcel booked")).toBeInTheDocument();
  expect(screen.getByText(/2–5 working days/)).toBeInTheDocument();
  expect(storeRequest).toHaveBeenCalledWith(
    `/orders/${id}/tracking`,
    expect.objectContaining({ token: "customer-token" }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Refresh tracking" }));
  await waitFor(() => expect(storeRequest).toHaveBeenCalledTimes(2));
});
test("unbooked order has a helpful empty state", async () => {
  storeRequest.mockResolvedValue({
    ...response,
    shipment: null,
    orderStatus: "confirmed",
  });
  render(view());
  expect(
    await screen.findByText(/booking has not been recorded/),
  ).toBeInTheDocument();
});
test("authorization failure shows an error without another customer's tracking", async () => {
  storeRequest.mockRejectedValue(new Error("Order not found"));
  render(view());
  expect(await screen.findByRole("alert")).toHaveTextContent("Order not found");
  expect(screen.queryByText("ABC123")).not.toBeInTheDocument();
});
test("invalid ID never sends a tracking request", async () => {
  render(view("invalid"));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Invalid order reference",
  );
  expect(storeRequest).not.toHaveBeenCalled();
});
