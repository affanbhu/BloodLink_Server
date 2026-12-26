import type { Request, Response } from "express";
import { getDB } from "../../config/db.js";
import {
  DONATION_REQUESTS_COLLECTION,
  type DonationRequest,
} from "./donation-request.model.js";

const requiredFields = [
  "recipientName",
  "recipientDistrict",
  "recipientUpazila",
  "hospitalName",
  "fullAddress",
  "bloodGroup",
  "donationDate",
  "donationTime",
];

export async function createDonationRequest(
  req: Request,
  res: Response
) {
  try {
    const user = res.locals.user as {
      id: string;
      name: string;
      email: string;
      status?: string;
    };

    if (user.status !== "active") {
      res.status(403).json({
        success: false,
        message: "Only active users can create donation requests",
      });
      return;
    }

    const missingFields = requiredFields.filter(
      (field) =>
        typeof req.body[field] !== "string" ||
        !req.body[field].trim()
    );

    if (missingFields.length > 0) {
      res.status(400).json({
        success: false,
        message: "Please provide all required donation request fields",
        missingFields,
      });
      return;
    }

    const validBloodGroups = [
      "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-",
    ];

    if (!validBloodGroups.includes(req.body.bloodGroup)) {
      res.status(400).json({
        success: false,
        message: "Invalid blood group",
      });
      return;
    }

    const now = new Date();

    const donationRequest: DonationRequest = {
      requesterId: user.id,
      requesterName: user.name,
      requesterEmail: user.email,
      recipientName: req.body.recipientName.trim(),
      recipientDistrict: req.body.recipientDistrict.trim(),
      recipientUpazila: req.body.recipientUpazila.trim(),
      hospitalName: req.body.hospitalName.trim(),
      fullAddress: req.body.fullAddress.trim(),
      bloodGroup: req.body.bloodGroup,
      donationDate: req.body.donationDate.trim(),
      donationTime: req.body.donationTime.trim(),
      requestMessage:
        typeof req.body.requestMessage === "string"
          ? req.body.requestMessage.trim()
          : "",
      status: "pending",
      createdAt: now,
      updatedAt: now,
    };

    const result = await getDB()
      .collection<DonationRequest>(DONATION_REQUESTS_COLLECTION)
      .insertOne(donationRequest);

    res.status(201).json({
      success: true,
      message: "Donation request created successfully",
      data: {
        ...donationRequest,
        _id: result.insertedId,
      },
    });
  } catch (error) {
    console.error("Create donation request error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create donation request",
    });
  }
}

export async function getPendingDonationRequests(
  _req: Request,
  res: Response
) {
  try {
    const requests = await getDB()
      .collection<DonationRequest>(DONATION_REQUESTS_COLLECTION)
      .find({ status: "pending" })
      .sort({ createdAt: -1 })
      .toArray();

    res.status(200).json({
      success: true,
      count: requests.length,
      data: requests,
    });
  } catch (error) {
    console.error("Get pending donation requests error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve donation requests",
    });
  }
}
export async function getMyDonationRequests(
  req: Request,
  res: Response
) {
  try {
    const user = res.locals.user as { id: string };

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const validStatuses = [
      "pending",
      "inprogress",
      "done",
      "canceled",
    ];

    const status = req.query.status?.toString();

    const filter: Record<string, unknown> = {
      requesterId: user.id,
    };

    if (status && validStatuses.includes(status)) {
      filter.status = status;
    }

    const collection = getDB().collection<DonationRequest>(
      DONATION_REQUESTS_COLLECTION
    );

    const [requests, total] = await Promise.all([
      collection
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),
      collection.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: requests,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get my donation requests error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve your donation requests",
    });
  }
}
export async function updateDonationRequest(
  req: Request,
  res: Response
) {
  try {
    const user = res.locals.user as { id: string };
    const { ObjectId } = await import("mongodb");

    if (!ObjectId.isValid(String(req.params.id))) {
      res.status(400).json({
        success: false,
        message: "Invalid donation request ID",
      });
      return;
    }

    const allowedFields = [
      "recipientName",
      "recipientDistrict",
      "recipientUpazila",
      "hospitalName",
      "fullAddress",
      "bloodGroup",
      "donationDate",
      "donationTime",
      "requestMessage",
    ];

    const updates: Record<string, string> = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (typeof req.body[field] !== "string") {
          res.status(400).json({
            success: false,
            message: `Invalid value for ${field}`,
          });
          return;
        }

        updates[field] = req.body[field].trim();
      }
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
      return;
    }

    const validBloodGroups = [
      "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-",
    ];

    if (
      updates.bloodGroup &&
      !validBloodGroups.includes(updates.bloodGroup)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid blood group",
      });
      return;
    }

    const result = await getDB()
      .collection<DonationRequest>(DONATION_REQUESTS_COLLECTION)
      .updateOne(
        {
          _id: new ObjectId(String(req.params.id)),
          requesterId: user.id,
          status: "pending",
        },
        {
          $set: {
            ...updates,
            updatedAt: new Date(),
          },
        }
      );

    if (result.matchedCount === 0) {
      res.status(404).json({
        success: false,
        message: "Pending donation request not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Donation request updated successfully",
    });
  } catch (error) {
    console.error("Update donation request error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update donation request",
    });
  }
}

