import { fail, moneyMinor } from "../utils/checkoutRules.js";

export function paymentConfig(env = process.env) {
  if (env.EASYPAISA_ENABLED !== "true")
    fail("Easypaisa is not available yet. Choose cash on delivery", 503);
  const environment = env.EASYPAISA_ENVIRONMENT || "sandbox";
  if (!["sandbox", "live"].includes(environment))
    fail("Easypaisa configuration needs attention", 503);
  if (env.EASYPAISA_PROTOCOL !== "rest_v4_without_rsa")
    fail(
      "Confirm the Easypaisa REST v4 account protocol before enabling payments",
      503,
    );
  // The published guide specifies staging. Live base URL must be supplied by
  // the merchant's Easypaisa contact and explicitly configured, never inferred.
  const raw =
    environment === "sandbox"
      ? "https://easypaystg.easypaisa.com.pk/easypay-service/rest/v4/"
      : env.EASYPAISA_LIVE_BASE_URL;
  let base;
  try {
    base = new URL(raw);
  } catch {
    fail("Configure the approved Easypaisa live URL", 503);
  }
  const host =
    environment === "sandbox"
      ? "easypaystg.easypaisa.com.pk"
      : "easypay.easypaisa.com.pk";
  if (
    base.protocol !== "https:" ||
    base.hostname !== host ||
    base.port ||
    base.username ||
    base.password ||
    base.search ||
    base.hash ||
    base.pathname !== "/easypay-service/rest/v4/"
  )
    fail(
      "Unsupported Easypaisa URL or protocol; verify your merchant integration guide",
      503,
    );
  if (environment === "live" && env.EASYPAISA_LIVE_APPROVED !== "true")
    fail(
      "Complete Easypaisa sandbox acceptance before enabling live payments",
      503,
    );
  const storeId = env.EASYPAISA_STORE_ID || "",
    accountNum = env.EASYPAISA_ACCOUNT_NUMBER || "";
  const username = env.EASYPAISA_USERNAME || "",
    password = env.EASYPAISA_PASSWORD || "";
  if (
    !/^\d{1,18}$/.test(storeId) ||
    !/^[A-Za-z0-9-]{1,80}$/.test(accountNum) ||
    !username ||
    username.includes(":") ||
    !password
  )
    fail("Easypaisa merchant configuration is incomplete", 503);
  return {
    environment,
    base: base.href,
    storeId,
    accountNum,
    username,
    password,
  };
}
export function walletNumber(value) {
  if (typeof value !== "string" || !/^03\d{9}$/.test(value.trim()))
    fail("Enter an Easypaisa mobile account number in 03xxxxxxxxx format");
  return value.trim();
}
export function inquiryVerdict(data, attempt, config) {
  // A successful HTTP request or responseCode alone does not prove payment.
  // A definitive MA low-balance/nonexistent-wallet rejection was already
  // matched to our order/store when received. An inquiry confirming no order
  // exists then permits release. System errors/timeouts never take this path.
  if (
    data?.responseCode === "0003" &&
    ["0013", "0014"].includes(attempt.initiationCode)
  )
    return {
      state: "failed",
      status: `DECLINED_${attempt.initiationCode}`,
      issue:
        "Easypaisa declined this wallet payment. This order is cancelled; place a new order to retry",
    };
  if (!data || data.responseCode !== "0000")
    return { state: "pending", issue: "Provider status is not available yet" };
  let amount;
  try {
    if (
      !["string", "number"].includes(typeof data.transactionAmount) ||
      !/^\d+(\.\d{1,2})?$/.test(String(data.transactionAmount))
    )
      throw new Error();
    amount = moneyMinor(Number(data.transactionAmount));
  } catch {
    return { state: "review", issue: "Provider amount could not be verified" };
  }
  if (
    String(data.orderId) !== attempt.reference ||
    String(data.storeId) !== config.storeId ||
    String(data.accountNum) !== config.accountNum ||
    amount !== attempt.amountMinor ||
    data.paymentMode !== "MA"
  )
    return {
      state: "review",
      issue: "Provider payment details do not match this order",
    };
  // This MA API denominates amounts in PKR; reject a contradictory currency
  // when a provider deployment supplies this additional field.
  if (data.currency !== undefined && data.currency !== "PKR")
    return { state: "review", issue: "Provider currency mismatch" };
  const status = String(data.transactionStatus || "").toUpperCase();
  if (status === "PAID") return { state: "paid", status, issue: "" };
  if (["FAILED", "EXPIRED"].includes(status))
    return {
      state: "failed",
      status,
      issue: "Payment was not completed. Place a new order to try again",
    };
  if (status === "PENDING")
    return {
      state: "pending",
      status,
      issue: "Waiting for Easypaisa confirmation",
    };
  return {
    state: "review",
    status: status.slice(0, 40),
    issue: "Payment needs store review. Do not pay again",
  };
}
async function call(endpoint, body, config, transport = fetch) {
  try {
    const response = await transport(new URL(endpoint, config.base), {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(45000),
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Credentials: Buffer.from(
          `${config.username}:${config.password}`,
        ).toString("base64"),
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error();
    // Bound the response while streaming; raw provider payloads are never logged.
    const reader = response.body.getReader();
    let size = 0;
    const chunks = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 65536) {
        await reader.cancel();
        throw new Error();
      }
      chunks.push(Buffer.from(value));
    }
    const data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!data || typeof data !== "object" || Array.isArray(data))
      throw new Error();
    return data;
  } catch {
    throw new Error(
      "Easypaisa response is unavailable; payment status must be checked before another payment",
    );
  }
}
export function initiateMA(attempt, mobile, email, config, transport) {
  return call(
    "initiate-ma-transaction",
    {
      orderId: attempt.reference,
      storeId: config.storeId,
      transactionAmount: (attempt.amountMinor / 100).toFixed(2),
      transactionType: "MA",
      mobileAccountNo: walletNumber(mobile),
      emailAddress: email,
    },
    config,
    transport,
  );
}
export function inquireMA(attempt, config, transport) {
  return call(
    "inquire-transaction",
    {
      orderId: attempt.reference,
      storeId: config.storeId,
      accountNum: config.accountNum,
    },
    config,
    transport,
  );
}
