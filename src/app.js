import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import rateLimit from "express-rate-limit";
import authRoutes from "./routes/auth.js";
import catalogRoutes from "./routes/catalog.js";
import cartRoutes from "./routes/cart.js";
import adminRoutes from "./routes/admin.js";

export function createApp() {
  const app = express();
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(cors({ origin: true, exposedHeaders: ["x-cart-id"] }));
  app.use(express.json({ limit: "2mb" }));
  app.use(morgan(process.env.NODE_ENV === "test" ? "tiny" : "dev"));
  app.use("/uploads", express.static(path.resolve("uploads")));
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
