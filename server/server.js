
const express = require("express");
require("dotenv").config();
const cors = require("cors");

const app = express();
const chatRoute = require("./routes/chatRoute");
const recipeRoute = require("./routes/recipeRoute");
const authRoute = require("./routes/authRoute");
const planRoute = require("./routes/planRoute");
const questionnaireRoute = require("./routes/questionnaireRoute");
const profileRoute = require("./routes/profileRoutes");

const connectDB = require("./connection/db");

app.use(cors());
app.use(express.json());

connectDB();

app.get("/", (req, res) => {
    res.status(200).json({
        message: "server is running"
    });
});
app.use("/api/chat", chatRoute);
app.use("/api/auth", authRoute);
app.use("/api/plan", planRoute);
app.use("/api/questionnaire", questionnaireRoute);
app.use("/api/profile", profileRoute);
app.use("/api/recipes", recipeRoute);

const PORT = process.env.PORT || 5001;

app.listen(PORT, () => {
    console.log("server is running on port:", PORT);
});
