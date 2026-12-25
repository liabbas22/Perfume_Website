import express from "express";
import {
  assignRider,
  checkout,
  quoteCheckout,
  getMyOrders,
  getOrderById,
  getOrders,
  markOrderRead,
  updateOrderStatus,
} from "../controllers/orderController.js";
import {
  authorize,
  protect,
} from "../middleware/authMiddleware.js";
import {
  requirePermission,
} from "../middleware/permissionMiddleware.js";
import { auditActivity } from "../utils/adminActivity.js";

import { getTracking, bookShipment, updateTracking } from "../controllers/shippingController.js";

const router = express.Router();

router.use(protect);

router.post("/quote", quoteCheckout);
router.post("/checkout", checkout);
router.get("/my", getMyOrders);

router.get(
  "/",
  authorize("admin"),
  requirePermission("orders:manage"),
  getOrders,
);

router.patch(
  "/:id/rider",
  authorize("admin"),
  requirePermission("orders:manage"),
  auditActivity("order.assign_rider", "order"),
  assignRider,
);

router.patch(
  "/:id/read",
  authorize("admin"),
  requirePermission("orders:manage"),
  markOrderRead,
);

router.get("/:id/tracking", getTracking);
router.post("/:id/shipments", authorize("admin"), requirePermission("orders:manage"), auditActivity("shipment.book", "order"), bookShipment);
router.post("/:id/shipments/:shipmentId/events", authorize("admin"), requirePermission("orders:manage"), auditActivity("shipment.update", "order"), updateTracking);

router.get("/:id", getOrderById);

router.patch(
  "/:id/status",
  authorize("admin"),
  requirePermission("orders:manage"),
  auditActivity("order.status_update", "order"),
  updateOrderStatus,
);

export default router;