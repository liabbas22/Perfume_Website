import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

// Fragments are not sent in HTTP requests or Referer headers.
// Keep the secret only in memory and remove it from the visible URL/history.
export default function useEmailActionToken() {
  const location = useLocation();
  const navigate = useNavigate();
  const [token] = useState(() => {
    const value = new URLSearchParams(location.hash.slice(1)).get("token") || "";
    return /^[a-f0-9]{64}$/.test(value) ? value : "";
  });
  useEffect(() => {
    if (location.hash || location.search) navigate(location.pathname, { replace: true });
  }, [location.hash, location.search, location.pathname, navigate]);
  return token;
}