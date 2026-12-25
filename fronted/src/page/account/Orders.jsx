import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { money, statusLabel, storeRequest } from "../../services/storeApi";
export default function Orders() {
  const { token } = useAuth();
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState({ loading: true, error: "", orders: [] });
  useEffect(() => {
    const controller = new AbortController();
    setState({ loading: true, error: "", orders: [] });
    storeRequest("/orders/my", { token, signal: controller.signal })
      .then((orders) => {
        if (!Array.isArray(orders))
          throw new Error("Could not read your orders.");
        if (!controller.signal.aborted)
          setState({ loading: false, error: "", orders });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({ loading: false, error: error.message, orders: [] });
      });
    return () => controller.abort();
  }, [token, revision]);
  return (
    <section>
      <div className="commerce-row">
        <h2>Your orders</h2>
        <button
          disabled={state.loading}
          onClick={() => setRevision((value) => value + 1)}
        >
          Refresh
        </button>
      </div>
      {state.loading ? (
        <p role="status">Loading your orders…</p>
      ) : state.error ? (
        <p role="alert" className="commerce-error">
          {state.error}
        </p>
      ) : !state.orders.length ? (
        <div className="commerce-card">
          <h3>No orders yet</h3>
          <p>Your fragrances are waiting.</p>
          <Link to="/products">Explore the collection</Link>
        </div>
      ) : (
        <div className="commerce-order-list">
          {state.orders.map((order) => (
            <article className="commerce-card" key={order._id}>
              <div className="commerce-row">
                <h3 className="commerce-order-number">
                  {order.orderNumber || order._id}
                </h3>
                <span className="commerce-badge">
                  {statusLabel(order.orderStatus)}
                </span>
              </div>
              <p>
                {new Date(order.createdAt).toLocaleDateString("en-PK")} ·{" "}
                {(order.items || []).reduce(
                  (sum, item) => sum + item.quantity,
                  0,
                )}{" "}
                items · {money(order.total)}
              </p>
              <Link to={`/account/orders/${order._id}`}>
                View order details
              </Link>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
