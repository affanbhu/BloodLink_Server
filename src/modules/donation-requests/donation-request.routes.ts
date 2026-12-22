import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import {
  createDonationRequest,
  getPendingDonationRequests,
  getMyDonationRequests,
  updateDonationRequest,
  deleteDonationRequest,
} from "./donation-request.controller.js";

const router = Router();

// Public: retrieve pending requests
router.get("/", getPendingDonationRequests);

// Private: donor's own requests
router.get("/my-requests", requireAuth, getMyDonationRequests);

// Private: create a request
router.post("/", requireAuth, createDonationRequest);

// Private: edit or delete an owned pending request
router.patch("/:id", requireAuth, updateDonationRequest);
router.delete("/:id", requireAuth, deleteDonationRequest);

export default router;
