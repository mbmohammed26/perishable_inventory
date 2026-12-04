import { Router } from "express";
import { InventoryController } from "../controllers/InventoryController";

const router = Router();

router.get("/salvage-report", InventoryController.getSalvageReport);
router.get("/audit-logs", InventoryController.getAuditLogs);

export default router;