export async function deleteDonationRequest(
  req: Request,
  res: Response
) {
  try {
    const user = res.locals.user as { id: string };
    const { ObjectId } = await import("mongodb");

    if (!ObjectId.isValid(String(req.params.id))) {
      res.status(400).json({
        success: false,
        message: "Invalid donation request ID",
      });
      return;
    }

    const result = await getDB()
      .collection<DonationRequest>(DONATION_REQUESTS_COLLECTION)
      .deleteOne({
        _id: new ObjectId(String(req.params.id)),
        requesterId: user.id,
        status: "pending",
      });

    if (result.deletedCount === 0) {
      res.status(404).json({
        success: false,
        message: "Pending donation request not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Donation request deleted successfully",
    });
  } catch (error) {
    console.error("Delete donation request error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete donation request",
    });
  }
}
export async function acceptDonationRequest(
  req: Request,
  res: Response
) {
  try {
    const user = res.locals.user as {
      id: string;
      name: string;
      email: string;
      role?: string;
      status?: string;
    };

    const { ObjectId } = await import("mongodb");
    const requestId = String(req.params.id);

    if (!ObjectId.isValid(requestId)) {
      res.status(400).json({
        success: false,
        message: "Invalid donation request ID",
      });
      return;
    }

    if (user.status !== "active") {
      res.status(403).json({
        success: false,
        message: "Only active users can accept donation requests",
      });
      return;
    }

    const result = await getDB()
      .collection<DonationRequest>(DONATION_REQUESTS_COLLECTION)
      .updateOne(
        {
          _id: new ObjectId(requestId),
          status: "pending",
          requesterId: { $ne: user.id },
        },
        {
          $set: {
            status: "inprogress",
            donorId: user.id,
            donorName: user.name,
            donorEmail: user.email,
            updatedAt: new Date(),
          },
        }
      );

    if (result.matchedCount === 0) {
      res.status(404).json({
        success: false,
        message:
          "Pending request not found or you cannot accept your own request",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Donation request accepted successfully",
    });
  } catch (error) {
    console.error("Accept donation request error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to accept donation request",
    });
  }
}
export async function updateDonationRequestStatus(
  req: Request,
  res: Response
) {
  try {
    const user = res.locals.user as { id: string };
    const { ObjectId } = await import("mongodb");

    const requestId = String(req.params.id);
    const { status } = req.body;

    if (!ObjectId.isValid(requestId)) {
      res.status(400).json({
        success: false,
        message: "Invalid donation request ID",
      });
      return;
    }

    if (!["done", "canceled"].includes(status)) {
      res.status(400).json({
        success: false,
        message: "Status must be done or canceled",
      });
      return;
    }

    const result = await getDB()
      .collection<DonationRequest>(DONATION_REQUESTS_COLLECTION)
      .updateOne(
        {
          _id: new ObjectId(requestId),
          requesterId: user.id,
          status: "inprogress",
        },
        {
          $set: {
            status,
            updatedAt: new Date(),
          },
        }
      );

    if (result.matchedCount === 0) {
      res.status(404).json({
        success: false,
        message: "In-progress donation request not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: `Donation request marked as ${status}`,
    });
  } catch (error) {
    console.error("Update donation request status error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update donation request status",
    });
  }
}
export async function getAllDonationRequests(
  req: Request,
  res: Response
) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
    const status = String(req.query.status || "");
    const search = String(req.query.search || "").trim();

    const validStatuses = ["pending", "inprogress", "done", "canceled"];

    const filter: Record<string, unknown> = {};

    if (status && validStatuses.includes(status)) {
      filter.status = status;
    }

    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { recipientName: { $regex: escapedSearch, $options: "i" } },
        { requesterName: { $regex: escapedSearch, $options: "i" } },
        { bloodGroup: { $regex: escapedSearch, $options: "i" } },
      ];
    }

    const collection = getDB().collection<DonationRequest>(
      DONATION_REQUESTS_COLLECTION
    );

    const [requests, total] = await Promise.all([
      collection
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),

      collection.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: requests,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get all donation requests error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve all donation requests",
    });
  }
}
export async function adminDeleteDonationRequest(
  req: Request,
  res: Response
) {
  try {
    const { ObjectId } = await import("mongodb");
    const requestId = String(req.params.id);

    if (!ObjectId.isValid(requestId)) {
      res.status(400).json({
        success: false,
        message: "Invalid donation request ID",
      });
      return;
    }

    const result = await getDB()
      .collection<DonationRequest>(DONATION_REQUESTS_COLLECTION)
      .deleteOne({
        _id: new ObjectId(requestId),
      });

    if (result.deletedCount === 0) {
      res.status(404).json({
        success: false,
        message: "Donation request not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Donation request deleted by admin successfully",
    });
  } catch (error) {
    console.error("Admin delete donation request error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete donation request",
    });
  }
}
export async function getDonationRequestById(
  req: Request,
  res: Response
) {
  try {
    const { ObjectId } = await import("mongodb");
    const requestId = String(req.params.id);

    if (!ObjectId.isValid(requestId)) {
      res.status(400).json({
        success: false,
        message: "Invalid donation request ID",
      });
      return;
    }

    const request = await getDB()
      .collection<DonationRequest>(DONATION_REQUESTS_COLLECTION)
      .findOne({
        _id: new ObjectId(requestId),
      });

    if (!request) {
      res.status(404).json({
        success: false,
        message: "Donation request not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: request,
    });
  } catch (error) {
    console.error("Get donation request details error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve donation request details",
    });
  }
}
export async function adminUpdateDonationRequestStatus(
  req: Request,
  res: Response
) {
  try {
    const { ObjectId } = await import("mongodb");
    const requestId = String(req.params.id);
    const { status } = req.body;

    const validStatuses = ["pending", "inprogress", "done", "canceled"];

    if (!ObjectId.isValid(requestId)) {
      res.status(400).json({
        success: false,
        message: "Invalid donation request ID",
      });
      return;
    }

    if (!validStatuses.includes(status)) {
      res.status(400).json({
        success: false,
        message: "Invalid donation request status",
      });
      return;
    }

    const result = await getDB()
      .collection<DonationRequest>(DONATION_REQUESTS_COLLECTION)
      .updateOne(
        { _id: new ObjectId(requestId) },
        {
          $set: {
            status,
            updatedAt: new Date(),
          },
        }
      );

    if (result.matchedCount === 0) {
      res.status(404).json({
        success: false,
        message: "Donation request not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Donation request status updated successfully",
    });
  } catch (error) {
    console.error("Admin update donation request status error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update donation request status",
    });
  }
}
