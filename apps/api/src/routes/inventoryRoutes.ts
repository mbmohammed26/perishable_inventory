import { Router } from "express";
import { InventoryController } from "../controllers/InventoryController";

const router = Router();

router.get("/batches", InventoryController.getBatches);
router.get("/products", InventoryController.getProducts);
router.post("/inward", InventoryController.inwardBatch);
router.post("/batches/:id/dispose", InventoryController.disposeBatch);

export default router;

