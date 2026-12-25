import test from "node:test";
import assert from "node:assert/strict";
import { getTransport } from "../services/emailTransport.js";

test("SMTP transport requires TLS and prevents file/URL attachments without connecting", async () => {
  Object.assign(process.env, {
    EMAIL_ENABLED: "true", EMAIL_ENCRYPTION_KEY: "ab".repeat(32), STOREFRONT_URL: "https://shop.example",
    SMTP_HOST: "smtp.example.com", SMTP_PORT: "587", SMTP_USER: "test-only", SMTP_PASS: "test-only", EMAIL_FROM: "shop@example.com",
  });
  const transport = await getTransport();
  assert.equal(transport.options.requireTLS, true); assert.equal(transport.options.secure, false);
  assert.equal(transport.options.disableFileAccess, true); assert.equal(transport.options.disableUrlAccess, true);
  assert.equal(transport.options.socketTimeout, 20000);
  transport.close();
  process.env.EMAIL_ENABLED = "false";
});