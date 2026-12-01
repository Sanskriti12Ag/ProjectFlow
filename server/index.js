
const express = require("express");
const cors = require("cors");
const boardRoutes = require("./routes/boardRoutes");
require("dotenv").config();

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "Welcome to ProjectFlow API" });
});

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "ProjectFlow backend is healthy" });
});

app.use("/api/auth", authRoutes);
app.use("/api/boards", boardRoutes);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`ProjectFlow server running on port ${PORT}`);
  });
};

startServer();
