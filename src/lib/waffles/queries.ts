import { createClient } from "@/lib/supabase/server";
import type { Profile, Waffle } from "@/types/database";

type HostProfile = Pick<
  Profile,
  "username" | "display_name" | "venmo_handle" | "paypal_handle" | "cashapp_handle"
>;

export type WaffleWithHost = Waffle & {
  host: HostProfile | null;
};

export type WaffleSpotWithClaimant = {
  id: string;
  waffle_id: string;
  spot_number: number;
  claimant_id: string | null;
  status: "available" | "claimed" | "pending_payment" | "paid" | "amoe";
  payment_reference: string | null;
  payment_proof_url: string | null;
  claimed_at: string | null;
  paid_at: string | null;
  claimant: Pick<Profile, "username"> | null;
};

export async function getOpenWaffles(category?: string) {
  const supabase = await createClient();

  let query = supabase
    .from("waffles")
    .select("*")
    .eq("status", "open")
    .eq("moderation_status", "active");

  if (category) {
    query = query.eq("category", category);
  }

  const { data: waffles, error } = await query
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !waffles?.length) {
    return { waffles: [] as WaffleWithHost[], error };
  }

  const hostIds = [...new Set(waffles.map((w) => w.host_id))];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, username, display_name, venmo_handle, paypal_handle, cashapp_handle")
    .in("id", hostIds);

  const profileById = new Map(profiles?.map((p) => [p.id, p]) ?? []);

  return {
    waffles: waffles.map((w) => ({
      ...w,
      host: profileById.get(w.host_id) ?? null,
    })),
    error: null,
  };
}

export async function getWaffleById(id: string) {
  const supabase = await createClient();

  const { data: waffle, error } = await supabase
    .from("waffles")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !waffle) {
    return { waffle: null, error };
  }

  const { data: host } = await supabase
    .from("profiles")
    .select("username, display_name, venmo_handle, paypal_handle, cashapp_handle")
    .eq("id", waffle.host_id)
    .single();

  return {
    waffle: {
      ...waffle,
      host: host ?? null,
    } as WaffleWithHost,
    error: null,
  };
}

export async function getWaffleSpots(waffleId: string) {
  const supabase = await createClient();

  const { data: spots, error } = await supabase
    .from("waffle_spots")
    .select("*")
    .eq("waffle_id", waffleId)
    .order("spot_number", { ascending: true });

  if (error || !spots?.length) {
    return { spots: [] as WaffleSpotWithClaimant[], error };
  }

  const claimantIds = [
    ...new Set(spots.map((s) => s.claimant_id).filter(Boolean) as string[]),
  ];

  const profileById = new Map<string, Pick<Profile, "username">>();
  if (claimantIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, username")
      .in("id", claimantIds);
    profiles?.forEach((p) => profileById.set(p.id, p));
  }

  return {
    spots: spots.map((s) => ({
      ...s,
      claimant: s.claimant_id ? (profileById.get(s.claimant_id) ?? null) : null,
    })) as WaffleSpotWithClaimant[],
    error: null,
  };
}

export async function getMyWaffles(userId: string) {
  const supabase = await createClient();

  const { data: waffles, error } = await supabase
    .from("waffles")
    .select("*")
    .eq("host_id", userId)
    .order("created_at", { ascending: false });

  return { waffles: waffles ?? [], error };
}
