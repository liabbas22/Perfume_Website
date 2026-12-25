import express from "express";
import {
  getUserCart,
  clearCheckedOutCart,
  replaceCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
} from "../controllers/cartController.js";
import { protect } from "../middleware/authMiddleware.js";
const router = express.Router();
router.use(protect);
router.post("/clear-checked-out", clearCheckedOutCart);
router
  .route("/")
  .get(getUserCart)
  .put(replaceCart)
  .post(addItem)
  .delete(clearCart);
router.route("/:productId").patch(updateItem).delete(removeItem);
export default router;
