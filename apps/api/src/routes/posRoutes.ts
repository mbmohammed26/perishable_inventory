import { Router } from "express";
import { CheckoutController } from "../controllers/CheckoutController";

const router = Router();

router.post("/scan", CheckoutController.scan);
router.post("/checkout", CheckoutController.checkout);

export default router;

