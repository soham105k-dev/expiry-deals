const express = require("express");
const router = express.Router();
const { authMiddleware } = require("../middleware/authMiddleware");
const {
  createOrder,
  getBuyerOrders,
  getSellerOrders,
  updateOrderStatus,
} = require("../controllers/orderController");

router.post("/", authMiddleware, createOrder);
router.get("/buyer", authMiddleware, getBuyerOrders);
router.get("/seller", authMiddleware, getSellerOrders);
router.patch("/:id/status", authMiddleware, updateOrderStatus);

module.exports = router;