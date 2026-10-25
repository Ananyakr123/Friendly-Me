
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddle");
const {
  generatePlan,
  getCurrentPlan,
} = require("../controllers/planController");

router.post("/generate", protect, generatePlan);
router.get("/current", protect, getCurrentPlan);

module.exports = router;
