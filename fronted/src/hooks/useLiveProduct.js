import { useEffect, useState } from "react";
import { fetchProductBySlug } from "../services/catalogApi";
import { adaptProduct } from "../utils/catalogAdapter";

export default function useLiveProduct(slug) {
  const [state, setState] = useState({
    slug: "",
    product: null,
    loading: true,
    error: "",
  });
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setState({ slug, product: null, loading: true, error: "" });
    fetchProductBySlug(slug, controller.signal)
      .then((raw) => {
        if (!controller.signal.aborted)
          setState({
            slug,
            product: adaptProduct(raw),
            loading: false,
            error: "",
          });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({
            slug,
            product: null,
            loading: false,
            error: error.status === 404 ? "" : error.message,
          });
      });
    return () => controller.abort();
  }, [slug, revision]);
  return {
    ...(state.slug === slug
      ? state
      : { product: null, loading: true, error: "" }),
    retry: () => setRevision((value) => value + 1),
  };
}
