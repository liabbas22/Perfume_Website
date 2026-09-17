import { useEffect, useMemo, useRef, useState } from "react";

const DEFAULT_BATCH_SIZE = 8;
const LOAD_DELAY_MS = 500;

const useProgressiveList = ({
  batchSize = DEFAULT_BATCH_SIZE,
  enabled,
  items,
  rootRef,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [visibleCount, setVisibleCount] = useState(batchSize);
  const isLoadingRef = useRef(false);
  const sentinelRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    clearTimeout(timerRef?.current);
    isLoadingRef.current = false;
    setIsLoading(false);
    setVisibleCount(batchSize);
  }, [batchSize, enabled, items]);

  const displayedItems = useMemo(
    () => (enabled ? items.slice(0, visibleCount) : items),
    [enabled, items, visibleCount],
  );
  const hasMore = enabled && visibleCount < items.length;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    const scrollContainer = rootRef.current;

    if (!hasMore || !sentinel || !scrollContainer) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || isLoadingRef.current) return;

        isLoadingRef.current = true;
        setIsLoading(true);

        timerRef.current = window.setTimeout(() => {
          setVisibleCount((currentCount) =>
            Math.min(currentCount + batchSize, items.length),
          );
          isLoadingRef.current = false;
          setIsLoading(false);
        }, LOAD_DELAY_MS);
      },
      {
        root: scrollContainer,
        rootMargin: "0px 0px 160px",
        threshold: 0.01,
      },
    );

    observer.observe(sentinel);

    return () => {
      observer.disconnect();
      clearTimeout(timerRef.current);
    };
  }, [batchSize, hasMore, items.length, rootRef, visibleCount]);

  return {
    displayedItems,
    hasMore,
    isLoading,
    sentinelRef,
  };
};

export default useProgressiveList;
