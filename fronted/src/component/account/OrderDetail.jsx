import OrderFinance from "../../component/account/OrderFinance";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { storeRequest } from "../../services/storeApi";
import OrderSummary from "../../component/account/OrderSummary";
export default function OrderDetail({ confirmation = false }) {
  const { id } = useParams();
  const { token } = useAuth();
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState({ loading: true, error: "", order: null });
  useEffect(() => {
    const controller = new AbortController();
    setState({ loading: true, error: "", order: null });
    if (!/^[a-f\d]{24}$/i.test(id)) {
      setState({
        loading: false,
        error: "Invalid order reference.",
        order: null,
      });
      return () => controller.abort();
    }
    storeRequest(`/orders/${id}`, { token, signal: controller.signal })
      .then((order) => {
        if (!order._id || !Array.isArray(order.items))
          throw new Error("Could not read this order.");
        if (!controller.signal.aborted)
          setState({ loading: false, error: "", order });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({ loading: false, error: error.message, order: null });
      });
    return () => controller.abort();
  }, [id, token, revision]);
  const content = (
    <>
      <header className="commerce-heading">
        <p className="commerce-eyebrow">
          {confirmation ? "Thank you for shopping with us" : "Your order"}
        </p>
        <h1>
          {confirmation && state.order
            ? "Your order has been received"
            : "Order details"}
        </h1>
      </header>
      {state.loading && <p role="status">Loading order details…</p>}
      {state.error && (
        <div role="alert">
          <p className="commerce-error">{state.error}</p>
          <button
            className="commerce-button"
            onClick={() => setRevision((value) => value + 1)}
          >
            Try again
          </button>
        </div>
      )}
      {state.order && <><OrderSummary order={state.order} /><OrderFinance key={state.order._id} order={state.order} token={token} onChanged={() => setRevision(value => value + 1)} /></>}
      <div className="commerce-actions">
        {state.order && <Link className="commerce-button" to={`/account/orders/${id}/tracking`}>Track shipment</Link>}
        <Link to="/account/orders">All orders</Link>
        <Link to="/products">Continue shopping</Link>
      </div>
    </>
  );
  return confirmation ? (
    <main className="commerce">{content}</main>
  ) : (
    <section>{content}</section>
  );
}