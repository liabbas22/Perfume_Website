import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { storeRequest } from "../services/storeApi";

const AuthContext = createContext(null);
const KEY = "perfume-customer-session-v4";
const readToken = () => {
  try {
    return sessionStorage.getItem(KEY) || "";
  } catch {
    return "";
  }
};
export function AuthProvider({ children }) {
  const [token, setToken] = useState(readToken);
  const tokenRef = useRef(token);
  tokenRef.current = token;
  const [state, setState] = useState({
    user: null,
    status: token ? "loading" : "anonymous",
    error: "",
  });
  const [revision, setRevision] = useState(0);
  const storeToken = useCallback((value) => {
    tokenRef.current = value;
    try {
      value
        ? sessionStorage.setItem(KEY, value)
        : sessionStorage.removeItem(KEY);
    } catch {
      /* Session can remain in memory until this tab closes. */
    }
    setToken(value);
  }, []);
  const signOut = useCallback(() => {
    storeToken("");
    setState({ user: null, status: "anonymous", error: "" });
  }, [storeToken]);
  useEffect(() => {
    const expired = (event) => {
      if (event.detail?.token === tokenRef.current) signOut();
    };
    window.addEventListener("perfume:session-expired", expired);
    return () => window.removeEventListener("perfume:session-expired", expired);
  }, [signOut]);
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    setState((current) => ({ ...current, status: "loading", error: "" }));
    storeRequest("/auth/me", { token, signal: controller.signal })
      .then((data) => {
        if (!data.user?.id)
          throw new Error("The server could not verify your account.");
        if (!controller.signal.aborted && tokenRef.current === token)
          setState({ user: data.user, status: "authenticated", error: "" });
      })
      .catch((error) => {
        if (!controller.signal.aborted && tokenRef.current === token)
          setState({ user: null, status: "error", error: error.message });
      });
    return () => controller.abort();
  }, [token, revision]);
  const authenticate = useCallback(
    async (body, register = false) => {
      const data = await storeRequest(
        register ? "/auth/register" : "/auth/login",
        { method: "POST", body },
      );
      if (!data.token || !data.user?.id)
        throw new Error("The server returned an incomplete login response.");
      storeToken(data.token);
      setState({ user: data.user, status: "authenticated", error: "" });
      return data.user;
    },
    [storeToken],
  );
  const applyUserPatch = useCallback((requestToken, patch) => {
    if (tokenRef.current === requestToken)
      setState((current) =>
        current.user
          ? { ...current, user: { ...current.user, ...patch } }
          : current,
      );
  }, []);
  const retry = useCallback(() => setRevision((value) => value + 1), []);
  const value = useMemo(
    () => ({ ...state, token, authenticate, signOut, retry, applyUserPatch }),
    [state, token, authenticate, signOut, retry, applyUserPatch],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth requires AuthProvider");
  return context;
}
