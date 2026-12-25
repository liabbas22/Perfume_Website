import { FiCheck } from "react-icons/fi";

const ProductInformation = ({ product }) => {

  return (
    <div className="pt-10 mt-12 border-t border-neutral-200">
      <section aria-labelledby="description-heading">
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-800">
          The fragrance
        </p>
        <h2
          className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-neutral-950"
          id="description-heading"
        >
          Description
        </h2>
        <p className="mt-5 text-base leading-8 text-neutral-600">
          {product.description}
        </p>
      </section>

      <section className="mt-10" aria-labelledby="details-heading">
        <h2
          className="text-xl font-bold text-neutral-950"
          id="details-heading"
        >
          Product details
        </h2>
        <dl className="mt-5 divide-y divide-neutral-200 border-y border-neutral-200">
          {[
            ["Brand", product.brand],
            ["Product name", product.name],
            ["Concentration", product.concentration],
            ["Available sizes", product.availableSizes.join(", ") || product.size],
            ["Fragrance family", product.fragranceFamily.join(", ")],
            ["Gender", product.gender],
          ].map(([label, value]) => (
            <div
              className="grid gap-1 py-3.5 text-sm sm:grid-cols-[9rem_1fr]"
              key={label}
            >
              <dt className="font-semibold text-neutral-950">{label}</dt>
              <dd className="text-neutral-600">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-10" aria-labelledby="profile-heading">
        <h2
          className="text-xl font-bold text-neutral-950"
          id="profile-heading"
        >
          Fragrance profile
        </h2>
        <div className="flex flex-wrap gap-2 mt-4">
          {product.fragranceFamily.map((family) => (
            <span
              className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-neutral-700"
              key={family}
            >
              {family}
            </span>
          ))}
        </div>
      </section>

      <section className="mt-10" aria-labelledby="notes-heading">
        <h2
          className="text-xl font-bold text-neutral-950"
          id="notes-heading"
        >
          Fragrance notes
        </h2>
        <ol className="mt-5 space-y-4">
          {Object.entries(product.notes).map(([level, notes], index) => (
            <li className="flex gap-4" key={level}>
              <span className="flex items-center justify-center w-8 h-8 text-xs font-bold text-white rounded-full shrink-0 bg-neutral-950">
                {index + 1}
              </span>
              <p className="pt-1 text-sm leading-6 text-neutral-600">
                <strong className="capitalize text-neutral-950">{level}:</strong>{" "}
                {notes}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-10" aria-labelledby="ingredients-heading">
        <h2
          className="text-xl font-bold text-neutral-950"
          id="ingredients-heading"
        >
          Key ingredients
        </h2>
        <ul className="grid grid-cols-2 gap-2 mt-5 sm:grid-cols-3">
          {product.ingredients.map((ingredient) => (
            <li
              className="rounded-xl bg-[#f4f1eb] px-4 py-3 text-sm font-medium text-neutral-800"
              key={ingredient}
            >
              {ingredient}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10" aria-labelledby="why-heading">
        <h2 className="text-xl font-bold text-neutral-950" id="why-heading">
          Why choose {product.name}?
        </h2>
        <ul className="mt-5 space-y-3">
          {product.highlights.map((highlight) => (
            <li className="flex gap-3 text-sm leading-6 text-neutral-600" key={highlight}>
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                <FiCheck aria-hidden="true" className="h-3.5 w-3.5" />
              </span>
              {highlight}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-sm leading-7 text-neutral-600">
          Order online with nationwide delivery across Pakistan, including
          Lahore, Karachi, Islamabad and other major cities.
        </p>
      </section>


    </div>
  );
};

export default ProductInformation;
