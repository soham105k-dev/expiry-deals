const express = require("express");
const router = express.Router();
const {
  getSellerProfile,
  updateSellerProfile,
} = require("../controllers/sellerController");

router.get("/profile", getSellerProfile);
router.post("/profile", updateSellerProfile);

module.exports = router;