const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddle");
const { getProfile } = require("../controllers/profileController");

router.get("/", authMiddleware, getProfile);

module.exports = router;