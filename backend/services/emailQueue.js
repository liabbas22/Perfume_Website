import EmailJob from "../models/EmailJob.js";
import User from "../models/User.js";
import { emailEnabled } from "./emailTransport.js";
import { encryptMail, storefrontOrigin, validEmail } from "./emailSecurity.js";
import { orderEmail } from "./emailTemplates.js";

export async function queueEmail({ id, kind, message, deadline = null, actionDigest = null }, session) {
  await EmailJob.updateOne({ _id: id }, { $setOnInsert: {
    kind, payload: encryptMail(message), deadline, actionDigest,
    status: "pending", attempts: 0, availableAt: new Date(),
  } }, { upsert: true, session });
}
export async function queueOrderConfirmation(order, session) {
  if (!emailEnabled()) return;
  const customer = await User.findById(order.user).select("name email").session(session);
  if (!customer || !validEmail(customer.email)) throw new Error("Order customer email is unavailable");
  await queueEmail({
    id: `order-${order._id}`, kind: "order",
    message: orderEmail({ email: customer.email, name: customer.name, order,
      url: `${storefrontOrigin()}/account/orders/${order._id}` }),
  }, session);
}