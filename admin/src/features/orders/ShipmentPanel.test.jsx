import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ShipmentPanel from "./ShipmentPanel";
import { adminApi } from "../../api/adminApi";
import { orderStatusOptions, paymentStatusOptions } from "./orderOptions";
jest.mock("../../api/adminApi", () => ({ adminApi: { getTracking: jest.fn(), bookShipment: jest.fn(), updateTracking: jest.fn() } }));
const order = { _id: "a".repeat(24), checkoutVersion: 3, orderStatus: "confirmed", paymentStatus: "pending", deliveryFee: 250 };
const empty = { orderId: order._id, orderStatus: "confirmed", paymentStatus: "pending", shipment: null, previousShipments: [] };
beforeAll(() => { Object.defineProperty(window, "crypto", { configurable: true, value: { getRandomValues: bytes => require("crypto").randomFillSync(bytes) } }); });
beforeEach(() => { jest.clearAllMocks(); sessionStorage.clear(); });
afterEach(() => jest.restoreAllMocks());
async function fillBooking() {
  fireEvent.change(await screen.findByLabelText("Courier name"), { target: { value: "Test Courier" } });
  fireEvent.change(screen.getByLabelText("Tracking number"), { target: { value: "ABC123" } });
  fireEvent.click(screen.getByRole("checkbox", { name: /already booked/ }));
}
test("booking records the portal consignment without changing customer shipping fees", async () => {
  adminApi.getTracking.mockResolvedValue(empty);
  adminApi.bookShipment.mockResolvedValue({ order: { ...order, shipmentStatus: "booked" } });
  const updated = jest.fn(); render(<ShipmentPanel order={order} token="admin-token" onUpdated={updated} />);
  await fillBooking();
  fireEvent.click(screen.getByRole("button", { name: "Record courier booking" }));
  await waitFor(() => expect(updated).toHaveBeenCalled());
  expect(adminApi.bookShipment).toHaveBeenCalledWith(order._id, expect.objectContaining({ courier: "Test Courier", trackingNumber: "ABC123", confirmedBooked: true, actionKey: expect.any(String) }), "admin-token");
  expect(adminApi.bookShipment.mock.calls[0][1]).not.toHaveProperty("deliveryFee");
});
test("lost response retries the persisted booking with the same key and body", async () => {
  adminApi.getTracking.mockResolvedValue(empty);
  adminApi.bookShipment.mockRejectedValueOnce(new Error("Connection lost")).mockResolvedValueOnce({ order });
  render(<ShipmentPanel order={order} token="admin-token" onUpdated={() => {}} />);
  await fillBooking(); fireEvent.click(screen.getByRole("button", { name: "Record courier booking" }));
  const retry = await screen.findByRole("button", { name: "Retry saved shipment request" });
  await waitFor(() => expect(retry).not.toBeDisabled());
  expect(JSON.parse(sessionStorage.getItem(`perfume-shipment-v7:${order._id}`)).body.trackingNumber).toBe("ABC123");
  fireEvent.click(retry);
  await waitFor(() => expect(adminApi.bookShipment).toHaveBeenCalledTimes(2));
  expect(adminApi.bookShipment.mock.calls[1]).toEqual(adminApi.bookShipment.mock.calls[0]);
});
test("active courier order controls cannot bypass shipment statuses; payment remains separate", () => {
  expect(orderStatusOptions({ ...order, shipmentStatus: "booked" })).toEqual(["confirmed"]);
  expect(orderStatusOptions({ ...order, shipmentStatus: "cancelled" })).toContain("cancelled");
  expect(paymentStatusOptions({ ...order, orderStatus: "delivered", shipmentStatus: "delivered" })).toEqual(["pending", "paid"]);
});