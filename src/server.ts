import "dotenv/config";
import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./config/auth.js";
import { connectDB } from "./config/db.js";
import donationRequestRoutes from "./modules/donation-requests/donation-request.routes.js";
import userRoutes from "./modules/users/user.routes.js";
import contactRoutes from "./modules/contact/contact.routes.js";

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);

// Better Auth handler must come before express.json()
app.all("/api/auth/{*any}", toNodeHandler(auth));

app.use(express.json());

// API routes
app.use("/api/donation-requests", donationRequestRoutes);
app.use("/api/users", userRoutes);
app.use("/api/contact", contactRoutes);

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
