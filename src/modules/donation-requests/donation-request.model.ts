import { ObjectId } from "mongodb";

export type DonationRequestStatus =
  | "pending"
  | "inprogress"
  | "done"
  | "canceled";

export interface DonationRequest {
  _id?: ObjectId;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  requestMessage?: string;
  status: DonationRequestStatus;
  donorId?: string;
  donorName?: string;
  donorEmail?: string;
  createdAt: Date;
  updatedAt: Date;
}

export const DONATION_REQUESTS_COLLECTION = "donationRequests";
