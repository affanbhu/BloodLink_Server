import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import {
  createDonationRequest,
  getPendingDonationRequests,
} from "./donation-request.controller.js";

const router = Router();

// Public: retrieve pending donation requests
router.get("/", getPendingDonationRequests);

// Private: create a donation request
router.post("/", requireAuth, createDonationRequest);

export default router;
