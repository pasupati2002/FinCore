
import express from "express";
import cors from "cors";
import helmet from "helmet";

import customerRoutes from "./routes/customers";
import authRoutes from "./routes/auth";
import profileRoutes from "./routes/profile";
import transferRoutes from "./routes/transfers";
import webhookRoutes from "./routes/webhooks";
import walletRoutes from "./routes/wallets";

const app = express();

app.use(helmet());
app.use(cors());

// Webhooks must receive the original raw request body.
app.use("/api/webhooks", webhookRoutes);

// Parse JSON for all other API routes.
app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "healthy",
    service: "FinCore API",
    timestamp: new Date().toISOString(),
  });
});

app.get("/health/database", async (_req, res) => {
  const { default: prisma } = await import("./database");

  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      status: "connected",
      database: "PostgreSQL",
    });
  } catch {
    res.status(503).json({
      status: "disconnected",
      database: "PostgreSQL",
    });
  }
});

app.use("/api/customers", customerRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/transfers", transferRoutes);
app.use("/api/wallets", walletRoutes);

app.use((_req, res) => {
  res.status(404).json({
    error: "Route not found",
  });
});

export default app;
