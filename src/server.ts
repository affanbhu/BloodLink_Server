import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);

app.use(express.json());

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to BloodLink API",
  });
});

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "BloodLink server is healthy",
    timestamp: new Date().toISOString(),
  });
});

const PORT = Number(process.env.PORT) || 5001;

async function startServer() {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`BloodLink server running on http://localhost:${PORT}`);
    });
  } catch {
    console.error("Server startup stopped because MongoDB connection failed.");
    process.exit(1);
  }
}

startServer();
