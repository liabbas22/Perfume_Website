import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { storeRequest } from "../../services/storeApi";

export default function ForgotPassword() {
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [message, setMessage] = useState("");
  const working = useRef(false);
  async function submit(event) {
    event.preventDefault();
    if (working.current) return;
    const email = String(new FormData(event.currentTarget).get("email")).trim().toLowerCase();
    working.current = true; setBusy(true); setError(""); setMessage("");
    try {
      const data = await storeRequest("/auth/forgot-password", { method: "POST", body: { email } });
      setMessage(data.message);
    } catch (failure) { setError(failure.message); }
    finally { working.current = false; setBusy(false); }
  }
  return <main className="commerce commerce-narrow">
    <p className="commerce-eyebrow">Account recovery</p><h1>Forgot password?</h1>
    <p>Enter your account email and we will send a password reset link.</p>
    <form className="commerce-card commerce-form" onSubmit={submit}>
      <fieldset disabled={busy}>
        <label>Email address<input type="email" name="email" required maxLength={254} autoComplete="email" /></label>
        {error && <p role="alert" className="commerce-error">{error}</p>}
        <p role="status">{message}</p>
        <button type="submit" className="commerce-button">{busy ? "Sending…" : "Send reset link"}</button>
      </fieldset>
    </form>
    <p><Link to="/sign-in">Back to sign in</Link></p>
  </main>;
}