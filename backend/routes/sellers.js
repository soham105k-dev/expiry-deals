const express = require("express");
const router = express.Router();
const { authMiddleware } = require("../middleware/authMiddleware");
const {
  getSellerProfile,
  updateSellerProfile,
} = require("../controllers/sellerController");

router.get("/profile", authMiddleware, getSellerProfile);
router.post("/profile", authMiddleware, updateSellerProfile);

module.exports = router;