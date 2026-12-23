import { Router } from "express";
import { requireAuth, requireAdmin } from "../../middlewares/auth.middleware.js";
import {
  getAllUsers,
  updateUserRole,
  updateUserStatus,
} from "./user.controller.js";

const router = Router();

router.use(requireAuth, requireAdmin);

// List and search users
router.get("/", getAllUsers);

// Change user role
router.patch("/:id/role", updateUserRole);

// Block or unblock user
router.patch("/:id/status", updateUserStatus);

export default router;