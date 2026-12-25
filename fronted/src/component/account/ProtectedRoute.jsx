import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
export default function ProtectedRoute({ children }) {
  const { status, error, retry, signOut } = useAuth();
  const location = useLocation();
  if (status === "loading")
    return (
      <main className="commerce" role="status">
        Checking your account…
      </main>
    );
  if (status === "error")
    return (
      <main className="commerce">
        <h1>Could not check your account</h1>
        <p role="alert">{error}</p>
        <button className="commerce-button" onClick={retry}>
          Try again
        </button>
        <button className="commerce-button secondary" onClick={signOut}>
          Sign in again
        </button>
      </main>
    );
  if (status !== "authenticated")
    return (
      <Navigate to="/sign-in" state={{ from: location.pathname }} replace />
    );
  return children;
}
