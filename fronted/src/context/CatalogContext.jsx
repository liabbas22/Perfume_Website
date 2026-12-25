import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { fetchCatalog } from "../services/catalogApi";
import { adaptProduct, collectionProducts } from "../utils/catalogAdapter";

const CatalogContext = createContext(null);

export function CatalogProvider({ children }) {
  const [state, setState] = useState({
    products: [],
    loading: true,
    error: "",
  });
  const [revision, setRevision] = useState(0);
  const retry = useCallback(() => setRevision((value) => value + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    setState({ products: [], loading: true, error: "" });
    fetchCatalog(controller.signal)
      .then((products) => {
        if (!controller.signal.aborted)
          setState({
            products: products.map(adaptProduct),
            loading: false,
            error: "",
          });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({
            products: [],
            loading: false,
            error: error.message || "Could not load products.",
          });
      });
    return () => controller.abort();
  }, [revision]);
  const value = useMemo(() => ({ ...state, retry }), [state, retry]);
  return (
    <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
  );
}

export function useCatalog() {
  const context = useContext(CatalogContext);
  if (!context)
    throw new Error("useCatalog must be used inside CatalogProvider.");
  return context;
}

export function useCollectionProducts(key) {
  const { products } = useCatalog();
  return useMemo(() => collectionProducts(products, key), [products, key]);
}
