const express = require("express");
const router = express.Router();

const { sendChatMessage } = require("../controllers/chatController");
const authMiddleware = require("../middleware/authMiddle");

router.post("/message", authMiddleware, sendChatMessage);

module.exports = router;