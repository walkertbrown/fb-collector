"use server";

import { createHash } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { isVerifiedMember } from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type WaffleActionState = {
  error?: string;
};

function getString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function createWaffle(
  _prevState: WaffleActionState,
  formData: FormData,
): Promise<WaffleActionState> {
  const { user, profile } = await getCurrentProfile();

  if (!user || !profile || !isVerifiedMember(profile)) {
    return { error: "You must be a verified member to host a waffle." };
  }

  const title = getString(formData, "title");
  const description = getString(formData, "description");
  const imageUrl = getString(formData, "image_url");
  const donationPerSpotRaw = getString(formData, "donation_per_spot");
  const totalSpotsRaw = getString(formData, "total_spots");
  const endsAt = getString(formData, "ends_at");
  const amoeEnabled = formData.get("amoe_enabled") !== "false";
  const category = getString(formData, "category") || null;

  if (title.length < 3) {
    return { error: "Title must be at least 3 characters." };
  }

  if (title.length > 120) {
    return { error: "Title must be 120 characters or fewer." };
  }

  const donationPerSpot = parseFloat(donationPerSpotRaw);
  if (isNaN(donationPerSpot) || donationPerSpot <= 0) {
    return { error: "Donation per spot must be a positive number." };
  }

  const totalSpots = parseInt(totalSpotsRaw, 10);
  if (isNaN(totalSpots) || totalSpots < 1) {
    return { error: "Total spots must be at least 1." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("waffles")
    .insert({
      host_id: user.id,
      title,
      description,
      image_url: imageUrl || null,
      donation_per_spot: donationPerSpot,
      total_spots: totalSpots,
      ends_at: endsAt || null,
      amoe_enabled: amoeEnabled,
      category,
      status: "draft",
    })
    .select("id")
    .single();

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/waffles");
  redirect(`/waffles/${data.id}`);
}

export async function publishWaffle(waffleId: string) {
  const { user, profile } = await getCurrentProfile();

  if (!user || !profile || !isVerifiedMember(profile)) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: waffle } = await supabase
    .from("waffles")
    .select("host_id, status")
    .eq("id", waffleId)
    .single();

  if (!waffle || waffle.host_id !== user.id || waffle.status !== "draft") {
    redirect(`/waffles/${waffleId}`);
  }

  await supabase
    .from("waffles")
    .update({ status: "open" })
    .eq("id", waffleId);

  await supabase.rpc("seed_waffle_spots", { p_waffle_id: waffleId });

  revalidatePath(`/waffles/${waffleId}`);
  revalidatePath("/waffles");
  redirect(`/waffles/${waffleId}`);
}

export async function claimSpot(spotId: string) {
  const { user, profile } = await getCurrentProfile();

  if (!user || !profile || !isVerifiedMember(profile)) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: spot } = await supabase
    .from("waffle_spots")
    .select("waffle_id, status")
    .eq("id", spotId)
    .single();

  if (!spot || spot.status !== "available") {
    redirect(`/waffles/${spot?.waffle_id ?? ""}`);
  }

  await supabase
    .from("waffle_spots")
    .update({
      claimant_id: user.id,
      status: "claimed",
      claimed_at: new Date().toISOString(),
    })
    .eq("id", spotId)
    .eq("status", "available");

  revalidatePath(`/waffles/${spot.waffle_id}`);
  redirect(`/waffles/${spot.waffle_id}`);
}

export async function markPaymentSent(spotId: string) {
  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: spot } = await supabase
    .from("waffle_spots")
    .select("waffle_id, status, claimant_id")
    .eq("id", spotId)
    .single();

  if (!spot || spot.claimant_id !== user.id || spot.status !== "claimed") {
    redirect(`/waffles/${spot?.waffle_id ?? ""}`);
  }

  await supabase
    .from("waffle_spots")
    .update({ status: "pending_payment" })
    .eq("id", spotId);

  revalidatePath(`/waffles/${spot.waffle_id}`);
  redirect(`/waffles/${spot.waffle_id}`);
}

