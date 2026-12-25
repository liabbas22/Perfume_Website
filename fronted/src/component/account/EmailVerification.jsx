import { useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { storeRequest } from "../../services/storeApi";

export default function EmailVerification() {
  const { user, token, retry } = useAuth();
  const [busy, setBusy] = useState(false), [message, setMessage] = useState(""), [error, setError] = useState("");
  const working = useRef(false);
  if (user.emailVerifiedAt) return <p role="status">Email verified</p>;
  async function resend() {
    if (working.current) return;
    working.current = true; setBusy(true); setMessage(""); setError("");
    try {
      const data = await storeRequest("/auth/resend-verification", { method: "POST", token });
      setMessage(data.message);
    } catch (failure) { setError(failure.message); }
    finally { working.current = false; setBusy(false); }
  }
  return <section aria-label="Email verification">
    <p>Your email address is not verified yet.</p>
    <button className="commerce-button" type="button" onClick={resend} disabled={busy}>{busy ? "Sending…" : "Send verification email"}</button>
    <button className="commerce-button" type="button" onClick={retry} disabled={busy}>Refresh verification status</button>
    <p role="status">{message}</p>
    {error && <p role="alert" className="commerce-error">{error}</p>}
  </section>;
}