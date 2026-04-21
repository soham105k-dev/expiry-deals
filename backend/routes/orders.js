const express = require("express");
const router = express.Router();
const {
  createOrder,
  getBuyerOrders,
  getSellerOrders,
  updateOrderStatus,
} = require("../controllers/orderController");

router.post("/", createOrder);
router.get("/buyer", getBuyerOrders);
router.get("/seller", getSellerOrders);
router.patch("/:id/status", updateOrderStatus);

module.exports = router;