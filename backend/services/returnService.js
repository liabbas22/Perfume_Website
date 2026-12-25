import Order from "../models/Order.js";
import Product from "../models/Product.js";
import ReturnCase from "../models/ReturnCase.js";
import { transaction, stockMutation } from "../utils/perfumeCheckout.js";
import { restoreWholeOrder } from "./paymentService.js";
import {
  fail,
  checkoutKey,
  requestHash,
  moneyMinor,
} from "../utils/checkoutRules.js";
import {
  assertCustomerReturn,
  requestedLines,
  returnText,
  publicReturn,
} from "../utils/returnRules.js";

const receivedMoney = (order) =>
  moneyMinor(
    order.paidAmount ||
      (["paid", "refunded"].includes(order.paymentStatus) ? order.total : 0),
  );
function verifyReplay(row, hash) {
  if (row.actionHash !== hash)
    fail("This request key belongs to different return details", 409);
  return publicReturn(row);
}
export async function createReturn(orderId, actor, body, admin = false) {
  const key = checkoutKey(body.actionKey),
    reason = returnText(body.reason);
  const kind = admin ? body.kind || "customer_return" : "customer_return";
  if (
    ![
      "customer_return",
      "cancel_before_dispatch",
      "courier_return",
      "payment_refund",
    ].includes(kind)
  )
    fail("Invalid return type");
  const hash = requestHash({ kind, reason, lines: body.lines || null });
  return transaction(async (session) => {
    const order = await Order.findOne({
      _id: orderId,
      ...(!admin ? { user: actor } : {}),
    }).session(session);
    if (!order) fail("Order not found", 404);
    if (order.checkoutVersion !== 3)
      fail("Legacy orders require separate reconciliation", 409);
    const existing = await ReturnCase.findOne({
      order: orderId,
      actionKey: key,
    })
      .select("+actionHash")
      .session(session);
    if (existing) return verifyReplay(existing, hash);
    const previous = await ReturnCase.find({ order: orderId }).session(session);
    if (previous.some((row) => !["completed", "rejected"].includes(row.status)))
      fail("Complete the existing return before opening another one", 409);
    if (previous.length >= 100)
      fail("Return history limit reached; contact store support", 409);
    let lines,
      shippingMinor = 0,
      status = "requested";
    if (kind === "customer_return") {
      assertCustomerReturn(order);
      lines = requestedLines(order, body.lines, previous);
    } else {
      if (previous.some((row) => row.status !== "rejected"))
        fail(
          "This whole-order action cannot follow an earlier accepted return",
          409,
        );
      if (kind === "cancel_before_dispatch") {
        if (
          !["placed", "confirmed", "preparing"].includes(order.orderStatus) ||
          (order.shipmentStatus && order.shipmentStatus !== "cancelled") ||
          order.paymentStatus !== "paid" ||
          order.paymentReview
        )
          fail(
            "Cancel the courier booking first. This action requires a paid order before dispatch",
            409,
          );
        await restoreWholeOrder(order, session);
        status = "refund_pending";
      } else if (kind === "courier_return") {
        if (
          order.shipmentStatus !== "returned" ||
          order.orderStatus !== "out_for_delivery" ||
          order.paymentReview
        )
          fail(
            "The courier must record Returned before receiving this parcel",
            409,
          );
        status = "approved";
      } else {
        if (
          order.orderStatus !== "cancelled" ||
          !order.stockRestored ||
          receivedMoney(order) <= 0
        )
          fail(
            "A payment-only refund requires a cancelled order with reconciled inventory and verified received payment",
            409,
          );
        status = "refund_pending";
      }
      lines = requestedLines(
        order,
        order.items.map((item, index) => ({ index, quantity: item.quantity })),
        previous,
      );
      shippingMinor = moneyMinor(order.deliveryFee);
      if (kind !== "courier_return") {
        order.orderStatus = "cancelled";
        order.cancelledAt ||= new Date();
        order.cancellationReason = "customer_request";
        order.cancellationNote = reason;
      }
    }
    const paid = receivedMoney(order);
    const amountMinor =
      paid > 0
        ? lines.reduce((sum, line) => sum + line.amountMinor, 0) + shippingMinor
        : 0;
    if (amountMinor > paid - moneyMinor(order.refundAmount || 0))
      fail("Return exceeds the remaining refundable payment", 409);
    const [row] = await ReturnCase.create(
      [
        {
          order: orderId,
          user: order.user,
          kind,
          reason,
          lines,
          shippingMinor,
          amountMinor,
          status,
          actionKey: key,
          actionHash: hash,
          events: [
            {
              action: "created",
              at: new Date(),
              actor,
              key,
              hash,
              note: reason,
            },
          ],
        },
      ],
      { session },
    );
    order.financeVersion = (order.financeVersion || 0) + 1;
    if (status === "refund_pending") order.refundStatus = "pending";
    await order.save({ session });
    return publicReturn(row);
  });
}
export async function updateReturn(orderId, returnId, actor, body) {
  const key = checkoutKey(body.actionKey),
    hash = requestHash({
      action: body.action,
      revision: body.revision,
      note: body.note,
      restock: body.restock,
      reference: body.reference,
      confirmed: body.confirmed,
    });
  if (
    ![
      "approve",
      "reject",
      "receive",
      "refund_complete",
      "refund_failed",
    ].includes(body.action)
  )
    fail("Invalid return action");
  return transaction(async (session) => {
    const order = await Order.findById(orderId).session(session);
    const row = await ReturnCase.findOne({
      _id: returnId,
      order: orderId,
    }).session(session);
    if (!order || !row) fail("Return not found", 404);
    const replay = row.events.find((event) => event.key === key);
    if (replay) {
      if (replay.hash !== hash)
        fail("This action key belongs to a different update", 409);
      return publicReturn(row);
    }
    if (!Number.isInteger(body.revision) || row.revision !== body.revision)
      fail("Return changed. Refresh before saving", 409);
    if (row.events.length >= 30) fail("Return history limit reached", 409);
    const note = returnText(body.note, "Update note");
    if (body.action === "approve" || body.action === "reject") {
      if (row.status !== "requested")
        fail("Only a requested return can be approved or rejected", 409);
      row.status = body.action === "approve" ? "approved" : "rejected";
    } else if (body.action === "receive") {
      if (row.status !== "approved" || body.confirmed !== true)
        fail(
          "Approve the return and confirm physical receipt and inspection first",
          409,
        );
      if (
        !Array.isArray(body.restock) ||
        body.restock.length !== row.lines.length ||
        body.restock.some((value) => typeof value !== "boolean")
      )
        fail("Choose a restock decision for every return line");
      for (let i = 0; i < row.lines.length; i++) {
        const line = row.lines[i];
        if (body.restock[i]) {
          if (order.stockRestored)
            fail("This order's inventory has already been reconciled", 409);
          const { filter, update } = stockMutation(
            { ...order.items[line.index].toObject(), quantity: line.quantity },
            true,
          );
          if (
            (await Product.updateOne(filter, update, { session }))
              .modifiedCount !== 1
          )
            fail(
              "Original product or variant is missing. Resolve inventory before restocking",
              409,
            );
          line.restocked = true;
        }
      }
      row.receivedAt = new Date();
      row.status = row.amountMinor > 0 ? "refund_pending" : "completed";
      if (row.kind === "courier_return") {
        order.orderStatus = "cancelled";
        order.cancelledAt = new Date();
        order.cancellationReason = "delivery_issue";
        // All units have now been inspected: saleable units were restocked,
        // the rest are quarantined. Generic cancellation must never add them.
        order.stockRestored = true;
        order.stockRestoredAt = new Date();
      }
      if (row.amountMinor > 0) order.refundStatus = "pending";
    } else {
      if (row.status !== "refund_pending")
        fail(
          "Receive the goods or cancel before dispatch before recording a refund",
          409,
        );
      if (body.action === "refund_failed") order.refundStatus = "failed";
      else {
        if (body.confirmed !== true)
          fail(
            "Confirm that the refund has already completed outside this website",
          );
        if (
          typeof body.reference !== "string" ||
          !/^[A-Za-z0-9][A-Za-z0-9 ._:/-]{5,119}$/.test(body.reference.trim())
        )
          fail("Enter a valid refund receipt/reference (6–120 characters)");
        if (
          moneyMinor(order.refundAmount || 0) + row.amountMinor >
          receivedMoney(order)
        )
          fail("Refund exceeds the payment received", 409);
        row.refundReference = body.reference.trim();
        row.refundIdentity = `${order.paymentMethod}:${row.refundReference.toUpperCase()}`;
        row.refundedAt = new Date();
        row.status = "completed";
        order.refundAmount =
          (moneyMinor(order.refundAmount || 0) + row.amountMinor) / 100;
        order.refundStatus = "completed";
        order.refundReference = row.refundReference;
        order.refundedAt = row.refundedAt;
        if (moneyMinor(order.refundAmount) === receivedMoney(order))
          order.paymentStatus = "refunded";
      }
    }
    row.note = note;
    row.revision += 1;
    row.events.push({
      action: body.action,
      at: new Date(),
      actor,
      key,
      hash,
      note,
    });
    order.financeVersion = (order.financeVersion || 0) + 1;
    await order.save({ session });
    await row.save({ session });
    return publicReturn(row);
  });
}
