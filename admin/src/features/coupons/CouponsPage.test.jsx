import { fireEvent, render, screen } from "@testing-library/react";
import CouponsPage from "./CouponsPage";
import CouponEditor from "./CouponEditor";

test("future coupons are scheduled and deactivate preserves inactive records", () => {
  const onDelete = jest.fn();
  const coupons = [
    {
      _id: "a",
      code: "FUTURE",
      isActive: true,
      startsAt: "2099-01-01",
      discountType: "percentage",
      value: 10,
      usedCount: 0,
      minimumOrder: 100,
      perUserLimit: 1,
      usageLimit: 10,
    },
    {
      _id: "b",
      code: "PAUSED",
      isActive: false,
      discountType: "fixed",
      value: 10,
      usedCount: 3,
      minimumOrder: 0,
    },
  ];
  render(
    <CouponsPage
      coupons={coupons}
      onNew={() => {}}
      onEdit={() => {}}
      onDelete={onDelete}
      busyAction=""
    />,
  );
  expect(screen.getByText("Scheduled")).toBeInTheDocument();
  expect(screen.getByText("Inactive")).toBeInTheDocument();
  const buttons = screen.getAllByRole("button", { name: "Deactivate" });
  expect(buttons[1]).toBeDisabled();
  fireEvent.click(buttons[0]);
  expect(onDelete).toHaveBeenCalledWith(coupons[0]);
});
test("existing code is read-only and money minimum supports paisa", () => {
  render(
    <CouponEditor
      editor={{
        id: "a",
        values: {
          code: "WELCOME10",
          discountType: "percentage",
          value: 10,
          minimumOrder: 100,
          maxDiscount: "",
          usageLimit: 0,
          perUserLimit: 1,
          startsAt: "2026-01-01T12:00",
          expiresAt: "",
          description: "",
          isActive: true,
        },
      }}
      onChange={() => {}}
      onClose={() => {}}
      onSave={() => {}}
      busy={false}
    />,
  );
  expect(screen.getByDisplayValue("WELCOME10")).toHaveAttribute("readonly");
  expect(screen.getByDisplayValue("100")).toHaveAttribute("step", "0.01");
  expect(screen.getByText(/computer’s local timezone/)).toBeInTheDocument();
});
