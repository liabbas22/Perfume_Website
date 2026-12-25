import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const getRoundedMaximum = (products) => {
  const maximumPrice = Math.max(
    ...products.map((product) => Number(product.price) || 0),
    0,
  );

  return Math.max(1000, Math.ceil(maximumPrice / 1000) * 1000);
};

const sortProducts = (products, sortBy) => {
  const sortedProducts = [...products];

  switch (sortBy) {
    case "name-asc":
      return sortedProducts.sort((a, b) => a.name.localeCompare(b.name));
    case "name-desc":
      return sortedProducts.sort((a, b) => b.name.localeCompare(a.name));
    case "price-asc":
      return sortedProducts.sort((a, b) => a.price - b.price);
    case "price-desc":
      return sortedProducts.sort((a, b) => b.price - a.price);
    case "best-selling":
      return sortedProducts.sort(
        (a, b) => Number(b.isBestSeller) - Number(a.isBestSeller),
      );
    case "date-asc":
      return sortedProducts.sort(
        (a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0),
      );
    case "date-desc":
      return sortedProducts.sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
      );
    case "relevant":
    case "featured":
    default:
      return sortedProducts;
  }
};

const useProductCatalog = (
  products,
  {
    initialGridColumns = 4,
    initialPageSize = 15,
    initialSortBy = "featured",
  } = {},
) => {
  const maximumPrice = useMemo(() => getRoundedMaximum(products), [products]);
  const [availability, setAvailability] = useState("all");
  const [category, setCategory] = useState("all");
  const [gridColumns, setGridColumns] = useState(initialGridColumns);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [priceRange, setPriceRange] = useState([0, maximumPrice]);
  const [sortBy, setSortBy] = useState(initialSortBy);
  const [visibleCount, setVisibleCount] = useState(initialPageSize);
  const loadMoreTimerRef = useRef(null);

  useEffect(() => {
    setGridColumns(initialGridColumns);
  }, [initialGridColumns]);

  useEffect(() => {
    setSortBy(initialSortBy);
  }, [initialSortBy]);

  const categories = useMemo(() => {
    const categoryCounts = products.reduce((counts, product) => {
      const productCategory = product.category || "Fragrance";
      counts.set(productCategory, (counts.get(productCategory) || 0) + 1);
      return counts;
    }, new Map());

    return Array.from(categoryCounts, ([label, count]) => ({
      count,
      label,
    })).sort((a, b) => a.label.localeCompare(b.label));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const productsInRange = products.filter((product) => {
      const matchesCategory =
        category === "all" || product.category === category;
      const matchesAvailability =
        availability === "all" ||
        (availability === "in-stock" && product.inStock) ||
        (availability === "out-of-stock" && !product.inStock);
      const matchesPrice =
        product.price >= priceRange[0] && product.price <= priceRange[1];

      return matchesCategory && matchesAvailability && matchesPrice;
    });

    return sortProducts(productsInRange, sortBy);
  }, [availability, category, priceRange, products, sortBy]);

  useEffect(() => {
    clearTimeout(loadMoreTimerRef.current);
    setVisibleCount(pageSize);
    setIsLoadingMore(false);

    return () => clearTimeout(loadMoreTimerRef.current);
  }, [availability, category, pageSize, priceRange, sortBy]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const hasMore = visibleProducts.length < filteredProducts.length;

  const loadMore = () => {
    if (!hasMore || isLoadingMore) return;

    setIsLoadingMore(true);
    loadMoreTimerRef.current = window.setTimeout(() => {
      setVisibleCount((currentCount) =>
        Math.min(currentCount + pageSize, filteredProducts.length),
      );
      setIsLoadingMore(false);
    }, 450);
  };

  const resetFilters = useCallback(() => {
    setAvailability("all");
    setCategory("all");
    setPriceRange([0, maximumPrice]);
  }, [maximumPrice]);

  return {
    availability,
    categories,
    category,
    filteredProducts,
    gridColumns,
    hasMore,
    isLoadingMore,
    maximumPrice,
    pageSize,
    priceRange,
    resetFilters,
    setAvailability,
    setCategory,
    setGridColumns,
    setPageSize,
    setPriceRange,
    setSortBy,
    sortBy,
    loadMore,
    visibleProducts,
  };
};

export default useProductCatalog;
