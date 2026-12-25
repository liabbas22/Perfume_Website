import { fireEvent, render, screen } from "@testing-library/react";
import { adaptProduct } from "../../utils/catalogAdapter";
import ProductPurchasePanel from "./ProductPurchasePanel";

test("size selection submits the chosen variant's price and blocks sold-out sizes", () => {
  const onAddToCart = jest.fn();
  const product = adaptProduct({ _id: "p1", name: "Mughal", slug: "mughal", variants: [
    { _id: "a", name: "30 ml", price: 5000, stock: 5, isDefault: true },
    { _id: "b", name: "100 ml", price: 11000, stock: 2 },
    { _id: "c", name: "50 ml", price: 8000, stock: 0 },
  ] });
  render(<ProductPurchasePanel product={product} onAddToCart={onAddToCart} />);
  fireEvent.click(screen.getByRole("button", { name: "100 ml" }));
  fireEvent.click(screen.getByRole("button", { name: "Add to cart" }));
  expect(onAddToCart.mock.calls[0][0]).toMatchObject({ selectedVariantId: "b", price: 11000 });
  fireEvent.click(screen.getByRole("button", { name: /50 ml/ }));
  expect(screen.getByRole("button", { name: "Sold out" })).toBeDisabled();
});
