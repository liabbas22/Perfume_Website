import { useEffect, useMemo, useState } from "react";
import { selectVariant } from "../utils/catalogAdapter";

export default function useVariantProduct(source) {
  const [selectedId, select] = useState(null);
  useEffect(() => select(null), [source?.id]);
  const product = useMemo(
    () => (source && selectedId ? selectVariant(source, selectedId) : source),
    [source, selectedId],
  );
  return { product, select };
}
