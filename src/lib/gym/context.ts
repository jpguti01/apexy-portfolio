import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { Gym, GymStaff, GymContext, GymStaffRole } from "./types";

const ROLE_PRIORITY: Record<GymStaffRole, number> = {
  owner: 3,
  manager: 2,
  trainer: 1,
};

type StaffWithGymRow = Pick<GymStaff, "gym_id" | "staff_role" | "can_view_all_members" | "id" | "profile_id" | "joined_at"> & {
  gyms: Gym | null;
};

/**
 * Resolve qual gym o `profile_id` deve ver ATIVAMENTE. Pra MVP escolhe a
 * gym onde tem maior role (owner > manager > trainer). Retorna null se o
 * profile não é staff de nenhuma academia ativa.
 */
export async function resolveActiveGymForProfile(
  supabase: SupabaseClient<Database>,
  profileId: string,
): Promise<GymContext | null> {
  const { data, error } = await supabase
    .from("gym_staff")
    .select("id, gym_id, profile_id, staff_role, can_view_all_members, joined_at, gyms!inner(*)")
    .eq("profile_id", profileId)
    .eq("gyms.status", "active");

  if (error) {
    throw new Error(`resolveActiveGymForProfile: ${error.message}`);
  }
  if (!data || data.length === 0) return null;

  const rows = data as unknown as StaffWithGymRow[];
  const sorted = [...rows].sort(
    (a, b) =>
      ROLE_PRIORITY[b.staff_role as GymStaffRole] - ROLE_PRIORITY[a.staff_role as GymStaffRole],
  );
  const top = sorted[0];
  if (!top.gyms) return null;

  return {
    gym: top.gyms,
    staff: {
      id: top.id,
      gym_id: top.gym_id,
      profile_id: top.profile_id,
      staff_role: top.staff_role,
      can_view_all_members: top.can_view_all_members,
      joined_at: top.joined_at,
    },
    isOwner: top.staff_role === "owner",
    isAdmin: false,
  };
}
