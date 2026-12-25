import { useDeferredValue, useMemo, useState } from "react";

import {
  initialSearchResultLimit,
  popularProductSlugs,
} from "../data/searchData";

const normalize = (value = "") =>
  value.toString().toLowerCase().replace(/\s+/g, " ").trim();

const getSearchableText = (product) =>
  normalize(
    [
      product.name,
      product.brand,
      product.category,
      product.concentration,
      product.gender,
      ...(product.fragranceFamily || []),
      ...Object.values(product.notes || {}),
    ]
      .filter(Boolean)
      .join(" "),
  );

const getSuggestionCandidates = (product) => [
  product.name,
  product.category,
  product.concentration,
  ...(product.fragranceFamily || []),
];

const useProductSearch = (products) => {
  const [isShowingAll, setIsShowingAll] = useState(false);
  const [query, setQueryState] = useState("");
  const deferredQuery = useDeferredValue(query);
  const normalizedQuery = normalize(deferredQuery);
  const uniqueProducts = useMemo(
    () => {
      const productsByName = products.reduce((productMap, product) => {
        const productName = product.id || product.slug;

        if (!productMap.has(productName)) {
          productMap.set(productName, product);
        }

        return productMap;
      }, new Map());

      return Array.from(productsByName.values());
    },
    [products],
  );

  const popularProducts = useMemo(() => {
    const configuredProducts = popularProductSlugs
      .map((slug) =>
        uniqueProducts.find((product) => product.slug === slug),
      )
      .filter(Boolean);

    return configuredProducts.length === popularProductSlugs.length
      ? configuredProducts
      : uniqueProducts.slice(0, initialSearchResultLimit);
  }, [uniqueProducts]);

  const matchedProducts = useMemo(() => {
    if (!normalizedQuery) return uniqueProducts;

    return uniqueProducts.filter((product) =>
      getSearchableText(product).includes(normalizedQuery),
    );
  }, [normalizedQuery, uniqueProducts]);

  const suggestions = useMemo(() => {
    if (!normalizedQuery) return [];

    const uniqueSuggestions = new Map();

    matchedProducts.forEach((product) => {
      getSuggestionCandidates(product).forEach((candidate) => {
        const normalizedCandidate = normalize(candidate);

        if (
          normalizedCandidate.includes(normalizedQuery) &&
          !uniqueSuggestions.has(normalizedCandidate)
        ) {
          uniqueSuggestions.set(normalizedCandidate, candidate);
        }
      });
    });

    return Array.from(uniqueSuggestions.values())
      .sort((firstSuggestion, secondSuggestion) => {
        const firstValue = normalize(firstSuggestion);
        const secondValue = normalize(secondSuggestion);
        const firstStartsWithQuery = firstValue.startsWith(normalizedQuery);
        const secondStartsWithQuery = secondValue.startsWith(normalizedQuery);

        if (firstStartsWithQuery !== secondStartsWithQuery) {
          return firstStartsWithQuery ? -1 : 1;
        }

        return firstValue.length - secondValue.length;
      })
      .slice(0, 5);
  }, [matchedProducts, normalizedQuery]);

  const visibleProducts =
    !normalizedQuery && !isShowingAll
      ? popularProducts
      : isShowingAll
        ? matchedProducts
        : matchedProducts.slice(0, initialSearchResultLimit);

  const setQuery = (nextQuery) => {
    setQueryState(nextQuery);
    setIsShowingAll(false);
  };

  const resetSearch = () => {
    setQueryState("");
    setIsShowingAll(false);
  };

  return {
    isShowingAll,
    matchedProducts,
    query,
    resetSearch,
    setIsShowingAll,
    setQuery,
    suggestions,
    visibleProducts,
  };
};

export default useProductSearch;
