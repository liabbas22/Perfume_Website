import { orderStatusOptions, paymentStatusOptions } from "./orderOptions";
import { createProductPayload, toProductEditor } from "../products/productForm";
test("dispatched orders cannot be cancelled and legacy orders are read only", () => {
  expect(
    orderStatusOptions({ checkoutVersion: 3, orderStatus: "out_for_delivery" }),
  ).toEqual(["out_for_delivery", "delivered"]);
  expect(orderStatusOptions({ orderStatus: "placed" })).toEqual(["placed"]);
});
test("COD can be collected only at delivery and cannot be reset", () => {
  expect(
    paymentStatusOptions({
      checkoutVersion: 3,
      orderStatus: "confirmed",
      paymentStatus: "pending",
    }),
  ).toEqual(["pending"]);
  expect(
    paymentStatusOptions({
      checkoutVersion: 3,
      orderStatus: "delivered",
      paymentStatus: "pending",
    }),
  ).toEqual(["pending", "paid"]);
  expect(
    paymentStatusOptions({
      checkoutVersion: 3,
      orderStatus: "delivered",
      paymentStatus: "paid",
    }),
  ).toEqual(["paid"]);
});
test("product editor round trip preserves the inventory version read from the server", () => {
  const editor = toProductEditor({
    _id: "p",
    name: "Oud",
    inventoryVersion: 7,
  });
  expect(createProductPayload(editor.values).inventoryVersion).toBe(7);
});
