import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import { newVariant } from "./productForm";

export default function ProductEditor({ editor, categories, onChange, onClose, onSave, busy }) {
  const { values } = editor;
  const update = (key, value) => onChange({ ...editor, values: { ...values, [key]: value } });
  const nested = (key, field, value) => update(key, { ...values[key], [field]: value });
  const rowUpdate = (key, index, field, value) => update(key, values[key].map((row, i) => i === index ? { ...row, [field]: value } : row));
  const input = (key, label, type = "text", extra = {}) => (
    <Field key={key} label={label}><input className="field" type={type} value={values[key] ?? ""} onChange={(event) => update(key, event.target.value)} {...extra} /></Field>
  );
  const select = (key, label, options) => (
    <Field label={label}><select className="field" value={values[key]} onChange={(event) => update(key, event.target.value)}>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select></Field>
  );
  return <Modal title={editor.id ? "Edit fragrance product" : "Add fragrance product"} onClose={onClose}>
    <form className="p-4 sm:p-6" onSubmit={onSave}>
      <fieldset disabled={busy}>
        <div className="grid gap-4 sm:grid-cols-2">
          {input("name", "Product name", "text", { required: true, maxLength: 160 })}
          <Field label="Category"><select className="field" value={values.category} onChange={(event) => update("category", event.target.value)} required><option value="">Select category</option>{categories.map((category) => <option key={category._id} value={category._id}>{category.name}{category.isActive ? "" : " (inactive)"}</option>)}</select></Field>
          {input("slug", "URL slug (generated if empty)")}
          {input("sku", "Product SKU")}
          {input("brand", "Brand")}
          {select("productType", "Product type", ["perfume", "attar", "oud-attar", "bakhoor", "bakhoor-wood", "electric-burner", "non-electric-burner", "accessory", "other"])}
          {select("gender", "Gender", ["men", "women", "unisex", "not-applicable"])}
          {select("concentration", "Concentration", ["EDT", "EDP", "Parfum", "Attar", "Pure Oil", "Home Fragrance", "Not Applicable"])}
          {select("status", "Publication status", ["draft", "active", "archived"])}
          {input("displayOrder", "Display order", "number", { min: 0, step: 1 })}
          {input("shortDescription", "Short description", "text", { maxLength: 320 })}
          {input("lowStockThreshold", "Low-stock threshold", "number", { min: 0, step: 1 })}
          <Field label="Description" full><textarea className="field" rows={4} value={values.description} onChange={(event) => update("description", event.target.value)} /></Field>
          {input("fragranceFamily", "Fragrance families (comma separated)")}
          {input("occasions", "Occasions (comma separated)")}
          {["top", "middle", "base"].map((key) => <Field key={key} label={`${key} notes (comma separated)`}><input className="field" value={values.fragranceNotes[key]} onChange={(event) => nested("fragranceNotes", key, event.target.value)} /></Field>)}
          {input("ingredients", "Ingredients (comma separated)")}
          {input("highlights", "Highlights (comma separated)")}
          {input("tags", "Tags (comma separated)")}
        </div>

        <section className="mt-7 border-t border-slate-200 pt-5" aria-label="Variants">
          <div className="flex items-center justify-between gap-3"><h3 className="font-extrabold">Sizes and variants</h3><Button variant="secondary" onClick={() => update("variants", [...values.variants, { ...newVariant(), isDefault: !values.variants.length }])}>Add variant</Button></div>
          <p className="mt-2 text-sm text-slate-500">Each size has its own price and stock. The default variant supplies the catalog price; total stock is calculated automatically.</p>
          {!values.variants.length && <div className="mt-4 grid gap-4 sm:grid-cols-3">{input("price", "Selling price (Rs.)", "number", { min: 0, step: "0.01", required: true })}{input("compareAtPrice", "Compare-at price (optional)", "number", { min: 0, step: "0.01" })}{input("stock", "Stock units", "number", { min: 0, step: 1, required: true })}</div>}
          {values.variants.map((variant, index) => <fieldset className="mt-4 rounded-lg border border-slate-200 p-4" key={variant._id || variant.clientId || index}>
            <legend className="px-2 font-bold">Variant {index + 1}</legend>
            <div className="grid gap-3 sm:grid-cols-3">{[["name", "Name", "text"], ["size", "Size (e.g. 30 ml)", "text"], ["sku", "SKU", "text"], ["price", "Price (Rs.)", "number"], ["compareAtPrice", "Compare-at price", "number"], ["stock", "Stock units", "number"]].map(([key, label, type]) => <Field key={key} label={label}><input className="field" type={type} value={variant[key] ?? ""} required={["name", "price", "stock"].includes(key)} min={type === "number" ? 0 : undefined} step={key === "stock" ? 1 : "any"} onChange={(event) => rowUpdate("variants", index, key, event.target.value)} /></Field>)}</div>
            <div className="mt-3 flex flex-wrap items-center gap-4"><label className="flex items-center gap-2"><input type="radio" name="defaultVariant" checked={variant.isDefault} onChange={() => update("variants", values.variants.map((row, i) => ({ ...row, isDefault: i === index })))} />Default</label><label className="flex items-center gap-2"><input type="checkbox" checked={variant.isAvailable} onChange={(event) => rowUpdate("variants", index, "isAvailable", event.target.checked)} />Available</label><Button variant="text" onClick={() => update("variants", values.variants.filter((_, i) => i !== index))}>Remove variant</Button></div>
          </fieldset>)}
        </section>

        <section className="mt-7 border-t border-slate-200 pt-5" aria-label="Images">
          <h3 className="mb-3 font-extrabold">Product images</h3>{input("image", "Cover image URL", "url")}
          {values.images.map((image, index) => <div key={image._id || image.clientId || index} className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"><Field label={`Gallery image ${index + 1} URL`}><input className="field" type="url" value={image.url} required onChange={(event) => rowUpdate("images", index, "url", event.target.value)} /></Field><Field label="Alt text"><input className="field" value={image.alt} maxLength={180} onChange={(event) => rowUpdate("images", index, "alt", event.target.value)} /></Field><Button variant="text" onClick={() => update("images", values.images.filter((_, i) => i !== index))}>Remove image</Button></div>)}
          <Button className="mt-3" variant="secondary" onClick={() => update("images", [...values.images, { clientId: `${Date.now()}-${Math.random()}`, url: "", alt: "" }])}>Add gallery image</Button>
        </section>

        <section className="mt-7 border-t border-slate-200 pt-5" aria-label="SEO"><h3 className="mb-3 font-extrabold">Search engine information</h3><div className="grid gap-4">{["title", "description", "keywords"].map((key) => <Field key={key} label={`SEO ${key}`}><input className="field" value={values.seo[key]} maxLength={key === "title" ? 70 : key === "description" ? 170 : undefined} onChange={(event) => nested("seo", key, event.target.value)} /></Field>)}</div></section>
        <div className="mt-6 flex flex-wrap gap-4">{[["isAvailable", "Available"], ["isFeatured", "Featured"], ["isBestSeller", "Best seller"], ["isNewArrival", "New arrival"]].map(([key, label]) => <label key={key} className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={values[key]} onChange={(event) => update(key, event.target.checked)} />{label}</label>)}</div>
        <div className="mt-7 flex justify-end gap-3"><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit">{busy ? "Saving..." : "Save product"}</Button></div>
      </fieldset>
    </form>
  </Modal>;
}

function Field({ label, children, full = false }) {
  return <label className={`grid gap-2 text-sm font-bold text-slate-700 ${full ? "sm:col-span-2" : ""}`}><span>{label}</span>{children}</label>;
}
