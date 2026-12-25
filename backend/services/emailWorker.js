import { randomUUID } from "node:crypto";
import EmailJob from "../models/EmailJob.js";
import AccountToken from "../models/AccountToken.js";
import { decryptMail } from "./emailSecurity.js";
import { emailEnabled, sendEmail } from "./emailTransport.js";

export const retryDelay = (attempts) =>
  Math.min(60 * 60 * 1000, 15000 * 2 ** Math.max(0, attempts - 1));
export async function deliverNext(send = sendEmail) {
  const now = new Date(),
    leaseId = randomUUID();
  const job = await EmailJob.findOneAndUpdate(
    {
      $or: [
        { status: "pending", availableAt: { $lte: now } },
        { status: "sending", leaseUntil: { $lte: now } },
      ],
    },
    {
      $set: {
        status: "sending",
        leaseId,
        leaseUntil: new Date(Date.now() + 5 * 60 * 1000),
      },
      $inc: { attempts: 1 },
    },
    { sort: { availableAt: 1 }, new: true },
  ).select("+payload");
  if (!job) return false;
  const owned = { _id: job._id, status: "sending", leaseId };
  const purgeAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  try {
    if (job.attempts > 8) {
      await EmailJob.updateOne(owned, {
        $set: {
          status: "failed",
          purgeAt,
          lastError:
            "Worker lease repeatedly expired; inspect delivery before retrying.",
        },
        $unset: { leaseId: 1, leaseUntil: 1 },
      });
      return true;
    }
    if (
      (job.deadline && job.deadline <= now) ||
      (job.actionDigest &&
        !(await AccountToken.exists({
          digest: job.actionDigest,
          expiresAt: { $gt: now },
        })))
    ) {
      await EmailJob.updateOne(owned, {
        $set: { status: "expired", purgeAt },
        $unset: { payload: 1, leaseId: 1, leaseUntil: 1 },
      });
      return true;
    }
    await send(decryptMail(job.payload), job._id);
    await EmailJob.updateOne(owned, {
      $set: { status: "sent", sentAt: new Date(), purgeAt, lastError: "" },
      $unset: { payload: 1, leaseId: 1, leaseUntil: 1 },
    });
  } catch {
    const failed = job.attempts >= 8;
    await EmailJob.updateOne(owned, {
      $set: {
        status: failed ? "failed" : "pending",
        availableAt: new Date(Date.now() + retryDelay(job.attempts)),
        lastError: "Delivery failed; check SMTP configuration/provider logs.",
        ...(failed ? { purgeAt } : {}),
      },
      $unset: { leaseId: 1, leaseUntil: 1 },
    });
    console.error(
      `Email delivery ${failed ? "exhausted retries" : "will retry"}: ${job._id}`,
    );
  }
  return true;
}
export function startEmailWorker() {
  if (!emailEnabled()) return () => {};
  let stopped = false,
    timer;
  async function tick() {
    try {
      for (
        let count = 0;
        !stopped && count < 20 && (await deliverNext());
        count += 1
      ) {
        /* bounded batch */
      }
    } catch {
      console.error("Email queue temporarily unavailable.");
    }
    if (!stopped) {
      timer = setTimeout(tick, 5000);
      timer.unref();
    }
  }
  void tick();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
