import { encryptMail, storefrontOrigin, validEmail } from "./emailSecurity.js";

export const emailEnabled = () => process.env.EMAIL_ENABLED === "true";
let transport;
export function validateEmailConfig() {
  if (!emailEnabled()) return;
  storefrontOrigin();
  encryptMail({ check: true });
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS || !validEmail(process.env.EMAIL_FROM)) {
    throw new Error("Configure SMTP_HOST, SMTP_USER, SMTP_PASS and a valid EMAIL_FROM before enabling email");
  }
  if (![465, 587].includes(Number(process.env.SMTP_PORT))) throw new Error("SMTP_PORT must be 465 or 587");
}
export async function getTransport() {
  validateEmailConfig();
  if (!emailEnabled()) throw new Error("Email delivery is disabled");
  if (!transport) {
    const { default: nodemailer } = await import("nodemailer");
    const port = Number(process.env.SMTP_PORT);
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST, port, secure: port === 465,
      requireTLS: port === 587,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000,
      disableFileAccess: true, disableUrlAccess: true,
    });
  }
  return transport;
}
export async function sendEmail(message, jobId) {
  const sender = await getTransport();
  const result = await sender.sendMail({
    ...message,
    from: { name: process.env.STORE_NAME || "Al Firdous Fragrances", address: process.env.EMAIL_FROM },
    messageId: `<${jobId}@${process.env.EMAIL_FROM.split("@")[1]}>`,
    disableFileAccess: true, disableUrlAccess: true,
  });
  if (!result.accepted?.length || result.rejected?.length) throw new Error("Recipient not accepted");
  return result;
}