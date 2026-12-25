import { useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { storeRequest } from "../../services/storeApi";
import { blankAddress } from "../../utils/checkoutState";
import AddressFields from "../../component/account/AddressFields";
export default function Addresses() {
  const { user, token, applyUserPatch } = useAuth();
  const [address, setAddress] = useState(() => blankAddress(user));
  const [editing, setEditing] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const reset = () => {
    setEditing("");
    setAddress(blankAddress(user));
  };
  async function mutate(path, method, body) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const data = await storeRequest(path, { token, method, body });
      if (!Array.isArray(data.addresses))
        throw new Error("Could not read saved addresses. Reload your account.");
      applyUserPatch(token, { savedAddresses: data.addresses });
      reset();
      setMessage(method === "DELETE" ? "Address removed." : "Address saved.");
    } catch (failure) {
      setError(failure.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <section>
      <h2>Your addresses</h2>
      <div className="commerce-address-list">
        {(user.savedAddresses || []).map((entry) => (
          <article className="commerce-card" key={entry._id}>
            <h3>
              {entry.label}
              {entry.isDefault ? " · Default" : ""}
            </h3>
            <p>
              {entry.fullName}
              <br />
              {entry.line1}
              <br />
              {[entry.area, entry.city].filter(Boolean).join(", ")}
              <br />
              {entry.phone}
            </p>
            <div className="commerce-actions">
              <button
                disabled={busy}
                onClick={() => {
                  setEditing(entry._id);
                  setAddress({ ...entry });
                  setMessage("");
                }}
              >
                Edit
              </button>
              <button
                disabled={busy}
                onClick={() => {
                  if (window.confirm("Remove this saved address?"))
                    mutate(`/auth/me/addresses/${entry._id}`, "DELETE");
                }}
              >
                Remove
              </button>
            </div>
          </article>
        ))}
      </div>
      <form
        className="commerce-card commerce-form"
        onSubmit={(event) => {
          event.preventDefault();
          mutate(
            `/auth/me/addresses${editing ? `/${editing}` : ""}`,
            editing ? "PATCH" : "POST",
            address,
          );
        }}
      >
        <h3>{editing ? "Edit address" : "Add an address"}</h3>
        <AddressFields
          value={address}
          onChange={setAddress}
          saved
          disabled={busy}
        />
        {error && (
          <p role="alert" className="commerce-error">
            {error}
          </p>
        )}
        <p role="status">{message}</p>
        <div className="commerce-actions">
          <button className="commerce-button" type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save address"}
          </button>
          {editing && (
            <button type="button" onClick={reset} disabled={busy}>
              Cancel editing
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
