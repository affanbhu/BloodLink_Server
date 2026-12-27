import { Router } from "express";
import {
  requireAuth,
  requireAdmin,
  requireAdminOrVolunteer,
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
  adminUpdateDonationRequestStatus,
  getDonationRequestById,
} from "./donation-request.controller.js";

const router = Router();

// Admin routes
router.get("/admin/all", requireAuth, requireAdminOrVolunteer, getAllDonationRequests);
router.patch(
  "/admin/:id/status",
  requireAuth,
  requireAdminOrVolunteer,
  adminUpdateDonationRequestStatus
);
router.delete(
  "/admin/:id",
  requireAuth,
  requireAdmin,
  adminDeleteDonationRequest
);

// IMPORTANT: Specific routes must come before /:id
router.get("/my-requests", requireAuth, getMyDonationRequests);

// Public pending requests
router.get("/", getPendingDonationRequests);

// Individual request details
router.get("/:id", requireAuth, getDonationRequestById);

// Create a request
router.post("/", requireAuth, createDonationRequest);

// Accept and update requests
router.patch("/:id/accept", requireAuth, acceptDonationRequest);
router.patch("/:id/status", requireAuth, updateDonationRequestStatus);
router.patch("/:id", requireAuth, updateDonationRequest);

// Delete a request
router.delete("/:id", requireAuth, deleteDonationRequest);

export default router;
