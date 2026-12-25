import { useEffect, useRef, useState } from "react";
import { adminApi } from "../../api/adminApi";
import Button from "../../components/ui/Button";
import { dateTime, money, titleCase } from "../../utils/format";
const nextStatuses = {
  booked: ["picked_up", "cancelled"],
  picked_up: ["in_transit", "out_for_delivery", "returning"],
  in_transit: ["out_for_delivery", "delivery_failed", "returning"],
  out_for_delivery: ["delivered", "delivery_failed", "returning"],
  delivery_failed: ["in_transit", "out_for_delivery", "returning"],
  returning: ["returned"],
  delivered: [],
  returned: [],
  cancelled: [],
};
function actionKey() {
  if (!window.crypto?.getRandomValues)
    throw new Error("Use an updated browser to save courier updates safely.");
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  return [...bytes].map((n) => n.toString(16).padStart(2, "0")).join("");
}
const blank = () => ({
  courier: "",
  trackingNumber: "",
  bookingReference: "",
  service: "Standard",
  confirmedBooked: false,
});
export default function ShipmentPanel({ order, token, onUpdated }) {
  const storageKey = `perfume-shipment-v7:${order._id}`;
  const [tracking, setTracking] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [booking, setBooking] = useState(blank),
    [status, setStatus] = useState(""),
    [note, setNote] = useState(""),
    [confirmedCancelled, setConfirmedCancelled] = useState(false);
  const [pending, setPending] = useState(null),
    [storageError, setStorageError] = useState("");
  const [reload, setReload] = useState(0),
    [notice, setNotice] = useState("");
  const working = useRef(false),
    alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw);
        if (
          !["book", "event"].includes(saved.kind) ||
          !/^[a-zA-Z0-9_-]{16,128}$/.test(saved.body?.actionKey)
        )
          throw new Error("Invalid saved request");
        setPending(saved);
      }
    } catch {
      setStorageError(
        "Saved shipment request cannot be read. Check the saved tracking history before clearing this tab’s shipment session data.",
      );
    }
    return () => {
      alive.current = false;
    };
  }, [storageKey]);
  useEffect(() => {
    let current = true;
    setTracking(null);
    adminApi
      .getTracking(order._id, token)
      .then((data) => {
        if (current) {
          setTracking(data);
          setStatus(nextStatuses[data.shipment?.status]?.[0] || "");
        }
      })
      .catch((e) => {
        if (current) setError(e.message);
      });
    return () => {
      current = false;
    };
  }, [
    order._id,
    order.shipmentStatus,
    order.orderStatus,
    order.paymentStatus,
    token,
    reload,
  ]);
  async function send(action) {
    if (working.current || storageError) return;
    working.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    let sent = false;
    try {
      const encoded = JSON.stringify(action);
      sessionStorage.setItem(storageKey, encoded);
      if (sessionStorage.getItem(storageKey) !== encoded)
        throw new Error("Enable session storage before saving courier updates");
      setPending(action);
      sent = true;
      const result =
        action.kind === "book"
          ? await adminApi.bookShipment(order._id, action.body, token)
          : await adminApi.updateTracking(
              order._id,
              action.shipmentId,
              action.body,
              token,
            );
      sessionStorage.removeItem(storageKey);
      if (alive.current) {
        setPending(null);
        setBooking(blank());
        setNote("");
        setConfirmedCancelled(false);
        setNotice("Courier update saved.");
        setReload((n) => n + 1);
        onUpdated?.(result.order);
      }
    } catch (e) {
      if (alive.current) {
        setError(
          sent
            ? `${e.message} If the result is uncertain, retry the saved request below.`
            : "Enable browser session storage before saving courier updates.",
        );
        if ([400, 403, 404, 409, 422].includes(e.status)) {
          try {
            sessionStorage.removeItem(storageKey);
            setPending(null);
            setReload((n) => n + 1);
          } catch {
            /* Keep recovery available. */
          }
        }
      }
    } finally {
      working.current = false;
      if (alive.current) setBusy(false);
    }
  }
  const shipment = tracking?.shipment;
  function start(kind, body, shipmentId) {
    try {
      send({ kind, shipmentId, body: { ...body, actionKey: actionKey() } });
    } catch (failure) {
      setError(failure.message);
    }
  }
  const canBook =
    tracking &&
    (!shipment || shipment.status === "cancelled") &&
    ["confirmed", "preparing"].includes(tracking.orderStatus) &&
    !order.paymentReview &&
    (order.paymentMethod === "easypaisa"
      ? tracking.paymentStatus === "paid"
      : ["pending", "paid"].includes(tracking.paymentStatus));
  return (
    <section className="mb-5 rounded-lg border border-slate-200 p-4">
      <h3 className="text-base font-extrabold">Courier booking & tracking</h3>
      <p className="mt-2 text-sm text-slate-600">
        Book in your courier portal first, then record its consignment number
        here. Updates below are entered by store staff.
      </p>
      <p className="mt-2 text-sm font-bold">
        Courier amount to collect:{" "}
        {money(
          order.paymentMethod !== "easypaisa" &&
            order.paymentStatus === "pending"
            ? order.total
            : 0,
        )}
        . Paid Easypaisa orders must be booked as prepaid.
      </p>
      <p className="mt-2 text-sm">
        Customer shipping charge: {money(order.deliveryFee)}. Existing order
        totals are fixed.
      </p>
      {(error || storageError) && (
        <p role="alert" className="mt-3 text-red-700">
          {storageError || error}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-3 text-emerald-700">
          {notice}
        </p>
      )}
      {!tracking && <p className="mt-3">Loading shipment…</p>}
      {shipment && (
        <div className="mt-4 rounded bg-slate-50 p-3">
          <p className="font-bold">
            {shipment.courier} · {shipment.trackingNumber}
          </p>
          <p>
            {titleCase(shipment.status)} · {shipment.service}
          </p>
          <ol className="mt-3 grid gap-2 text-sm">
            {shipment.events.map((event, i) => (
              <li key={i}>
                <strong>{titleCase(event.status)}</strong> ·{" "}
                {dateTime(event.recordedAt)}
                {event.note && <p>{event.note}</p>}
              </li>
            ))}
          </ol>
          {["returning", "returned"].includes(shipment.status) && (
            <p className="mt-3 text-amber-700">
              Return needs manual reconciliation. Stock, refund and payment have
              not been changed.
            </p>
          )}
          {shipment.status === "delivered" &&
            order.paymentMethod !== "easypaisa" && (
              <p className="mt-3">
                Confirm COD collection separately before marking payment paid.
              </p>
            )}
        </div>
      )}
      {pending ? (
        <div className="mt-4">
          <p>
            A saved request needs confirmation. Retry it before making another
            update.
          </p>
          <Button
            disabled={busy || !!storageError}
            onClick={() => send(pending)}
          >
            {busy ? "Checking…" : "Retry saved shipment request"}
          </Button>
        </div>
      ) : canBook ? (
        <form
          className="mt-4 grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            start("book", booking);
          }}
        >
          <fieldset
            disabled={busy || !!storageError}
            className="grid gap-3 sm:grid-cols-2"
          >
            {[
              ["courier", "Courier name", 60],
              ["trackingNumber", "Tracking number", 80],
              ["bookingReference", "Booking reference (optional)", 80],
              ["service", "Courier service", 60],
            ].map(([field, label, max]) => (
              <label key={field}>
                {label}
                <input
                  className="field"
                  value={booking[field]}
                  required={field !== "bookingReference"}
                  maxLength={max}
                  onChange={(e) =>
                    setBooking({ ...booking, [field]: e.target.value })
                  }
                />
              </label>
            ))}
            <label className="flex gap-2 sm:col-span-2">
              <input
                type="checkbox"
                checked={booking.confirmedBooked}
                required
                onChange={(e) =>
                  setBooking({ ...booking, confirmedBooked: e.target.checked })
                }
              />
              I have already booked this parcel in the courier portal.
            </label>
            <Button type="submit">Record courier booking</Button>
          </fieldset>
        </form>
      ) : shipment && nextStatuses[shipment.status]?.length ? (
        <form
          className="mt-4 grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            start(
              "event",
              { status, note, revision: shipment.revision, confirmedCancelled },
              shipment.id,
            );
          }}
        >
          <fieldset disabled={busy || !!storageError} className="grid gap-3">
            <label>
              Next courier status
              <select
                className="field"
                required
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {nextStatuses[shipment.status].map((value) => (
                  <option key={value} value={value}>
                    {titleCase(value)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Customer-visible update (optional)
              <textarea
                className="field"
                value={note}
                maxLength={300}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            {status === "cancelled" && (
              <label className="flex gap-2">
                <input
                  type="checkbox"
                  required
                  checked={confirmedCancelled}
                  onChange={(e) => setConfirmedCancelled(e.target.checked)}
                />
                I cancelled this consignment in the courier portal.
              </label>
            )}
            <Button type="submit">Save tracking update</Button>
          </fieldset>
        </form>
      ) : tracking && !shipment ? (
        <p className="mt-3">
          Confirm the order and verify its online payment before recording a
          courier booking.
        </p>
      ) : null}
      {!!tracking?.previousShipments?.length && (
        <details className="mt-4">
          <summary>Previous bookings</summary>
          {tracking.previousShipments.map((row) => (
            <p key={row.id}>
              {row.courier} · {row.trackingNumber} · {titleCase(row.status)}
            </p>
          ))}
        </details>
      )}
      <Button
        type="button"
        variant="text"
        className="mt-3"
        disabled={busy}
        onClick={() => {
          setError("");
          setReload((n) => n + 1);
        }}
      >
        Refresh tracking
      </Button>
    </section>
  );
}
