import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { money, statusLabel, storeRequest } from "../../services/storeApi";
const dateLabel = (value) =>
  value
    ? new Date(value).toLocaleString("en-PK", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "";
export default function OrderTracking() {
  const { id } = useParams(),
    { token } = useAuth();
  const [reload, setReload] = useState(0),
    [state, setState] = useState({ loading: true, error: "", data: null });
  useEffect(() => {
    const controller = new AbortController();
    setState({ loading: true, error: "", data: null });
    if (!/^[a-f\d]{24}$/i.test(id)) {
      setState({
        loading: false,
        error: "Invalid order reference.",
        data: null,
      });
      return () => controller.abort();
    }
    storeRequest(`/orders/${id}/tracking`, { token, signal: controller.signal })
      .then((data) => {
        if (
          data.orderId !== id ||
          (data.shipment && !Array.isArray(data.shipment.events))
        )
          throw new Error("Could not read tracking details.");
        if (!controller.signal.aborted)
          setState({ loading: false, error: "", data });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({ loading: false, error: error.message, data: null });
      });
    return () => controller.abort();
  }, [id, token, reload]);
  const data = state.data,
    shipment = data?.shipment;
  return (
    <section>
      <header className="commerce-heading">
        <p className="commerce-eyebrow">Your fragrance journey</p>
        <h1>Track your shipment</h1>
        <p>
          Courier updates are recorded by our store. Refresh to see the latest
          saved update.
        </p>
      </header>
      {state.loading && <p role="status">Loading tracking details…</p>}
      {state.error && (
        <p className="commerce-error" role="alert">
          {state.error}
        </p>
      )}
      {data && (
        <div className="commerce-grid">
          <section className="commerce-card">
            <h2>{data.orderNumber || "Your order"}</h2>
            <p>Order: {statusLabel(data.orderStatus)}</p>
            {!shipment ? (
              <p>
                {data.orderStatus === "cancelled"
                  ? "This order was cancelled."
                  : data.orderStatus === "delivered"
                    ? "This order is marked delivered; no courier consignment was recorded."
                    : "Your courier booking has not been recorded yet. Tracking details will appear here once your parcel is booked."}
              </p>
            ) : (
              <>
                <h3>{shipment.courier}</h3>
                <dl className="commerce-totals">
                  <div>
                    <dt>Tracking number</dt>
                    <dd style={{ overflowWrap: "anywhere" }}>
                      {shipment.trackingNumber}
                    </dd>
                  </div>
                  <div>
                    <dt>Service</dt>
                    <dd>{shipment.service}</dd>
                  </div>
                  <div>
                    <dt>Courier status</dt>
                    <dd>{statusLabel(shipment.status)}</dd>
                  </div>
                </dl>
                {shipment.status === "cancelled" && (
                  <p className="commerce-notice">
                    This courier booking was cancelled. This does not
                    necessarily cancel your order; contact the store if you need
                    help.
                  </p>
                )}
                {["delivery_failed", "returning", "returned"].includes(
                  shipment.status,
                ) && (
                  <p className="commerce-notice">
                    Delivery needs attention. Please contact the store for the
                    next step.
                  </p>
                )}
                <h3>Tracking history</h3>
                <ol
                  aria-label="Shipment tracking history"
                  style={{ paddingLeft: "1.4rem" }}
                >
                  {shipment.events.map((event, index) => (
                    <li key={index} style={{ marginBottom: "1rem" }}>
                      <strong>{statusLabel(event.status)}</strong>
                      <p>
                        <time dateTime={event.recordedAt}>
                          {dateLabel(event.recordedAt)}
                        </time>
                      </p>
                      {event.note && <p>{event.note}</p>}
                    </li>
                  ))}
                </ol>
                <p className="commerce-muted">
                  Last saved update: {dateLabel(shipment.updatedAt)}
                </p>
              </>
            )}
          </section>
          <aside className="commerce-card">
            <h2>Delivery information</h2>
            <p>Shipping charge: {money(data.deliveryFee)}</p>
            {data.shippingQuote && (
              <p>
                Estimated delivery: {data.shippingQuote.minDays}–
                {data.shippingQuote.maxDays} working days after dispatch. This
                is an estimate, not a guaranteed arrival date.
              </p>
            )}
            <p>Payment: {statusLabel(data.paymentStatus)}</p>
            {!!data.previousShipments?.length && (
              <details>
                <summary>Previous courier bookings</summary>
                {data.previousShipments.map((row) => (
                  <p key={row.id}>
                    {row.courier} · {row.trackingNumber} ·{" "}
                    {statusLabel(row.status)}
                  </p>
                ))}
              </details>
            )}
          </aside>
        </div>
      )}
      <div className="commerce-actions">
        <button
          className="commerce-button"
          disabled={state.loading}
          onClick={() => setReload((n) => n + 1)}
        >
          Refresh tracking
        </button>
        <Link to={`/account/orders/${id}`}>Order details</Link>
        <Link to="/account/orders">All orders</Link>
      </div>
    </section>
  );
}
