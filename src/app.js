import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import authRoutes from "./routes/auth.js";
import catalogRoutes from "./routes/catalog.js";
import cartRoutes from "./routes/cart.js";
import adminRoutes from "./routes/admin.js";
import { uploadsDir } from "./seedAssets.js";

function corsOrigin() {
  const configured = (process.env.CLIENT_ORIGIN || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  if (!configured.length) return true;
  return (origin, callback) => {
    if (!origin || configured.includes(origin)) callback(null, true);
    else callback(new Error(`Origin ${origin} not allowed by CORS`));
  };
}

export function createApp() {
  const app = express();
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(
    cors({
      origin: corsOrigin(),
      credentials: true,
      exposedHeaders: ["x-cart-id"],
    })
  );
  app.use(express.json({ limit: "2mb" }));
  app.use(morgan(process.env.NODE_ENV === "test" ? "tiny" : "dev"));
  app.get("/api/health", (_req, res) => res.json({ ok: true, service: "naulomatic-api" }));
  app.use("/uploads", express.static(uploadsDir));
  app.use(
    "/api/auth",
    rateLimit({ windowMs: 15 * 60 * 1000, max: 200, standardHeaders: true, legacyHeaders: false })
  );
  app.use("/api/auth", authRoutes);
  app.use("/api", catalogRoutes);
  app.use("/api", cartRoutes);
  app.use("/api/admin", adminRoutes);
  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(err.status || 500).json({ error: err.message || "Something went wrong" });
  });
  return app;
}
