import { Router } from "express";
import { SimulationController } from "../controllers/SimulationController";

const router = Router();

router.get("/clock", SimulationController.getClock);
router.post("/advance", SimulationController.advanceClock);
router.post("/set-date", SimulationController.setDate);
router.post("/reset", SimulationController.resetClock);

export default router;
