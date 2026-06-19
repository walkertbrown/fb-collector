import { createClient } from "@/lib/supabase/server";
import type { Flag, Profile } from "@/types/database";

type FlagProfile = Pick<Profile, "username" | "display_name">;

export type FlagWithProfiles = Flag & {
  flagger: FlagProfile | null;
  flagged_user: FlagProfile | null;
};

export async function getFlagById(id: string) {
  const supabase = await createClient();

  const { data: flag, error } = await supabase
    .from("flags")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !flag) {
    return { flag: null, error };
  }

  const [{ data: flagger }, { data: flaggedUser }] = await Promise.all([
    supabase
      .from("profiles")
      .select("username, display_name")
      .eq("id", flag.flagger_id)
      .single(),
    supabase
      .from("profiles")
      .select("username, display_name")
      .eq("id", flag.flagged_user_id)
      .single(),
  ]);

  return {
    flag: {
      ...flag,
      flagger: (flagger as FlagProfile | null) ?? null,
      flagged_user: (flaggedUser as FlagProfile | null) ?? null,
    } as FlagWithProfiles,
    error: null,
  };
}

export async function getFlagsForUser(userId: string) {
  const supabase = await createClient();

  const { data: flags, error } = await supabase
    .from("flags")
    .select("*")
    .eq("flagged_user_id", userId)
    .order("created_at", { ascending: false });

  if (error || !flags?.length) {
    return { flags: [] as FlagWithProfiles[], error };
  }

  const flaggerIds = [...new Set(flags.map((f) => f.flagger_id))];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .in("id", flaggerIds);

  const profileById = new Map(profiles?.map((p) => [p.id, p]) ?? []);

  return {
    flags: flags.map((f) => ({
      ...f,
      flagger: (profileById.get(f.flagger_id) as FlagProfile | undefined) ?? null,
      flagged_user: null,
    })) as FlagWithProfiles[],
    error: null,
  };
}

export async function getFlagsByFlagger(userId: string) {
  const supabase = await createClient();

  const { data: flags, error } = await supabase
    .from("flags")
    .select("*")
    .eq("flagger_id", userId)
    .order("created_at", { ascending: false });

  if (error || !flags?.length) {
    return { flags: [] as FlagWithProfiles[], error };
  }

  const flaggedUserIds = [...new Set(flags.map((f) => f.flagged_user_id))];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .in("id", flaggedUserIds);

  const profileById = new Map(profiles?.map((p) => [p.id, p]) ?? []);

  return {
    flags: flags.map((f) => ({
      ...f,
      flagger: null,
      flagged_user:
        (profileById.get(f.flagged_user_id) as FlagProfile | undefined) ?? null,
    })) as FlagWithProfiles[],
    error: null,
  };
}
