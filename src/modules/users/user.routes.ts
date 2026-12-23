import { Router } from "express";
import { requireAuth, requireAdmin } from "../../middlewares/auth.middleware.js";
import { getAllUsers } from "./user.controller.js";

const router = Router();

// All routes in this module require admin access.
router.use(requireAuth, requireAdmin);

// Retrieve users with pagination and search.
router.get("/", getAllUsers);

export default router;
