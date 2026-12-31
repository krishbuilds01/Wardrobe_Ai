const express = require("express");
const router = express.Router();
const authRequired = require("../middleware/authRequired");
const { recommendOutfits, getOutfitHistory } = require("../controllers/outfit.controller");

router.get("/recommend", authRequired, recommendOutfits);
router.get("/history", authRequired, getOutfitHistory);

module.exports = router;