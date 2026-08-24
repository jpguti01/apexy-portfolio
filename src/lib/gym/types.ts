import type { Database } from "@/types/database";

export type Gym = Database["public"]["Tables"]["gyms"]["Row"];
export type GymInsert = Database["public"]["Tables"]["gyms"]["Insert"];

export type GymMember = Database["public"]["Tables"]["gym_members"]["Row"];
export type GymMemberInsert = Database["public"]["Tables"]["gym_members"]["Insert"];

export type GymStaff = Database["public"]["Tables"]["gym_staff"]["Row"];
export type GymStaffInsert = Database["public"]["Tables"]["gym_staff"]["Insert"];

export type GymStaffRole = "owner" | "manager" | "trainer";

export interface GymContext {
  gym: Gym;
  staff: GymStaff | null;
  isOwner: boolean;
  isAdmin: boolean;
}
