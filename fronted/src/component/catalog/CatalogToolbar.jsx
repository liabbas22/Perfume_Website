import { FiChevronDown, FiSliders } from "react-icons/fi";
import {
  catalogGridOptions,
  catalogPageSizes,
  catalogSortOptions,
} from "../../data/catalogData";
import CatalogDropdown from "./CatalogDropdown";

const GridIcon = ({ columns }) => (
  <span
    aria-hidden="true"
    className="grid h-5 w-6 gap-0.5"
    style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
  >
    {Array.from({ length: columns }, (_, index) => (
      <span className="bg-current" key={index} />
    ))}
  </span>
);

const ViewControls = ({
  gridColumns,
  maxColumns = 4,
  onGridColumnsChange,
}) => {
  const options = catalogGridOptions.filter(
    (columns) => columns <= maxColumns,
  );

  return (
    <div aria-label="Choose product grid layout" className="flex items-center gap-1" role="group">
      {options.map((columns) => (
        <button
          aria-label={`Show ${columns} ${columns === 1 ? "column" : "columns"}`}
          aria-pressed={gridColumns === columns}
          className={`flex h-9 w-9 items-center justify-center border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 ${
            gridColumns === columns
              ? "border-neutral-950 bg-neutral-950 text-white"
              : "border-neutral-300 bg-white text-neutral-500 hover:border-neutral-950 hover:text-neutral-950"
          }`}
          key={columns}
          onClick={() => onGridColumnsChange(columns)}
          type="button"
        >
          <GridIcon columns={columns} />
        </button>
      ))}
    </div>
  );
};

const CatalogToolbar = ({
  compactGridColumns = 2,
  gridColumns,
  onGridColumnsChange,
  onOpenFilters,
  onOpenSort,
  onPageSizeChange,
  onSortChange,
  pageSize,
  resultCount,
  sortBy,
}) => (
  <div className="py-4 border-y border-neutral-200 lg:py-5">
    <div className="flex items-center justify-between gap-3 lg:hidden">
      <button
        className="inline-flex items-center gap-2 px-1 text-sm font-semibold min-h-11 text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
        onClick={onOpenFilters}
        type="button"
      >
        <FiSliders aria-hidden="true" className="w-4 h-4" />
        Filter
      </button>
      <ViewControls
        gridColumns={gridColumns}
        maxColumns={compactGridColumns}
        onGridColumnsChange={onGridColumnsChange}
      />
      <button
        className="inline-flex items-center gap-1 px-1 text-sm font-semibold min-h-11 text-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950"
        onClick={onOpenSort}
        type="button"
      >
        Sort
        <FiChevronDown aria-hidden="true" className="w-4 h-4" />
      </button>
    </div>

    <div className="items-center justify-between hidden gap-6 lg:flex">
      <div className="flex items-center gap-4">
        <span className="text-sm font-semibold uppercase tracking-[0.06em] text-neutral-800">
          View as
        </span>
        <ViewControls
          gridColumns={gridColumns}
          onGridColumnsChange={onGridColumnsChange}
        />
      </div>

      <p aria-live="polite" className="text-sm text-neutral-500">
        {resultCount} {resultCount === 1 ? "product" : "products"}
      </p>

      <div className="flex items-center gap-7">
        <CatalogDropdown
          label="Items per page"
          onChange={onPageSizeChange}
          options={catalogPageSizes.map((size) => ({
            label: String(size),
            value: size,
          }))}
          panelClassName="w-32"
          value={pageSize}
        />
        <CatalogDropdown
          label="Sort by"
          onChange={onSortChange}
          options={catalogSortOptions}
          panelClassName="w-64"
          value={sortBy}
        />
      </div>
    </div>
  </div>
);

export default CatalogToolbar;