export async function confirmPayment(spotId: string) {
  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: spot } = await supabase
    .from("waffle_spots")
    .select("waffle_id, status")
    .eq("id", spotId)
    .single();

  if (!spot || spot.status !== "pending_payment") {
    redirect(`/waffles/${spot?.waffle_id ?? ""}`);
  }

  const { data: waffle } = await supabase
    .from("waffles")
    .select("host_id")
    .eq("id", spot.waffle_id)
    .single();

  if (!waffle || waffle.host_id !== user.id) {
    redirect(`/waffles/${spot.waffle_id}`);
  }

  await supabase
    .from("waffle_spots")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", spotId);

  revalidatePath(`/waffles/${spot.waffle_id}`);
  redirect(`/waffles/${spot.waffle_id}`);
}

export async function closeWaffle(waffleId: string) {
  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: waffle } = await supabase
    .from("waffles")
    .select("host_id, status")
    .eq("id", waffleId)
    .single();

  if (!waffle || waffle.host_id !== user.id || waffle.status !== "open") {
    redirect(`/waffles/${waffleId}`);
  }

  await supabase
    .from("waffles")
    .update({ status: "closed" })
    .eq("id", waffleId);

  revalidatePath(`/waffles/${waffleId}`);
  redirect(`/waffles/${waffleId}`);
}

export async function runDraw(waffleId: string) {
  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: waffle } = await supabase
    .from("waffles")
    .select("host_id, status")
    .eq("id", waffleId)
    .single();

  if (!waffle || waffle.host_id !== user.id || waffle.status !== "closed") {
    redirect(`/waffles/${waffleId}`);
  }

  const { data: spots } = await supabase
    .from("waffle_spots")
    .select("id, spot_number, status")
    .eq("waffle_id", waffleId)
    .in("status", ["paid", "amoe"])
    .order("spot_number", { ascending: true });

  if (!spots || spots.length === 0) {
    redirect(`/waffles/${waffleId}`);
  }

  const seed = crypto.randomUUID();
  const hash = createHash("sha256").update(seed).digest("hex");
  const winningIndex = BigInt("0x" + hash.slice(0, 16)) % BigInt(spots.length);
  const winningSpot = spots[Number(winningIndex)];

  await supabase
    .from("waffles")
    .update({
      draw_seed: seed,
      draw_hash: hash,
      winning_spot_id: winningSpot.id,
      drawn_at: new Date().toISOString(),
      status: "drawn",
    })
    .eq("id", waffleId);

  revalidatePath(`/waffles/${waffleId}`);
  revalidatePath("/waffles");
  redirect(`/waffles/${waffleId}`);
}

export async function cancelWaffle(waffleId: string) {
  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: waffle } = await supabase
    .from("waffles")
    .select("host_id, status")
    .eq("id", waffleId)
    .single();

  if (
    !waffle ||
    waffle.host_id !== user.id ||
    !["draft", "open"].includes(waffle.status)
  ) {
    redirect(`/waffles/${waffleId}`);
  }

  await supabase
    .from("waffles")
    .update({ status: "cancelled" })
    .eq("id", waffleId);

  revalidatePath(`/waffles/${waffleId}`);
  revalidatePath("/waffles");
  redirect("/waffles");
}

export async function reactivateWaffle(waffleId: string) {
  const { user } = await getCurrentProfile();
  if (!user) redirect("/login");

  const supabase = await createClient();
  const { data: waffle } = await supabase
    .from("waffles")
    .select("host_id, moderation_status")
    .eq("id", waffleId)
    .single();

  if (!waffle || waffle.host_id !== user.id || waffle.moderation_status !== "paused") {
    redirect(`/waffles/${waffleId}`);
  }

  const { createAdminClient } = await import("@/lib/auth/admin");
  const admin = createAdminClient();
  await admin
    .from("waffles")
    .update({ moderation_status: "active", moderation_reason: null, moderated_at: null, moderated_by: null })
    .eq("id", waffleId);

  revalidatePath(`/waffles/${waffleId}`);
  revalidatePath("/waffles");
  redirect(`/waffles/${waffleId}`);
}
