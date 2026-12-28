import { Router } from "express";
import { joinWaitlist } from "../controllers/waitlistController";
import { asyncHandler } from "../middleware/errorHandler";

const router = Router();

router.post("/", asyncHandler(joinWaitlist));

export default router;
