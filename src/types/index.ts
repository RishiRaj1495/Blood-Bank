// ── User / Auth ────────────────────────────────────────────────────────────────
export type UserRole = "DONOR" | "RECIPIENT" | "ADMIN";

export interface User {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
  bloodGroup: string;
  phone?: string;
  dateOfBirth?: string;
  address?: string;
  lastDonated?: string | null;
}

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

// ── Blood ──────────────────────────────────────────────────────────────────────
export const BLOOD_GROUPS = [
  "A_POS", "A_NEG", "B_POS", "B_NEG",
  "AB_POS", "AB_NEG", "O_POS", "O_NEG",
] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export const BLOOD_GROUP_LABELS: Record<BloodGroup, string> = {
  A_POS: "A+", A_NEG: "A−",
  B_POS: "B+", B_NEG: "B−",
  AB_POS: "AB+", AB_NEG: "AB−",
  O_POS: "O+",  O_NEG: "O−",
};

// ── Donations ──────────────────────────────────────────────────────────────────
export type DonationStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface Donation {
  id: string;
  donorId: string;
  units: number;
  donationDate: string;
  bloodGroup: BloodGroup;
  notes?: string;
  status: DonationStatus;
  createdAt?: string;
}

// ── Blood Requests ─────────────────────────────────────────────────────────────
export type RequestStatus = "PENDING" | "APPROVED" | "FULFILLED" | "REJECTED";

export interface BloodRequest {
  id: string;
  requesterId: string;
  bloodGroup: BloodGroup;
  units: number;
  hospitalName: string;
  status: RequestStatus;
  createdAt?: string;
}

// ── Inventory ──────────────────────────────────────────────────────────────────
export type Inventory = Record<string, { units: number; updatedAt?: string }>;

// ── Admin Stats ────────────────────────────────────────────────────────────────
export interface AdminStats {
  usersCount: number;
  totalDonations: number;
  pendingDonations: number;
  totalRequests: number;
  pendingRequests: number;
  totalUnitsInStock: number;
}
