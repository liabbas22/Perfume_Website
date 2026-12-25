import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { storeRequest } from "../../services/storeApi";
import { useAuth } from "../../context/AuthContext";
import useEmailActionToken from "../../hooks/useEmailActionToken";

export default function VerifyEmail() {
  const token = useEmailActionToken();
  const { retry } = useAuth();
  const working = useRef(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [done, setDone] = useState(false);
  async function verify() {
    if (working.current || done) return;
    working.current = true; setBusy(true); setError("");
    try {
      await storeRequest("/auth/verify-email", { method: "POST", body: { token } });
      setDone(true); retry();
    } catch (failure) { setError(failure.message); }
    finally { working.current = false; setBusy(false); }
  }
  return <main className="commerce commerce-narrow">
    <h1>Verify your email</h1>
    {done ? <p role="status">Your email address has been verified.</p> : !token ?
      <p role="alert">This link is missing or invalid. Reopen the email or request a new link from your profile.</p> :
      <section className="commerce-card">
        <p>Confirm that you want to verify this email address.</p>
        {error && <p role="alert" className="commerce-error">{error}</p>}
        <button className="commerce-button" disabled={busy} onClick={verify}>{busy ? "Verifying…" : "Verify email address"}</button>
      </section>}
    <p><Link to="/account/profile">Go to your profile</Link> · <Link to="/sign-in">Sign in</Link></p>
  </main>;
}