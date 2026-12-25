import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import FinancePanel from "./FinancePanel";
import { request } from "../../api/adminApi";
import { orderStatusOptions, paymentStatusOptions } from "./orderOptions";
jest.mock("../../api/adminApi", () => ({ request: jest.fn() }));
const order = {
  _id: "a".repeat(24),
  paymentMethod: "easypaisa",
  checkoutVersion: 3,
  orderStatus: "delivered",
  paymentStatus: "paid",
  items: [{ name: "Amber" }],
};
const row = {
  _id: "b".repeat(24),
  kind: "customer_return",
  status: "refund_pending",
  amount: 1000,
  revision: 2,
  reason: "Wrong fragrance",
  lines: [{ index: 0, quantity: 1, amount: 1000 }],
};
const data = {
  paidAmount: 1000,
  refundedAmount: 0,
  netReceived: 1000,
  returns: [row],
};
beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  Object.defineProperty(window, "crypto", {
    configurable: true,
    value: { randomUUID: () => "admin-finance-key-123456" },
  });
});
test("online payments cannot be manually marked paid or advanced before verification", () => {
  expect(paymentStatusOptions({ ...order, paymentStatus: "pending" })).toEqual([
    "pending",
  ]);
  expect(
    orderStatusOptions({
      ...order,
      paymentStatus: "pending",
      orderStatus: "placed",
    }),
  ).toEqual(["placed"]);
  expect(
    orderStatusOptions({
      ...order,
      orderStatus: "confirmed",
      paymentReview: true,
    }),
  ).toEqual(["confirmed"]);
});
test("refund interface explains external transfer and requires a receipt and explicit confirmation", async () => {
  request.mockResolvedValue(data);
  render(<FinancePanel order={order} token="admin" />);
  expect(
    await screen.findByText(/does not transfer money/),
  ).toBeInTheDocument();
  expect(screen.getByLabelText(/Completed refund receipt/)).toBeRequired();
  expect(
    screen.getByRole("checkbox", { name: /verified the exact amount/ }),
  ).toBeRequired();
  expect(
    screen.getByRole("checkbox", { name: /verified the exact amount/ }),
  ).not.toBeChecked();
});
test("lost refund-save response recovers with the same reference, revision and action key", async () => {
  request.mockImplementation((path, options) =>
    options?.method === "POST"
      ? Promise.reject(new Error("Connection lost"))
      : Promise.resolve(data),
  );
  render(<FinancePanel order={order} token="admin" />);
  fireEvent.change(await screen.findByLabelText("Customer-visible update"), {
    target: { value: "Verified against refund receipt" },
  });
  fireEvent.change(screen.getByLabelText(/Completed refund receipt/), {
    target: { value: "REF-987654" },
  });
  fireEvent.click(
    screen.getByRole("checkbox", { name: /verified the exact amount/ }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Save return update" }));
  const retry = await screen.findByRole("button", {
    name: "Retry saved finance action",
  });
  await waitFor(() => expect(retry).not.toBeDisabled());
  fireEvent.click(retry);
  await waitFor(() =>
    expect(
      request.mock.calls.filter(([, options]) => options?.method === "POST"),
    ).toHaveLength(2),
  );
  const posts = request.mock.calls.filter(
    ([, options]) => options?.method === "POST",
  );
  expect(posts[0]).toEqual(posts[1]);
  expect(posts[0][1].body.reference).toBe("REF-987654");
});
