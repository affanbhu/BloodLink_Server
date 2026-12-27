import type { Request, Response } from "express";
import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";
import { USERS_COLLECTION, type ManagedUser } from "./user.model.js";

export async function getAllUsers(req: Request, res: Response) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const search = String(req.query.search || "").trim();

    const filter: Record<string, unknown> = {};

    const status = String(req.query.status || "").toLowerCase();
    if (status === "active" || status === "blocked") {
      filter.status = status;
    }

    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { name: { $regex: escapedSearch, $options: "i" } },
        { email: { $regex: escapedSearch, $options: "i" } },
      ];
    }

    const usersCollection = getDB().collection<any>(USERS_COLLECTION);

    const [users, totalUsers] = await Promise.all([
      usersCollection
        .find(filter, {
          projection: {
            _id: 1,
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
      data: users.map(({ _id, ...user }) => ({
        ...user,
        id: String(_id),
      })),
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

    if (!ObjectId.isValid(userId)) {
      res.status(400).json({ success: false, message: "Invalid user ID" });
      return;
    }

    const result = await getDB()
      .collection(USERS_COLLECTION)
      .updateOne(
        { _id: new ObjectId(userId) },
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

    if (!ObjectId.isValid(userId)) {
      res.status(400).json({ success: false, message: "Invalid user ID" });
      return;
    }

    const result = await getDB()
      .collection(USERS_COLLECTION)
      .updateOne(
        { _id: new ObjectId(userId) },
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

export async function searchDonors(req: Request, res: Response) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

    const bloodGroup = String(req.query.bloodGroup || "").trim();
    const district = String(req.query.district || "").trim();
    const upazila = String(req.query.upazila || "").trim();

    const validBloodGroups = [
      "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-",
    ];

    if (bloodGroup && !validBloodGroups.includes(bloodGroup)) {
      res.status(400).json({
        success: false,
        message: "Invalid blood group",
      });
      return;
    }

    const filter: Record<string, unknown> = {
      role: "donor",
      status: "active",
    };

    if (bloodGroup) filter.bloodGroup = bloodGroup;
    if (district) {
      filter.district = { $regex: district.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    }
    if (upazila) {
      filter.upazila = { $regex: upazila.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    }

    const usersCollection = getDB().collection<any>(USERS_COLLECTION);

    const [donors, total] = await Promise.all([
      usersCollection
        .find(filter, {
          projection: {
            _id: 0,
            id: 1,
            name: 1,
            bloodGroup: 1,
            district: 1,
            upazila: 1,
            image: 1,
          },
        })
        .sort({ name: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),

      usersCollection.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: donors,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Search donors error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to search donors",
    });
  }
}

export async function getAdminDashboardStats(
  _req: Request,
  res: Response
) {
  try {
    const db = getDB();

    const usersCollection = db.collection(USERS_COLLECTION);
    const requestsCollection = db.collection("donationRequests");
    const fundingsCollection = db.collection("fundings");

    const [
      totalDonors,
      totalVolunteers,
      totalAdmins,
      blockedUsers,
      totalRequests,
      pendingRequests,
      inProgressRequests,
      completedRequests,
      canceledRequests,
      fundingResults,
    ] = await Promise.all([
      usersCollection.countDocuments({ role: "donor" }),
      usersCollection.countDocuments({ role: "volunteer" }),
      usersCollection.countDocuments({ role: "admin" }),
      usersCollection.countDocuments({ status: "blocked" }),
      requestsCollection.countDocuments(),
      requestsCollection.countDocuments({ status: "pending" }),
      requestsCollection.countDocuments({ status: "inprogress" }),
      requestsCollection.countDocuments({ status: "done" }),
      requestsCollection.countDocuments({ status: "canceled" }),
      fundingsCollection.aggregate([
        { $match: { status: "success" } },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: "$amount" },
            totalTransactions: { $sum: 1 },
          },
        },
      ]).toArray(),
    ]);

    const fundingStats = fundingResults[0] || {
      totalAmount: 0,
      totalTransactions: 0,
    };

    res.status(200).json({
      success: true,
      data: {
        users: {
          totalDonors,
          totalVolunteers,
          totalAdmins,
          blockedUsers,
        },
        donationRequests: {
          totalRequests,
          pendingRequests,
          inProgressRequests,
          completedRequests,
          canceledRequests,
        },
        funding: {
          totalAmount: fundingStats.totalAmount,
          totalTransactions: fundingStats.totalTransactions,
        },
      },
    });
  } catch (error) {
    console.error("Get admin dashboard stats error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve admin dashboard statistics",
    });
  }
}

// Get the currently authenticated user's own profile
export async function getMyProfile(_req: Request, res: Response) {
  try {
    const currentUser = res.locals.user as {
      id: string;
      email: string;
    };

    const users = getDB().collection<any>(USERS_COLLECTION);

    const user = await users.findOne(
      {
        $or: [
          { _id: currentUser.id },
          { id: currentUser.id },
          { email: currentUser.email },
        ],
      },
      {
        projection: {
          _id: 1,
          id: 1,
          name: 1,
          email: 1,
          image: 1,
          role: 1,
          status: 1,
          bloodGroup: 1,
          district: 1,
          upazila: 1,
        },
      }
    );

    if (!user) {
      res.status(404).json({
        success: false,
        message: "Profile not found",
      });
      return;
    }

    const { _id, ...profile } = user;

    res.status(200).json({
      success: true,
      data: {
        ...profile,
        id: profile.id || String(_id),
      },
    });
  } catch (error) {
    console.error("Get my profile error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retrieve profile",
    });
  }
}
export async function updateMyProfile(req: Request, res: Response) {
  try {
    const currentUser = res.locals.user as {
      id: string;
      email: string;
    };

    const { name, image = "", bloodGroup, district, upazila } = req.body ?? {};

    const validBloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

    if (typeof name !== "string" || !name.trim()) {
      res.status(400).json({ success: false, message: "Name is required" });
      return;
    }

    if (name.trim().length > 100) {
      res.status(400).json({ success: false, message: "Name must be 100 characters or fewer" });
      return;
    }

    if (bloodGroup && !validBloodGroups.includes(bloodGroup)) {
      res.status(400).json({ success: false, message: "Invalid blood group" });
      return;
    }

    if (typeof image !== "string" || (image.trim() !== "" && !image.trim().startsWith("https://"))) {
      res.status(400).json({ success: false, message: "Please provide a valid HTTPS profile image URL" });
      return;
    }

    if (
      typeof district !== "string" || !district.trim() ||
      typeof upazila !== "string" || !upazila.trim()
    ) {
      res.status(400).json({ success: false, message: "District and upazila are required" });
      return;
    }

    const users = getDB().collection<any>(USERS_COLLECTION);

    const filter = {
      $or: [
        { _id: currentUser.id },
        { id: currentUser.id },
        { email: currentUser.email },
      ],
    };

    const result = await users.updateOne(filter, {
      $set: {
        name: name.trim(),
        image: image.trim(),
        bloodGroup: bloodGroup || "",
        district: district.trim(),
        upazila: upazila.trim(),
        updatedAt: new Date(),
      },
    });

    if (result.matchedCount === 0) {
      res.status(404).json({ success: false, message: "Profile not found" });
      return;
    }

    const updatedUser = await users.findOne(filter, {
      projection: {
        _id: 0,
        id: 1,
        name: 1,
        email: 1,
        image: 1,
        role: 1,
        status: 1,
        bloodGroup: 1,
        district: 1,
        upazila: 1,
      },
    });

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: updatedUser,
    });
  } catch (error) {
    console.error("Update my profile error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update your profile",
    });
  }
}