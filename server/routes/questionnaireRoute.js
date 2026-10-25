
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddle");
const {
  saveQuestionnaire,
  getQuestionnaire,
} = require("../controllers/questionnaireController");

router.post("/", protect, saveQuestionnaire);
router.get("/", protect, getQuestionnaire);

module.exports = router;
