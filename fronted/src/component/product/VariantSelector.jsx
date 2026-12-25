export default function VariantSelector({ product, onSelect }) {
  if (!product?.variants.length) return null;
  return (
    <fieldset className="my-5">
      <legend className="mb-3 text-sm font-semibold">Choose size</legend>
      <div className="flex flex-wrap gap-2">
        {product.variants.map((variant) => (
          <button
            key={variant.id}
            type="button"
            aria-pressed={product.selectedVariantId === variant.id}
            onClick={() => onSelect(variant.id)}
            className={`rounded-xl border px-4 py-3 text-sm ${product.selectedVariantId === variant.id ? "border-neutral-950 bg-neutral-950 text-white" : "border-neutral-300 bg-white text-neutral-700"}`}
          >
            {variant.label}
            {!variant.isAvailable || variant.stock < 1 ? " — Sold out" : ""}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
