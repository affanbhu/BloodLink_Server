export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role?: "donor" | "volunteer" | "admin";
  status?: "active" | "blocked";
  bloodGroup?: string;
  district?: string;
  upazila?: string;
  image?: string;
  createdAt?: Date;
}

export const USERS_COLLECTION = "user";
