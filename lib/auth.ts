import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type UserRole = Database["public"]["Enums"]["user_role"];

export type CurrentUser = {
  id: string;
  email: string | null;
  fullName: string | null;
  role: UserRole;
  isPaid: boolean;
};

export const STAFF_ROLES: readonly UserRole[] = ["teacher", "admin"];

// cache() makes a layout and its page share one lookup per request instead of querying twice.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();

  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, is_paid")
    .eq("id", claims.sub)
    .single();
  if (!profile) {
    return null;
  }

  return {
    id: claims.sub,
    email: claims.email ?? null,
    fullName: profile.full_name,
    role: profile.role,
    isPaid: profile.is_paid,
  };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireRole(
  roles: readonly UserRole[],
): Promise<CurrentUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) {
    redirect("/subjects");
  }
  return user;
}