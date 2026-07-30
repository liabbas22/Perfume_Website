import { FiCheck } from "react-icons/fi";
import { catalogSortOptions } from "../../data/catalogData";

const CatalogSortOptions = ({ onChange, sortBy }) => (
  <div className="px-5 py-3 overflow-y-auto">
    {catalogSortOptions?.map((option) => {
      const isSelected = option.value === sortBy;

      return (
        <button
          aria-pressed={isSelected}
          className={`flex min-h-12 w-full items-center justify-between border-b border-neutral-100 px-1 text-left text-sm 
            transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-950 cursor-pointer ${
            isSelected
              ? "font-semibold text-neutral-950"
              : "text-neutral-600 hover:text-neutral-950"
          }`}
          key={option?.value}
          onClick={() => onChange(option.value)}
          type="button"
        >
          {option?.label}
          {isSelected && <FiCheck aria-hidden="true" className="w-4 h-4" />}
        </button>
      );
    })}
  </div>
);

export default CatalogSortOptions;
