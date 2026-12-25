import { useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { safeReturnPath } from "../../services/storeApi";
export default function SignIn({ register = false }) {
  const { authenticate, status } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const destination = safeReturnPath(location.state?.from);
  if (status === "authenticated") return <Navigate to={destination} replace />;
  async function submit(event) {
    event.preventDefault();
    if (working.current) return;
    const form = new FormData(event.currentTarget);
    const body = {
      email: String(form.get("email")).trim().toLowerCase(),
      password: String(form.get("password")),
    };
    if (register) body.name = String(form.get("name")).trim();
    working.current = true;
    setBusy(true);
    setError("");
    try {
      await authenticate(body, register);
      navigate(destination, { replace: true });
    } catch (failure) {
      setError(failure.message);
    } finally {
      working.current = false;
      setBusy(false);
    }
  }
  return (
    <main className="commerce commerce-narrow">
      <p className="commerce-eyebrow">Your fragrance collection</p>
      <h1>{register ? "Create your account" : "Welcome back"}</h1>
      <p>
        {register
          ? "Save your details and follow every order."
          : "Sign in to continue shopping and view your orders."}
      </p>
      <form
        className="commerce-card commerce-form"
        onSubmit={submit}
        key={register ? "register" : "login"}
      >
        <fieldset disabled={busy}>
          {register && (
            <label>
              Full name
              <input
                name="name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={100}
              />
            </label>
          )}
          <label>
            Email address
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete={register ? "new-password" : "current-password"}
              required
              minLength={register ? 8 : undefined}
              maxLength={128}
            />
          </label>
          {register && (
            <p className="commerce-muted">Use at least 8 characters.</p>
          )}
          {error && (
            <p role="alert" className="commerce-error">
              {error}
            </p>
          )}
          <button className="commerce-button" type="submit">
            {busy ? "Please wait…" : register ? "Create account" : "Sign in"}
          </button>
        </fieldset>
      </form>
      {!register && <p><Link to="/forgot-password">Forgot password?</Link></p>}
      <p>
        {register ? "Already have an account? " : "New here? "}
        <Link
          to={register ? "/sign-in" : "/create-account"}
          state={{ from: destination }}
        >
          {register ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </main>
  );
}