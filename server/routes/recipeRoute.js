const express = require("express");
const router = express.Router();

const { generateRecipe } = require("../controllers/recipeController");
const authMiddleware = require("../middleware/authMiddle");

router.post("/generate", authMiddleware, generateRecipe);

module.exports = router;