
import { Router } from "express";
import {
  requireAuth,
  requireAdmin,
} from "../../middlewares/auth.middleware.js";

import {
  createDonationRequest,
  getPendingDonationRequests,
  getMyDonationRequests,
  updateDonationRequest,
  deleteDonationRequest,
  acceptDonationRequest,
  updateDonationRequestStatus,
  getAllDonationRequests,
  adminDeleteDonationRequest,
} from "./donation-request.controller.js";

const router = Router();

// Admin: retrieve all donation requests
router.get(
  "/admin/all",
  requireAuth,
  requireAdmin,
  getAllDonationRequests
);

// Admin: delete any donation request
router.delete(
  "/admin/:id",
  requireAuth,
  requireAdmin,
  adminDeleteDonationRequest
);

// Public: retrieve pending requests
router.get("/", getPendingDonationRequests);

// Private: donor's own requests
router.get("/my-requests", requireAuth, getMyDonationRequests);

// Private: create a request
router.post("/", requireAuth, createDonationRequest);

// Private: donor accepts a pending request
router.patch("/:id/accept", requireAuth, acceptDonationRequest);

// Private: requester marks an accepted request done or canceled
router.patch("/:id/status", requireAuth, updateDonationRequestStatus);

// Private: edit or delete an owned pending request
router.patch("/:id", requireAuth, updateDonationRequest);
router.delete("/:id", requireAuth, deleteDonationRequest);

export default router;
