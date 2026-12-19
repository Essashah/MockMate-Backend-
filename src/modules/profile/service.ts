import type { Db } from "../../lib/supabase";

const PROFILE_COLUMNS = "id, full_name, school, role, is_paid";

export type ProfileRow = {
  id: string;
  full_name: string | null;
  school: string | null;
  role: "student" | "teacher" | "admin";
  is_paid: boolean;
};

export type ProfileChanges = {
  full_name?: string;
  school?: string | null;
};

// Both functions expect a user-scoped client, so row-level security decides what is visible
// and which columns may change. The column grant means `role` and `is_paid` can never be written here.

export async function getProfile(db: Db, userId: string): Promise<ProfileRow | null> {
  const { data, error } = await db.from("profiles").select(PROFILE_COLUMNS).eq("id", userId).maybeSingle();

  if (error) {
    throw new Error(`Failed to load profile: ${error.message}`);
  }
  return data;
}

export async function updateProfile(
  db: Db,
  userId: string,
  changes: ProfileChanges,
): Promise<ProfileRow | null> {
  const { data, error } = await db
    .from("profiles")
    .update(changes)
    .eq("id", userId)
    .select(PROFILE_COLUMNS)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to update profile: ${error.message}`);
  }
  return data;
}
