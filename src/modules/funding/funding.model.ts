import { ObjectId } from "mongodb";

export type FundingStatus =
  | "pending"
  | "success"
  | "failed"
  | "canceled";

export interface Funding {
  _id?: ObjectId;
  tranId: string;
  userId: string;
  name: string;
  email: string;
  amount: number;
  currency: "BDT";
  status: FundingStatus;
  valId?: string;
  bankTranId?: string;
  cardType?: string;
  createdAt: Date;
  updatedAt: Date;
  validatedAt?: Date;
}

export const FUNDING_COLLECTION = "fundings";
