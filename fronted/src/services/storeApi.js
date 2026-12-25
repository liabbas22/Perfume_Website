import { apiBase } from "./catalogApi";

export async function storeRequest(
  path,
  { token, method = "GET", body, signal, key, timeout = 20000 } = {},
) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, timeout);
  try {
    const response = await fetch(`${apiBase()}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(key ? { "Idempotency-Key": key } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      if (response.status === 401 && token)
        window.dispatchEvent(
          new CustomEvent("perfume:session-expired", { detail: { token } }),
        );
      throw Object.assign(
        new Error(
          data?.message ||
            "The request could not be completed. Please try again.",
        ),
        { status: response.status },
      );
    }
    if (!data || typeof data !== "object")
      throw new Error(
        "The server returned an unreadable response. Please retry.",
      );
    return data;
  } catch (error) {
    if (error.name === "AbortError" && !signal?.aborted)
      throw new Error(
        "The request timed out. Please check your connection and retry.",
      );
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}

export const money = (value) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
export const statusLabel = (value) =>
  ({
    preparing: "Packing",
    out_for_delivery: "Out for delivery",
    cash_on_delivery: "Cash on delivery",
  })[value] || String(value || "").replaceAll("_", " ");
export const safeReturnPath = (value) =>
  typeof value === "string" &&
  /^\/(checkout|account(?:\/(?:orders(?:\/[a-f\d]{24}(?:\/tracking)?)?|profile|addresses))?|order-confirmation\/[a-f\d]{24})$/i.test(
    value,
  )
    ? value
    : "/account/orders";
