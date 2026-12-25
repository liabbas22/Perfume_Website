import test from "node:test";
import assert from "node:assert/strict";
import {
  createToken,
  digestToken,
  validToken,
  validPassword,
  encryptMail,
  decryptMail,
  actionUrl,
  storefrontOrigin,
} from "../services/emailSecurity.js";
import { actionEmail, orderEmail } from "../services/emailTemplates.js";
import { validateEmailConfig } from "../services/emailTransport.js";

test("tokens are unpredictable, purpose links use fragments and only hashes match storage", () => {
  const a = createToken(),
    b = createToken();
  assert.equal(a.length, 64);
  assert.notEqual(a, b);
  assert.ok(validToken(a));
  assert.notEqual(digestToken(a), a);
  assert.equal(digestToken(a), digestToken(a));
  for (const value of [null, {}, "x".repeat(64), "a".repeat(63)])
    assert.equal(validToken(value), false);
  process.env.STOREFRONT_URL = "http://localhost:3000";
  const url = new URL(actionUrl("reset", a));
  assert.equal(url.search, "");
  assert.equal(url.pathname, "/reset-password");
  assert.equal(url.hash, `#token=${a}`);
  for (const origin of [
    "http://evil.example",
    "https://user:pass@shop.example",
    "https://shop.example/path",
    "https://shop.example/?next=evil",
  ]) {
    process.env.STOREFRONT_URL = origin;
    assert.throws(storefrontOrigin);
  }
});
test("queued mail is encrypted and tampering is rejected", () => {
  process.env.EMAIL_ENCRYPTION_KEY = "ab".repeat(32);
  const payload = { to: "person@example.com", text: createToken() };
  const encrypted = encryptMail(payload);
  assert.ok(!encrypted.includes(payload.text));
  assert.ok(!encrypted.includes(payload.to));
  assert.deepEqual(decryptMail(encrypted), payload);
  const pieces = encrypted.split(".");
  const bytes = Buffer.from(pieces[2], "base64");
  bytes[0] ^= 1;
  pieces[2] = bytes.toString("base64");
  assert.throws(() => decryptMail(pieces.join(".")));
  process.env.EMAIL_ENCRYPTION_KEY = "short";
  assert.throws(() => encryptMail(payload));
});
test("reset password length handles bcrypt UTF-8 truncation", () => {
  assert.ok(validPassword("a".repeat(72)));
  assert.equal(validPassword("a".repeat(73)), false);
  assert.equal(validPassword("short"), false);
  assert.equal(validPassword("😀".repeat(20)), false);
});
test("email templates escape customer/product HTML and describe COD accurately", () => {
  const reset = actionEmail({
    email: "p@example.com",
    name: '<img src=x onerror="alert(1)">',
    purpose: "reset",
    url: "https://shop.example/reset-password#token=abc",
  });
  assert.ok(!reset.html.includes("<img"));
  assert.ok(reset.html.includes("&lt;img"));
  assert.ok(reset.html.includes('<a href="https://shop.example/'));
  const order = orderEmail({
    email: "p@example.com",
    name: "Customer",
    url: "https://shop.example/account/orders/1",
    order: {
      orderNumber: "PF-123",
      subtotal: 20,
      deliveryFee: 10,
      total: 30,
      items: [
        {
          name: "<script>x</script>",
          optionName: "30ml",
          price: 10,
          quantity: 2,
        },
      ],
    },
  });
  assert.ok(!order.html.includes("<script>"));
  assert.match(order.text, /payment not yet collected/);
  assert.match(order.text, /30ml/);
});
test("enabling email requires complete secure configuration", () => {
  process.env.EMAIL_ENABLED = "false";
  assert.doesNotThrow(validateEmailConfig);
  process.env.EMAIL_ENABLED = "true";
  process.env.STOREFRONT_URL = "https://shop.example";
  process.env.EMAIL_ENCRYPTION_KEY = "ab".repeat(32);
  process.env.SMTP_HOST = "smtp.example.com";
  process.env.SMTP_USER = "user";
  process.env.SMTP_PASS = "test-only";
  process.env.EMAIL_FROM = "shop@example.com";
  process.env.SMTP_PORT = "25";
  assert.throws(validateEmailConfig, /SMTP_PORT/);
  process.env.SMTP_PORT = "587";
  assert.doesNotThrow(validateEmailConfig);
  process.env.EMAIL_ENABLED = "false";
});
