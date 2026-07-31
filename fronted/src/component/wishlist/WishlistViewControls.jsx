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

const WishlistViewControls = ({
  gridColumns,
  maxColumns,
  onGridColumnsChange,
}) => (
  <div
    aria-label="Choose wishlist grid layout"
    className="flex items-center gap-1.5"
    role="group"
  >
    {Array.from({ length: maxColumns }, (_, index) => index + 1).map(
      (columns) => (
        <button
          aria-label={`Show ${columns} ${
            columns === 1 ? "column" : "columns"
          }`}
          aria-pressed={gridColumns === columns}
          className={`flex h-10 w-10 items-center justify-center border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 ${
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
      ),
    )}
  </div>
);

export default WishlistViewControls;

