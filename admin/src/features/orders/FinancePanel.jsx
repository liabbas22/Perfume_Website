import { useCallback, useEffect, useRef, useState } from "react";
import { request } from "../../api/adminApi";
import { money } from "../../utils/format";
import Button from "../../components/ui/Button";

function ReturnActions({ row, order, busy, onSave }) {
  const actions =
    row.status === "requested"
      ? ["approve", "reject"]
      : row.status === "approved"
        ? ["receive"]
        : row.status === "refund_pending"
          ? ["refund_complete", "refund_failed"]
          : [];
  const [action, setAction] = useState(actions[0] || ""),
    [note, setNote] = useState("");
  const [reference, setReference] = useState(""),
    [confirmed, setConfirmed] = useState(false);
  const [restock, setRestock] = useState(row.lines.map(() => false));
  return (
    <article className="p-4 mt-4 border rounded-lg border-slate-200">
      <h4 className="font-bold">
        {row.kind.replaceAll("_", " ")} · {row.status.replaceAll("_", " ")} ·{" "}
        {money(row.amount)}
      </h4>
      <p className="mt-2">{row.reason}</p>
      <p>{row.note}</p>
      {row.refundReference && <p>Refund receipt: {row.refundReference}</p>}
      <ul className="mt-2">
        {row.lines.map((line) => (
          <li key={line.index}>
            {order.items[line.index]?.name} × {line.quantity} ·{" "}
            {money(line.amount)}
            {line.restocked ? " · Restocked" : ""}
          </li>
        ))}
      </ul>
      {!!actions.length && (
        <form
          className="grid gap-3 mt-4"
          onSubmit={(event) => {
            event.preventDefault();
            onSave(row._id, {
              action,
              revision: row.revision,
              note,
              reference,
              confirmed,
              restock,
            });
          }}
        >
          <fieldset disabled={busy} className="grid gap-3">
            <label>
              Next return action
              <select
                aria-label="Next return action"
                className="field"
                value={action}
                onChange={(event) => {
                  setAction(event.target.value);
                  setConfirmed(false);
                }}
              >
                {actions.map((value) => (
                  <option key={value} value={value}>
                    {value.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Customer-visible update
              <textarea
                className="field"
                required
                minLength={3}
                maxLength={500}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </label>
            {action === "receive" && (
              <>
                <p>
                  Inspect every item. Restock only sealed, saleable products.
                  Unchecked items stay out of available stock.
                </p>
                {row.lines.map((line, index) => (
                  <label key={line.index}>
                    <input
                      type="checkbox"
                      checked={restock[index]}
                      onChange={(event) =>
                        setRestock((values) =>
                          values.map((value, i) =>
                            i === index ? event.target.checked : value,
                          ),
                        )
                      }
                    />{" "}
                    Restock {order.items[line.index]?.name} × {line.quantity}
                  </label>
                ))}
                <label>
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(event) => setConfirmed(event.target.checked)}
                    required
                  />{" "}
                  I have physically received and inspected these items.
                </label>
              </>
            )}
            {action === "refund_complete" && (
              <>
                <p className="p-3 rounded bg-amber-50">
                  First process {money(row.amount)} through Easypaisa merchant
                  support/portal, or complete the COD repayment. This form only
                  records an already completed refund; it does not transfer
                  money.
                </p>
                <label>
                  Completed refund receipt / reference
                  <input
                    className="field"
                    minLength={6}
                    maxLength={120}
                    required
                    value={reference}
                    onChange={(event) => setReference(event.target.value)}
                  />
                </label>
                <label>
                  <input
                    type="checkbox"
                    required
                    checked={confirmed}
                    onChange={(event) => setConfirmed(event.target.checked)}
                  />{" "}
                  I verified the exact amount was refunded to the original payer
                  and have its receipt.
                </label>
              </>
            )}
            <Button type="submit" disabled={busy}>
              Save return update
            </Button>
          </fieldset>
        </form>
      )}
    </article>
  );
}
export default function FinancePanel({ order, token, onUpdated }) {
  const [data, setData] = useState(null),
    [error, setError] = useState("");
  const [busy, setBusy] = useState(false),
    lock = useRef(false);
  const [kind, setKind] = useState("cancel_before_dispatch"),
    [reason, setReason] = useState("");
  const [reviewConfirmed, setReviewConfirmed] = useState(false);
  const storageKey = `perfume-admin-finance:${order._id}`;
  const [pending, setPending] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(storageKey) || "null");
    } catch {
      return { unreadable: true };
    }
  });
  const load = useCallback(async () => {
    const result = await request(`/finance/${order._id}`, { token });
    setData(result);
  }, [order._id, token]);
  useEffect(() => {
    let active = true;
    request(`/finance/${order._id}`, { token })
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
  async function send(path, body, retry = false) {
    if (lock.current || pending?.unreadable) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const command = retry
        ? pending
        : { path, body: { ...body, actionKey: window.crypto.randomUUID() } };
      if (!command.path.startsWith(`/finance/${order._id}/`))
        throw new Error("Saved action belongs to another order.");
      const saved = JSON.stringify(command);
      sessionStorage.setItem(storageKey, saved);
      if (sessionStorage.getItem(storageKey) !== saved)
        throw new Error("Enable session storage before saving.");
      setPending(command);
      await request(command.path, {
        token,
        method: "POST",
        body: command.body,
      });
      sessionStorage.removeItem(storageKey);
      setPending(null);
      setReason("");
      await load();
      const latest = await request(`/orders/${order._id}`, { token });
      onUpdated?.(latest);
    } catch (failure) {
      setError(failure.message);
      if ([400, 403, 404, 409, 422].includes(failure.status)) {
        sessionStorage.removeItem(storageKey);
        setPending(null);
        await load().catch(() => {});
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <section
      aria-label="Payment and return management"
      className="p-4 mb-5 border rounded-lg border-slate-200"
    >
      <h3 className="font-extrabold">Payments &amp; returns</h3>
      {error && (
        <p role="alert" className="mt-2 text-red-700">
          {error}
        </p>
      )}
      {!data ? (
        <Button
          onClick={() => load().catch((failure) => setError(failure.message))}
        >
          Load finance details
        </Button>
      ) : (
        <>
          <p className="mt-2">
            Received {money(data.paidAmount)} · Refunded{" "}
            {money(data.refundedAmount)} · Net {money(data.netReceived)}
          </p>
          {data.payment && (
            <div className="mt-3">
              <p>
                Easypaisa ({data.payment.environment}): {data.payment.state} ·{" "}
                {data.payment.reference}
              </p>
              <p>{data.payment.issue}</p>
              <Button
                disabled={busy || !!pending}
                onClick={() => send(`/finance/${order._id}/payment/check`, {})}
              >
                Check with Easypaisa
              </Button>
            </div>
          )}
          {data.paymentReview && (
            <p className="mt-3 text-amber-800">
              Payment review required. Do not dispatch or charge again.
              Reconcile the merchant statement; a cancelled order with a
              verified received payment can use Payment refund below.
            </p>
          )}
          {data.paymentReview && order.orderStatus !== "cancelled" && (
            <div className="grid gap-2 mt-3">
              <label>
                <input
                  type="checkbox"
                  checked={reviewConfirmed}
                  disabled={busy || !!pending}
                  onChange={(event) => setReviewConfirmed(event.target.checked)}
                />{" "}
                I reviewed the merchant record and want to re-verify this
                payment before resuming fulfillment.
              </label>
              <Button
                disabled={!reviewConfirmed || busy || !!pending}
                onClick={() =>
                  send(`/finance/${order._id}/payment/resolve`, {
                    confirmed: true,
                  })
                }
              >
                Re-verify and resolve payment review
              </Button>
            </div>
          )}
          {pending ? (
            <div className="mt-4">
              <p>
                {pending.unreadable
                  ? "Saved action is unreadable. Reconcile this order before clearing saved data."
                  : "Confirm the saved action before making another update."}
              </p>
              {!pending.unreadable && (
                <Button disabled={busy} onClick={() => send(null, null, true)}>
                  Retry saved finance action
                </Button>
              )}
            </div>
          ) : null}
          {data.returns.map((row) => (
            <ReturnActions
              key={`${row._id}:${row.revision}`}
              row={row}
              order={order}
              busy={busy || !!pending}
              onSave={(id, body) =>
                send(`/finance/${order._id}/returns/${id}`, body)
              }
            />
          ))}
          {!data.returns.some(
            (row) => !["completed", "rejected"].includes(row.status),
          ) && (
            <form
              className="grid gap-3 mt-4"
              onSubmit={(event) => {
                event.preventDefault();
                send(`/finance/${order._id}/admin-returns`, { kind, reason });
              }}
            >
              <fieldset disabled={busy || !!pending} className="grid gap-3">
                <label>
                  Whole-order operation
                  <select
                    className="field"
                    value={kind}
                    onChange={(event) => setKind(event.target.value)}
                  >
                    <option value="cancel_before_dispatch">
                      Cancel paid order before dispatch — refund including
                      delivery
                    </option>
                    <option value="courier_return">
                      Receive courier return — inspect goods before refund
                    </option>
                    <option value="payment_refund">
                      Refund verified payment on cancelled order
                    </option>
                  </select>
                </label>
                <label>
                  Reason
                  <textarea
                    required
                    className="field"
                    minLength={3}
                    maxLength={500}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                  />
                </label>
                <Button type="submit" disabled={busy || !!pending}>
                  Open return / refund case
                </Button>
              </fieldset>
            </form>
          )}
        </>
      )}
    </section>
  );
}
