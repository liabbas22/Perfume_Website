import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { money, storeRequest } from "../services/storeApi";
import {
  blankAddress,
  checkoutBody,
  createAttempt,
  definitelyRejected,
  readAttempt,
  removeAttempt,
  writeAttempt,
} from "../utils/checkoutState";
import AddressFields from "../component/account/AddressFields";

export default function Checkout() {
  const { user, token } = useAuth();
  const {
    intents,
    ready,
    closeCart,
    restoreIfEmpty,
    clearIfUnchanged,
    openCart,
  } = useCart();
  const navigate = useNavigate();
  const alive = useRef(true),
    working = useRef(false),
    finishing = useRef(false),
    summaryRef = useRef(null);
  const [address, setAddress] = useState(() => ({
    ...blankAddress(user),
    ...(user.savedAddresses?.find((row) => row.isDefault) || {}),
  }));
  const [savedAddressId, setSavedAddressId] = useState(
    () => user.savedAddresses?.find((row) => row.isDefault)?._id || "",
  );
  const [saved] = useState(() => {
    try {
      return { attempt: readAttempt(user.id), error: "" };
    } catch (error) {
      return { attempt: null, error: error.message };
    }
  });
  const [couponCode, setCouponCode] = useState(saved.attempt?.body.couponCode || "");
  const [paymentMethod, setPaymentMethod] = useState(saved.attempt?.body.paymentMethod || "cash_on_delivery");
  const [paymentOptions, setPaymentOptions] = useState({ easypaisa: false });
  useEffect(() => { let active = true; storeRequest("/finance/options", { token }).then(value => { if (active) setPaymentOptions(value); }).catch(() => {}); return () => { active = false; }; }, [token]);
  const [attempt, setAttempt] = useState(saved.attempt);
  const [quoted, setQuoted] = useState(null),
    [error, setError] = useState(saved.error),
    [busy, setBusy] = useState(false);
  const currentBody = checkoutBody(intents, address, couponCode, paymentMethod);
  const currentFingerprint = JSON.stringify(currentBody);
  const currentRef = useRef(currentFingerprint);
  currentRef.current = currentFingerprint;
  const quoteMatches =
    quoted && JSON.stringify(quoted.body) === currentFingerprint;
  useEffect(() => {
    if (quoteMatches) summaryRef.current?.focus();
  }, [quoted, quoteMatches]);
  useEffect(() => {
    alive.current = true;
    closeCart();
    return () => {
      alive.current = false;
    };
  }, [closeCart]);

  useEffect(() => {
    if (!ready || attempt?.status !== "complete" || finishing.current) return;
    finishing.current = true;
    setBusy(true);
    clearIfUnchanged(attempt.cartSnapshot, user.id);
    async function finish() {
      try {
        if (Number.isSafeInteger(attempt.cartRevision))
          await storeRequest("/cart/clear-checked-out", {
            token,
            method: "POST",
            timeout: 5000,
            body: { orderId: attempt.orderId, revision: attempt.cartRevision },
          });
        removeAttempt(user.id);
      } catch {
        /* Keep the completed attempt so a later visit can retry cleanup safely. */
      }
      if (alive.current)
        navigate(`/order-confirmation/${attempt.orderId}`, { replace: true });
    }
    finish();
  }, [attempt, ready, clearIfUnchanged, user.id, token, navigate]);

  async function review(event) {
    event.preventDefault();
    if (working.current || attempt || !ready || !intents.length) return;
    working.current = true;
    setBusy(true);
    setError("");
    setQuoted(null);
    const body = checkoutBody(intents, address, couponCode, paymentMethod);
    const fingerprint = JSON.stringify(body);
    try {
      const cart = await storeRequest("/cart", {
        token,
        method: "PUT",
        body: { items: body.items },
      });
      if (!Number.isSafeInteger(cart.revision))
        throw new Error(
          "Please update the backend with the Phase 4 cart files before using checkout.",
        );
      const result = await storeRequest("/orders/quote", {
        token,
        method: "POST",
        body,
      });
      if (!Array.isArray(result.items) || !Number.isFinite(result.total))
        throw new Error("The server returned an invalid quote.");
      if (fingerprint !== currentRef.current)
        throw new Error(
          "Your cart changed while checking prices. Review your order again.",
        );
      if (alive.current) setQuoted({ body, result, revision: cart.revision });
    } catch (failure) {
      if (alive.current) setError(failure.message);
    } finally {
      working.current = false;
      if (alive.current) setBusy(false);
    }
  }
  async function send(existing = null) {
    if (
      working.current ||
      saved.error ||
      (!existing && (!quoteMatches || attempt))
    )
      return;
    working.current = true;
    setBusy(true);
    setError("");
    let pending;
    try {
      pending = existing || {
        ...createAttempt(
          { ...quoted.body, expectedTotal: quoted.result.total },
          quoted.body.items,
        ),
        cartRevision: quoted.revision,
      };
      pending = { ...pending, status: "pending" };
      // Persistence must succeed before the first network request is sent.
      writeAttempt(user.id, pending);
      setAttempt(pending);
      const order = await storeRequest("/orders/checkout", {
        token,
        method: "POST",
        body: pending.body,
        key: pending.key,
      });
      if (!/^[a-f\d]{24}$/i.test(order._id))
        throw new Error(
          "The order response could not be read. Retry this same order to recover it.",
        );
      const complete = { ...pending, status: "complete", orderId: order._id };
      try {
        writeAttempt(user.id, complete);
      } catch {
        /* The original persisted key can still recover the committed order. */
      }
      if (alive.current) setAttempt(complete);
    } catch (failure) {
      if (pending && definitelyRejected(failure)) {
        const rejected = {
          ...pending,
          status: "rejected",
          rejection: failure.message,
        };
        try {
          writeAttempt(user.id, rejected);
        } catch {
          /* Keep the original request recoverable. */
        }
        if (alive.current) setAttempt(rejected);
      }
      if (alive.current) setError(failure.message);
    } finally {
      working.current = false;
      if (alive.current) setBusy(false);
    }
  }
  function editRejected() {
    try {
      removeAttempt(user.id);
      setAttempt(null);
      setQuoted(null);
      setError("");
    } catch {
      setError(
        "Could not update saved checkout data. Enable session storage and retry.",
      );
    }
  }
  async function loadSavedCart() {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setError("");
    try {
      const cart = await storeRequest("/cart", { token });
      if (cart.needsMigration)
        throw new Error(
          "Your old saved cart is unavailable. Please add products from the current collection.",
        );
      if (!cart.items?.length)
        throw new Error("Your account has no saved items.");
      restoreIfEmpty(cart.items, user.id);
    } catch (failure) {
      if (alive.current) setError(failure.message);
    } finally {
      working.current = false;
      if (alive.current) setBusy(false);
    }
  }
  const changeAddress = (next) => {
    setAddress(next);
    setSavedAddressId("");
    setQuoted(null);
  };
  return (
    <main className="commerce">
      <header className="commerce-heading">
        <p className="commerce-eyebrow">A fragrance to make your own</p>
        <h1>Checkout</h1>
        <p>
          Review delivery details and the final total before placing your order.
        </p>
      </header>
      {error && (
        <p role="alert" className="commerce-error">
          {error}
        </p>
      )}
      {saved.error ? (
        <Link to="/account/orders">Check your order history</Link>
      ) : !ready ? (
        <p role="status">Loading your cart…</p>
      ) : attempt ? (
        <section className="commerce-card commerce-recovery">
          <h2>
            {attempt.status === "complete"
              ? "Your order has been received"
              : attempt.status === "rejected"
                ? "Your order needs an update"
                : "Recover your checkout"}
          </h2>
          <p>
            {attempt.body.deliveryAddress.fullName} ·{" "}
            {attempt.body.deliveryAddress.city}
          </p>
          <p>
            {attempt.body.items.reduce((sum, item) => sum + item.quantity, 0)}{" "}
            items · {money(attempt.body.expectedTotal)} · {attempt.body.paymentMethod === "easypaisa" ? "Easypaisa" : "Cash on delivery"}
          </p>
          {attempt.body.couponCode && <p>Coupon: {attempt.body.couponCode}</p>}
          {attempt.status === "pending" && (
            <>
              <p>
                Your previous request may have reached us. Retry the same order
                to confirm its result.
              </p>
              <button
                className="commerce-button"
                disabled={busy}
                onClick={() => send(attempt)}
              >
                {busy ? "Checking order…" : "Check / retry this order"}
              </button>
            </>
          )}
          {attempt.status === "rejected" && (
            <>
              <p>{attempt.rejection}</p>
              <button
                className="commerce-button"
                disabled={busy}
                onClick={editRejected}
              >
                Update checkout details
              </button>
            </>
          )}
          {attempt.status === "complete" && (
            <p role="status">Opening your order…</p>
          )}
          <p>
            <Link to="/account/orders">View order history</Link>
          </p>
        </section>
      ) : !intents.length ? (
        <section className="commerce-card">
          <h2>Your cart is empty</h2>
          <p>
            Add fragrances to begin, or load the cart saved to your account.
          </p>
          <div className="commerce-actions">
            <Link className="commerce-button" to="/products">
              Explore fragrances
            </Link>
            <button
              className="commerce-button secondary"
              disabled={busy}
              onClick={loadSavedCart}
            >
              {busy ? "Loading…" : "Load saved cart"}
            </button>
          </div>
        </section>
      ) : (
        <div className="commerce-grid">
          <form className="commerce-card commerce-form" onSubmit={review}>
            <h2>Delivery details</h2>
            <label>Payment method
              <select value={paymentMethod} disabled={busy} onChange={event => { setPaymentMethod(event.target.value); setQuoted(null); }}>
                <option value="cash_on_delivery">Cash on delivery</option>
                {paymentOptions.easypaisa && <option value="easypaisa">Easypaisa{paymentOptions.environment === "sandbox" ? " (test mode)" : ""}</option>}
              </select>
            </label>
            <p>
              <Link to="/account/addresses">Manage saved addresses</Link>
            </p>
            {!!user.savedAddresses?.length && (
              <label>
                Saved address
                <select
                  disabled={busy}
                  value={savedAddressId}
                  onChange={(event) => {
                    const id = event.target.value;
                    setSavedAddressId(id);
                    setAddress(
                      id
                        ? {
                            ...user.savedAddresses.find(
                              (row) => row._id === id,
                            ),
                          }
                        : blankAddress(user),
                    );
                    setQuoted(null);
                  }}
                >
                  <option value="">Use a different address</option>
                  {user.savedAddresses.map((row) => (
                    <option key={row._id} value={row._id}>
                      {row.label} — {row.city}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <AddressFields
              value={address}
              onChange={changeAddress}
              disabled={busy}
            />
            <p className="commerce-muted">
              This delivery address stays on the order. Save reusable addresses
              in your account.
            </p>
            <label>
              Coupon code (optional)
              <input value={couponCode} maxLength={24} disabled={busy}
                placeholder="WELCOME10" autoComplete="off" spellCheck={false}
                onChange={(event) => { setCouponCode(event.target.value.toUpperCase()); setQuoted(null); setError(""); }} />
            </label>
            <p className="commerce-muted">Enter one code, then review your order to apply it. Discounts apply to items; delivery is calculated separately.</p>
            {couponCode && <button type="button" className="commerce-button secondary" disabled={busy}
              onClick={() => { setCouponCode(""); setQuoted(null); setError(""); }}>Remove coupon</button>}
            <button className="commerce-button" disabled={busy} type="submit">
              {busy ? "Checking availability…" : "Review order total"}
            </button>
          </form>
          <aside
            ref={summaryRef}
            tabIndex={-1}
            aria-label="Order summary"
            className="commerce-card"
          >
            <div className="commerce-row">
              <h2>Your order</h2>
              <button onClick={openCart} disabled={busy}>
                Edit cart
              </button>
            </div>
            {!quoteMatches ? (
              <p>
                Review your delivery details to check current prices,
                availability and delivery charges.
              </p>
            ) : (
              <>
                {quoted.result.items.map((item) => (
                  <div
                    className="commerce-review-line"
                    key={`${item.product}:${item.variantId}`}
                  >
                    <div>
                      <strong>{item.name}</strong>
                      <p>
                        {item.optionName} · Qty {item.quantity}
                      </p>
                    </div>
                    <span>{money(item.price * item.quantity)}</span>
                  </div>
                ))}
                <dl className="commerce-totals">
                  <div>
                    <dt>Items</dt>
                    <dd>{money(quoted.result.subtotal)}</dd>
                  </div>
                  {Number(quoted.result.discount) > 0 && <div>
                    <dt>Coupon {quoted.result.coupon?.code}</dt>
                    <dd>−{money(quoted.result.discount)}</dd>
                  </div>}
                  <div>
                    <dt>Delivery</dt>
                    <dd>{money(quoted.result.deliveryFee)}</dd>
                  </div>
                  <div className="commerce-grand">
                    <dt>Total</dt>
                    <dd>{money(quoted.result.total)}</dd>
                  </div>
                </dl>
                {quoted.result.shippingQuote && <p className="commerce-muted">Estimated delivery: {quoted.result.shippingQuote.minDays}–{quoted.result.shippingQuote.maxDays} working days after dispatch.</p>}
                <p className="commerce-notice">
                  {paymentMethod === "easypaisa" ? "Next, authorize payment from your Easypaisa mobile account. We will dispatch after verification." : "Cash on delivery. Pay when your order arrives."}
                </p>
                <button
                  className="commerce-button"
                  disabled={busy}
                  onClick={() => send()}
                >
                  {busy
                    ? "Placing your order…"
                    : `Place order · ${money(quoted.result.total)}`}
                </button>
              </>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}