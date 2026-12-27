import { Router } from "express";
import {
  requireAuth,
  requireAdmin,
  requireAdminOrVolunteer,
} from "../../middlewares/auth.middleware.js";

import {
  getAllUsers,
  updateUserRole,
  updateUserStatus,
  searchDonors,
  getAdminDashboardStats,
  getMyProfile,
  updateMyProfile,
} from "./user.controller.js";

const router = Router();

// Public: search active donors
router.get("/search-donors", searchDonors);

// Authenticated users: their own profile
router.get("/me", requireAuth, getMyProfile);
router.patch("/me", requireAuth, updateMyProfile);

// Admin and volunteer: read-only dashboard statistics
router.get(
  "/admin/stats",
  requireAuth,
  requireAdminOrVolunteer,
  getAdminDashboardStats
);

// Admin-only routes
router.use(requireAuth, requireAdmin);

// List and manage users
router.get("/", getAllUsers);

// Change user role
router.patch("/:id/role", updateUserRole);

// Block or unblock user
router.patch("/:id/status", updateUserStatus);

export default router;
