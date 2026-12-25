import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { storeRequest } from "../../services/storeApi";
import { useAuth } from "../../context/AuthContext";
import useEmailActionToken from "../../hooks/useEmailActionToken";

export default function ResetPassword() {
  const token = useEmailActionToken();
  const { signOut } = useAuth();
  const working = useRef(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [done, setDone] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (working.current || done) return;
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    if (password !== form.get("confirm")) { setError("Passwords do not match."); return; }
    working.current = true; setBusy(true); setError("");
    try {
      await storeRequest("/auth/reset-password", { method: "POST", body: { token, password } });
      signOut(); setDone(true);
    } catch (failure) { setError(failure.message); }
    finally { working.current = false; setBusy(false); }
  }
  return <main className="commerce commerce-narrow">
    <h1>Choose a new password</h1>
    {done ? <p role="status">Password changed. Sign in with your new password.</p> : !token ?
      <p role="alert">This link is missing or invalid. Reopen the link from your email or request a new one.</p> :
      <form className="commerce-card commerce-form" onSubmit={submit}>
        <fieldset disabled={busy}>
          <p>Use at least 12 characters. Maximum 72 UTF-8 bytes (non-English characters can use more than one byte).</p>
          <label>New password<input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={72} /></label>
          <label>Confirm new password<input name="confirm" type="password" autoComplete="new-password" required minLength={12} maxLength={72} /></label>
          {error && <p role="alert" className="commerce-error">{error}</p>}
          <button type="submit" className="commerce-button">{busy ? "Updating…" : "Reset password"}</button>
        </fieldset>
      </form>}
    <p><Link to="/sign-in">Sign in</Link> · <Link to="/forgot-password">Request a new reset link</Link></p>
  </main>;
}