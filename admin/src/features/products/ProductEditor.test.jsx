import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import ProductEditor from "./ProductEditor";
import { emptyProduct, toProductEditor, createProductPayload } from "./productForm";

test("editor can add a perfume size without restaurant controls", () => {
  function Harness() {
    const [editor, setEditor] = useState({ id: null, values: emptyProduct() });
    return <ProductEditor editor={editor} categories={[]} onChange={setEditor} onClose={() => {}} onSave={() => {}} busy={false} />;
  }
  render(<Harness />);
  fireEvent.click(screen.getByRole("button", { name: "Add variant" }));
  expect(screen.getByLabelText("Size (e.g. 30 ml)")).toBeInTheDocument();
  expect(screen.getByLabelText("Default")).toBeChecked();
  expect(screen.queryByText("Combo meal")).not.toBeInTheDocument();
});
test("editing preserves variant identity and all perfume fields in the request", () => {
  const editor = toProductEditor({ _id: "product1", name: "Mughal", category: { _id: "category1" },
    fragranceNotes: { top: ["Citrus"], middle: ["Rose"], base: ["Musk"] },
    variants: [{ _id: "variant1", name: "30 ml", price: 5000, stock: 3, isDefault: true }],
    images: [{ _id: "image1", url: "https://example.com/perfume.jpg", alt: "Bottle" }],
  });
  const payload = createProductPayload(editor.values);
  expect(payload.variants[0]._id).toBe("variant1");
  expect(payload.fragranceNotes.base).toEqual(["Musk"]);
  expect(payload.category).toBe("category1");
  expect(payload.images[0].alt).toBe("Bottle");
  expect(payload).not.toHaveProperty("options");
  expect(payload).not.toHaveProperty("price");
});
