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

    if (user.status === "blocked") {
      res.status(403).json({
        success: false,
        message: "Blocked users cannot create donation requests",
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
