import { money, statusLabel } from "../../services/storeApi";
export default function OrderSummary({ order }) {
  const address = order.deliveryAddress || {};
  return (
    <div className="commerce-grid">
      <section className="commerce-card">
        <h2>Order details</h2>
        <p className="commerce-order-number">
          {order.orderNumber || order._id}
        </p>
        <div className="commerce-row">
          <span className="commerce-badge">
            {statusLabel(order.orderStatus)}
          </span>
          <span>
            {order.createdAt
              ? new Date(order.createdAt).toLocaleDateString("en-PK")
              : ""}
          </span>
        </div>
        {(order.items || []).map((item, index) => (
          <article
            className="commerce-cart-line"
            key={`${item.product}-${item.variantId || index}`}
          >
            {item.image && <img src={item.image} alt={item.name} />}
            <div>
              <h3>{item.name}</h3>
              <p>{item.optionName}</p>
              {item.sku && <small>SKU: {item.sku}</small>}
              <p>
                {item.quantity} × {money(item.price)}
              </p>
            </div>
            <strong>{money(item.price * item.quantity)}</strong>
          </article>
        ))}
        <dl className="commerce-totals">
          <div>
            <dt>Subtotal</dt>
            <dd>{money(order.subtotal)}</dd>
          </div>
          {Number(order.discount) > 0 && (
            <div>
              <dt>Discount{order.coupon?.code ? ` (${order.coupon.code})` : ""}</dt>
              <dd>−{money(order.discount)}</dd>
            </div>
          )}
          <div>
            <dt>Delivery</dt>
            <dd>{money(order.deliveryFee)}</dd>
          </div>
          <div className="commerce-grand">
            <dt>Total</dt>
            <dd>{money(order.total)}</dd>
          </div>
        </dl>
      </section>
      <aside className="commerce-card">
        <h2>Delivery address</h2>
        <p>
          {address.fullName}
          <br />
          {address.phone}
          <br />
          {address.line1}
          <br />
          {address.line2}
          {address.line2 && <br />}
          {[address.area, address.city].filter(Boolean).join(", ")}
        </p>
        {address.instructions && <p>{address.instructions}</p>}
        <h3>Payment</h3>
        <p>
          {statusLabel(order.paymentMethod)} ·{" "}
          {statusLabel(order.paymentStatus)}
        </p>
        {order.orderStatus === "cancelled" && (
          <p className="commerce-notice">This order was cancelled.</p>
        )}
      </aside>
    </div>
  );
}