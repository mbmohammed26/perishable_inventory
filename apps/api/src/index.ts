import express, { Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import swaggerUi from "swagger-ui-express";
import simulationRoutes from "./routes/simulationRoutes";
import pricingRoutes from "./routes/pricingRoutes";
import posRoutes from "./routes/posRoutes";
import inventoryRoutes from "./routes/inventoryRoutes";
import analyticsRoutes from "./routes/analyticsRoutes";
import { SchedulerService } from "./services/SchedulerService";
import { openApiDocument } from "./openapi";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;
const prisma = new PrismaClient();
const scheduler = new SchedulerService(prisma);

app.use(cors());
app.use(express.json());

// Interactive API Documentation (OpenAPI 3.0 / Swagger UI) — served at /api-docs
// Note: cast needed due to monorepo @types/express version collision between root & apps/api node_modules
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(app as any).use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApiDocument, {
  customSiteTitle: "Perishable Engine API Docs",
  customCss: ".swagger-ui .topbar { background-color: #111 } .swagger-ui .topbar-wrapper .link span { color: #fff }",
}));

// Routes
app.use("/api/simulation", simulationRoutes);
app.use("/api/pricing", pricingRoutes);
app.use("/api/pos", posRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/analytics", analyticsRoutes);

// Root & Healthcheck endpoints
app.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "ok",
    service: "Smart Perishable Inventory Engine API",
    health: "/health",
    docs: "/api-docs",
  });
});
app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({ status: "ok", service: "Smart Perishable Inventory Engine API", timestamp: new Date().toISOString() });
});
app.get("/api/health", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "ok",
    service: "Smart Perishable Inventory Engine API",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

const server = app.listen(Number(PORT), "0.0.0.0", () => {
  console.log(`🚀 Smart Perishable Engine API running on port ${PORT}`);
  console.log(`📚 API Documentation: http://localhost:${PORT}/api-docs`);
  scheduler.start().catch((err) => {
    console.warn("⚠️ Scheduler startup error (API remains online):", err);
  });
});

const gracefulShutdown = async () => {
  console.log("Shutting down gracefully...");
  await scheduler.stop();
  await prisma.$disconnect();
  server.close(() => {
    console.log("Server closed. Process terminated.");
    process.exit(0);
  });
};

process.on("SIGTERM", gracefulShutdown);
process.on("SIGINT", gracefulShutdown);

export default app;
