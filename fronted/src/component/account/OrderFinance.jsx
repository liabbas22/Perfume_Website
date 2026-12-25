import { useCallback, useEffect, useRef, useState } from "react";
import { money, storeRequest } from "../../services/storeApi";

export default function OrderFinance({ order, token, onChanged }) {
  const [data, setData] = useState(null),
    [error, setError] = useState("");
  const [busy, setBusy] = useState(false),
    lock = useRef(false);
  const [mobile, setMobile] = useState("");
  const [reason, setReason] = useState("");
  const [quantities, setQuantities] = useState({});
  const storageKey = `perfume-return:${order._id}`;
  const [pending, setPending] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(storageKey) || "null");
    } catch {
      return { unreadable: true };
    }
  });
  const load = useCallback(async () => {
    const result = await storeRequest(`/finance/${order._id}`, { token });
    setData(result);
  }, [order._id, token]);
  useEffect(() => {
    let active = true;
    storeRequest(`/finance/${order._id}`, { token })
      .then((result) => {
        if (active) setData(result);
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      });
    return () => {
      active = false;
    };
  }, [order._id, token]);
  async function payment(action) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await storeRequest(`/finance/${order._id}/payment/${action}`, {
        token,
        method: "POST",
        timeout: 105000,
        body: action === "start" ? { mobile } : {},
      });
      await load();
      onChanged?.();
    } catch (failure) {
      setError(failure.message);
      try {
        await load();
      } catch {
        /* Keep the recovery buttons visible. */
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function requestReturn(event, retry = false) {
    event?.preventDefault();
    if (lock.current || pending?.unreadable) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const body = retry
        ? pending
        : {
            actionKey: window.crypto.randomUUID(),
            reason,
            lines: order.items
              .map((_, index) => ({
                index,
                quantity: Number(quantities[index] || 0),
              }))
              .filter((line) => line.quantity > 0),
          };
      const saved = JSON.stringify(body);
      sessionStorage.setItem(storageKey, saved);
      if (sessionStorage.getItem(storageKey) !== saved)
        throw new Error("Enable session storage to submit a return safely.");
      setPending(body);
      await storeRequest(`/finance/${order._id}/returns`, {
        token,
        method: "POST",
        body,
      });
      sessionStorage.removeItem(storageKey);
      setPending(null);
      setReason("");
      setQuantities({});
      await load();
    } catch (failure) {
      setError(failure.message);
      if ([400, 403, 404, 409, 422].includes(failure.status)) {
        sessionStorage.removeItem(storageKey);
        setPending(null);
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const remaining = (index) =>
    Math.max(
      0,
      order.items[index].quantity -
        (data?.returns || [])
          .filter((row) => row.status !== "rejected")
          .reduce(
            (sum, row) =>
              sum +
              row.lines
                .filter((line) => line.index === index)
                .reduce((n, line) => n + line.quantity, 0),
            0,
          ),
    );
  const activeReturn = data?.returns?.some(
    (row) => !["completed", "rejected"].includes(row.status),
  );
  return (
    <section
      className="commerce-card"
      aria-label="Payments and returns"
      style={{ marginTop: 24 }}
    >
      <h2>Payments &amp; returns</h2>
      {error && (
        <p role="alert" className="commerce-error">
          {error}
        </p>
      )}
      {!data ? (
        <button
          className="commerce-button secondary"
          onClick={() => load().catch((failure) => setError(failure.message))}
        >
          Load payment details
        </button>
      ) : (
        <>
          <p>
            Payment received: {money(data.paidAmount)} · Refunded:{" "}
            {money(data.refundedAmount)}
          </p>
          {data.paymentReview && (
            <p role="alert">
              Your payment needs store review. Please contact us before making
              another payment.
            </p>
          )}
          {data.payment && (
            <div className="commerce-form">
              <h3>
                Easypaisa{" "}
                {data.payment.environment === "sandbox" ? "— test mode" : ""}
              </h3>
              <p role="status">
                Payment: {data.payment.state.replaceAll("_", " ")} ·{" "}
                {money(data.payment.amount)}
              </p>
              <p>{data.payment.issue}</p>
              {data.payment.canStart ? (
                <>
                  <label>
                    Easypaisa mobile account number
                    <input
                      type="tel"
                      inputMode="numeric"
                      placeholder="03xxxxxxxxx"
                      maxLength={11}
                      value={mobile}
                      disabled={busy}
                      onChange={(event) => setMobile(event.target.value)}
                    />
                  </label>
                  <p>
                    Approve the request through Easypaisa on your phone. Never
                    enter your PIN or OTP on this website. An unstarted payment
                    reservation expires after 30 minutes.
                  </p>
                  <button
                    className="commerce-button"
                    disabled={busy || !/^03\d{9}$/.test(mobile)}
                    onClick={() => payment("start")}
                  >
                    {busy
                      ? "Checking payment…"
                      : `Pay with Easypaisa · ${money(data.payment.amount)}`}
                  </button>
                  <button
                    className="commerce-button secondary"
                    disabled={busy}
                    onClick={() => payment("cancel")}
                  >
                    Cancel unpaid order
                  </button>
                </>
              ) : (
                <>
                  <button
                    className="commerce-button secondary"
                    disabled={busy}
                    onClick={() => payment("check")}
                  >
                    {busy ? "Checking payment…" : "Check payment status"}
                  </button>
                  {["failed", "cancelled"].includes(data.payment.state) ? (
                    <p>
                      This order is cancelled. Add the items to your cart and
                      place a new order to try again.
                    </p>
                  ) : (
                    data.payment.state !== "paid" && (
                      <p>
                        If your wallet was debited, do not pay again. The store
                        will reconcile this order.
                      </p>
                    )
                  )}
                </>
              )}
            </div>
          )}
          <p>
            Online return requests are available for {data.returnWindowDays}{" "}
            days after recorded delivery. Approval follows inspection. Item
            refunds include the original coupon discount; delivery charges are
            excluded from customer returns.
          </p>
          {data.returns.map((row) => (
            <article
              key={row._id}
              className="commerce-card"
              style={{ marginTop: 12 }}
            >
              <strong>
                Return: {row.status.replaceAll("_", " ")} · {money(row.amount)}
              </strong>
              <p>{row.reason}</p>
              <p>{row.note}</p>
              <ul>
                {row.lines.map((line) => (
                  <li key={line.index}>
                    {order.items[line.index]?.name} × {line.quantity}
                  </li>
                ))}
              </ul>
              {row.refundReference && (
                <p>Refund reference: {row.refundReference}</p>
              )}
            </article>
          ))}
          {pending ? (
            <div role="status">
              <p>
                {pending.unreadable
                  ? "Saved return details could not be read. Contact the store before clearing this tab's saved data."
                  : "A return request needs confirmation. Retry the saved request."}
              </p>
              {!pending.unreadable && (
                <button
                  className="commerce-button"
                  disabled={busy}
                  onClick={() => requestReturn(null, true)}
                >
                  Retry saved return
                </button>
              )}
            </div>
          ) : (
            !activeReturn &&
            order.orderStatus === "delivered" &&
            order.paymentStatus === "paid" && (
              <form className="commerce-form" onSubmit={requestReturn}>
                <h3>Request a return</h3>
                {order.items.map((item, index) => (
                  <label key={index}>
                    {item.name} {item.optionName} — return quantity
                    <input
                      type="number"
                      min="0"
                      max={remaining(index)}
                      step="1"
                      value={quantities[index] || 0}
                      disabled={busy}
                      onChange={(event) =>
                        setQuantities((values) => ({
                          ...values,
                          [index]: event.target.value,
                        }))
                      }
                    />
                  </label>
                ))}
                <label>
                  Reason
                  <textarea
                    minLength={3}
                    maxLength={500}
                    required
                    value={reason}
                    disabled={busy}
                    onChange={(event) => setReason(event.target.value)}
                  />
                </label>
                <button
                  className="commerce-button"
                  disabled={busy}
                  type="submit"
                >
                  Submit return request
                </button>
              </form>
            )
          )}
        </>
      )}
    </section>
  );
}
