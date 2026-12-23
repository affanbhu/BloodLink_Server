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
