import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import OrderFinance from "./OrderFinance";
import { storeRequest } from "../../services/storeApi";
jest.mock("../../services/storeApi", () => ({ ...jest.requireActual("../../services/storeApi"), storeRequest: jest.fn() }));
const order = { _id: "a".repeat(24), orderStatus: "placed", paymentStatus: "pending", paymentMethod: "easypaisa", items: [{ name: "Amber", quantity: 2 }] };
const data = { paidAmount: 0, refundedAmount: 0, returns: [], returnWindowDays: 14, payment: { state: "not_started", canStart: true, amount: 1000, environment: "sandbox", issue: "" } };
beforeEach(() => { jest.clearAllMocks(); sessionStorage.clear(); Object.defineProperty(window, "crypto", { configurable: true, value: { randomUUID: () => "test-unique-request-key-123" } }); });
test("customer authorizes a wallet request without sending amount, merchant secret, PIN or OTP", async () => {
  storeRequest.mockResolvedValue(data); render(<OrderFinance order={order} token="token" />);
  fireEvent.change(await screen.findByLabelText("Easypaisa mobile account number"), { target: { value: "03001234567" } });
  fireEvent.click(screen.getByRole("button", { name: /Pay with Easypaisa/ }));
  await waitFor(() => expect(storeRequest).toHaveBeenCalledWith(`/finance/${order._id}/payment/start`, expect.objectContaining({ method: "POST", body: { mobile: "03001234567" } })));
});
test("unknown payment presents status recovery, with no second pay button", async () => {
  storeRequest.mockResolvedValue({ ...data, payment: { ...data.payment, state: "pending", canStart: false, issue: "Waiting for confirmation" } });
  render(<OrderFinance order={order} token="token" />);
  expect(await screen.findByRole("button", { name: "Check payment status" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Pay with Easypaisa/ })).not.toBeInTheDocument();
  expect(screen.getByText(/If your wallet was debited/)).toBeInTheDocument();
});
test("lost return response retries the exact persisted request instead of creating a duplicate", async () => {
  storeRequest.mockImplementation((path, options) => options?.method === "POST" ? Promise.reject(new Error("Connection lost")) : Promise.resolve({ ...data, payment: null }));
  render(<OrderFinance order={{ ...order, orderStatus: "delivered", paymentStatus: "paid" }} token="token" />);
  fireEvent.change(await screen.findByLabelText(/return quantity/), { target: { value: "1" } });
  fireEvent.change(screen.getByLabelText("Reason"), { target: { value: "Wrong fragrance received" } });
  fireEvent.click(screen.getByRole("button", { name: "Submit return request" }));
  const retry = await screen.findByRole("button", { name: "Retry saved return" });
  await waitFor(() => expect(retry).not.toBeDisabled());
  fireEvent.click(retry);
  await waitFor(() => expect(storeRequest.mock.calls.filter(([, options]) => options?.method === "POST")).toHaveLength(2));
  const posts = storeRequest.mock.calls.filter(([, options]) => options?.method === "POST");
  expect(posts[1]).toEqual(posts[0]); expect(posts[0][1].body).not.toHaveProperty("amount");
});