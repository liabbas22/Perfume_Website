import PaymentAttempt from "./models/PaymentAttempt.js";
import ReturnCase from "./models/ReturnCase.js";
import financeRoutes from "./routes/financeRoutes.js";
import { paymentConfig } from "./services/easypaisa.js";
import { startPaymentWorker } from "./services/paymentService.js";
import { returnWindowDays } from "./utils/returnRules.js";
import Shipment from "./models/Shipment.js";
import ShippingSettings from "./models/ShippingSettings.js";
import EmailJob from "./models/EmailJob.js";
import AccountToken from "./models/AccountToken.js";
import RecoveryRate from "./models/RecoveryRate.js";
import { validateEmailConfig } from "./services/emailTransport.js";
import { startEmailWorker } from "./services/emailWorker.js";
import http from "http";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import connectDB from "./config/db.js";
import Order from "./models/Order.js";
import Cart from "./models/Cart.js";
import { hasAdminPermission } from "./utils/adminSecurity.js";
import User from "./models/User.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import couponRoutes from "./routes/couponRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import feedbackRoutes from "./routes/feedbackRoutes.js";
import heroBannerRoutes from "./routes/heroBannerRoutes.js";
import offerRoutes from "./routes/offerRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import settingsRoutes from "./routes/settingsRoutes.js";
import {
  errorHandler,
  notFound,
} from "./middleware/errorMiddleware.js";

dotenv.config();

validateEmailConfig();
returnWindowDays();
if (process.env.EASYPAISA_ENABLED === "true") paymentConfig();
await connectDB();

// These indexes must exist before accepting checkout requests.
await Order.createIndexes();
await PaymentAttempt.createIndexes();
await ReturnCase.createIndexes();
await Cart.createIndexes();
await EmailJob.createIndexes();
await AccountToken.createIndexes();
await RecoveryRate.createIndexes();
await Shipment.createIndexes();
await ShippingSettings.createIndexes();

const app = express();
const server = http.createServer(app);

const clientOrigins = process.env.CLIENT_URL
  ?.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOptions = {
  origin: clientOrigins?.length ? clientOrigins : true,
};

const io = new Server(server, {
  cors: {
    ...corsOptions,
    methods: ["GET", "POST"],
  },
});

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Authentication required"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.userId)
      .select("role adminRole permissions isActive tokenVersion");

    if (
      !user ||
      user.isActive === false ||
      user.role !== "admin"
    ) {
      return next(new Error("Administrator access is required"));
    }

    if (
      Number(decoded.tokenVersion || 0) !==
      Number(user.tokenVersion || 0)
    ) {
      return next(new Error("Session expired"));
    }

    if (!hasAdminPermission(user, "orders:manage")) {
      return next(new Error("Order permission required"));
    }

    socket.data.userId = user._id.toString();

    return next();
  } catch {
    return next(new Error("Authentication required"));
  }
});

io.on("connection", (socket) => {
  socket.join("admin-orders");
});

app.set("io", io);

app.use(cors(corsOptions));
app.use(express.json({ limit: "1mb" }));

app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/coupons", couponRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/banners", heroBannerRoutes);
app.use("/api/offers", offerRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/finance", financeRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/settings", settingsRoutes);

app.get("/", (_req, res) => {
  res.json({ message: "API Running..." });
});

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

startEmailWorker();
startPaymentWorker();

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
