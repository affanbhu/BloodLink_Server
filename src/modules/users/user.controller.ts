import type { Request, Response } from "express";
import { getDB } from "../../config/db.js";
import { USERS_COLLECTION, type ManagedUser } from "./user.model.js";

export async function getAllUsers(req: Request, res: Response) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const search = String(req.query.search || "").trim();

    const filter: Record<string, unknown> = {};

    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { name: { $regex: escapedSearch, $options: "i" } },
        { email: { $regex: escapedSearch, $options: "i" } },
      ];
    }

    const usersCollection = getDB().collection<ManagedUser>(USERS_COLLECTION);

    const [users, totalUsers] = await Promise.all([
      usersCollection
        .find(filter, {
          projection: {
            _id: 0,
            id: 1,
            name: 1,
            email: 1,
            role: 1,
            status: 1,
            bloodGroup: 1,
            district: 1,
            upazila: 1,
            image: 1,
            createdAt: 1,
          },
        })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),

      usersCollection.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: users as ManagedUser[],
      pagination: {
        page,
        limit,
        totalUsers,
        totalPages: Math.ceil(totalUsers / limit),
      },
    });
  } catch (error) {
    console.error("Get all users error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve users",
    });
  }
}
export async function updateUserRole(req: Request, res: Response) {
  try {
    const admin = res.locals.user as { id: string };
    const userId = String(req.params.id);
    const { role } = req.body;

    if (!["donor", "volunteer", "admin"].includes(role)) {
      res.status(400).json({
        success: false,
        message: "Invalid user role",
      });
      return;
    }

    if (userId === admin.id) {
      res.status(400).json({
        success: false,
        message: "You cannot change your own role",
      });
      return;
    }

    const result = await getDB()
      .collection(USERS_COLLECTION)
      .updateOne(
        { id: userId },
        { $set: { role, updatedAt: new Date() } }
      );

    if (result.matchedCount === 0) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "User role updated successfully",
    });
  } catch (error) {
    console.error("Update user role error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update user role",
    });
  }
}

export async function updateUserStatus(req: Request, res: Response) {
  try {
    const admin = res.locals.user as { id: string };
    const userId = String(req.params.id);
    const { status } = req.body;

    if (!["active", "blocked"].includes(status)) {
      res.status(400).json({
        success: false,
        message: "Status must be active or blocked",
      });
      return;
    }

    if (userId === admin.id) {
      res.status(400).json({
        success: false,
        message: "You cannot change your own account status",
      });
      return;
    }

    const result = await getDB()
      .collection(USERS_COLLECTION)
      .updateOne(
        { id: userId },
        { $set: { status, updatedAt: new Date() } }
      );

    if (result.matchedCount === 0) {
      res.status(404).json({
        success: false,
        message: "User not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: `User ${status} successfully`,
    });
  } catch (error) {
    console.error("Update user status error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update user status",
    });
  }
}
