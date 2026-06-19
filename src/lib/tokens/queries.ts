import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/auth/admin";

export interface TokenTransaction {
  id: string;
  amount: number;
  reason: string;
  created_at: string;
}

export interface QueueStats {
  totalInQueue: number;
  grantsIssued: number;
  totalDonated: number;
  nextThresholdAt: number;
  progressToNext: number;
}

export async function getTokenTransactions(userId: string): Promise<TokenTransaction[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("token_transactions")
    .select("id, amount, reason, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  return data ?? [];
}

export async function getQueuePosition(userId: string): Promise<number | null> {
  const admin = createAdminClient();

  const { data: profile } = await admin
    .from("profiles")
    .select("verified_at, verification_status")
    .eq("id", userId)
    .single();

  if (!profile || profile.verification_status !== "approved" || !profile.verified_at) {
    return null;
  }

  const { count } = await admin
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("verification_status", "approved")
    .lte("verified_at", profile.verified_at);

  return count ?? null;
}

export async function getQueueStats(): Promise<QueueStats> {
  const admin = createAdminClient();

  const [{ count: totalInQueue }, { data: stateRow }, { data: donations }] =
    await Promise.all([
      admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("verification_status", "approved"),
      admin.from("token_queue_state").select("grants_issued").eq("id", 1).single(),
      admin.from("donations").select("amount"),
    ]);

  const grantsIssued = stateRow?.grants_issued ?? 0;
  const totalDonated = (donations ?? []).reduce((sum, d) => sum + Number(d.amount), 0);
  const nextThresholdAt = (Math.floor(totalDonated / 20) + 1) * 20;
  const progressToNext = totalDonated % 20;

  return {
    totalInQueue: totalInQueue ?? 0,
    grantsIssued,
    totalDonated,
    nextThresholdAt,
    progressToNext,
  };
}
