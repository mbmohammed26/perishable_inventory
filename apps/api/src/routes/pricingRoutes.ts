import { Router } from "express";
import { PricingController } from "../controllers/PricingController";

const router = Router();

router.post("/recalculate", PricingController.recalculate);

export default router;
