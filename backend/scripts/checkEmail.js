import dotenv from "dotenv";
import { getTransport } from "../services/emailTransport.js";
dotenv.config({ quiet: true });
try {
  const transport = await getTransport();
  await transport.verify();
  console.log("SMTP connection and authentication succeeded. No email was sent; sender approval/inbox delivery still need a real test.");
  transport.close();
} catch {
  console.error("SMTP check failed. Check EMAIL_ENABLED, SMTP settings, sender and encryption key. Credentials are not printed.");
  process.exitCode = 1;
}