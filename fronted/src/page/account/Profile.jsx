import EmailVerification from "../../component/account/EmailVerification";
import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { storeRequest } from "../../services/storeApi";
export default function Profile() {
  const { user, token, applyUserPatch } = useAuth();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const data = await storeRequest("/auth/me", {
        token,
        method: "PATCH",
        body: { name: name.trim(), phone: phone.trim() },
      });
      applyUserPatch(token, data.user);
      setMessage("Your profile has been saved.");
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="commerce-card commerce-form">
      <h2>Profile details</h2>
      <p>{user.email}</p>
      <EmailVerification />
      <form onSubmit={save}>
        <fieldset disabled={busy}>
          <label>
            Full name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              minLength={2}
              maxLength={100}
              autoComplete="name"
            />
          </label>
          <label>
            Phone number
            <input
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              type="tel"
              maxLength={25}
              autoComplete="tel"
            />
          </label>
          {error && (
            <p role="alert" className="commerce-error">
              {error}
            </p>
          )}
          <p role="status">{message}</p>
          <button className="commerce-button" type="submit">
            {busy ? "Saving…" : "Save changes"}
          </button>
        </fieldset>
      </form>
    </section>
  );
}