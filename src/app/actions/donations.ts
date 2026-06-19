"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createAdminClient, isAdminUser } from "@/lib/auth/admin";
import { getCurrentProfile } from "@/lib/auth/session";
import { fetchVenmoEmails } from "@/lib/email/venmo-sync";

const DONATION_THRESHOLD = 20;
const TOKENS_PER_GRANT = 10;

async function requireAdmin() {
  const { user } = await getCurrentProfile();
  if (!user) redirect("/login");
  const allowed = await isAdminUser(user.id, user.email);
  if (!allowed) redirect("/");
  return user;
}

async function processTokenGrants() {
  const admin = createAdminClient();

  const [{ data: stateRow }, { data: donations }] = await Promise.all([
    admin.from("token_queue_state").select("grants_issued").eq("id", 1).single(),
    admin.from("donations").select("amount"),
  ]);

  const grantsIssued = stateRow?.grants_issued ?? 0;
  const totalDonated = (donations ?? []).reduce((sum, d) => sum + Number(d.amount), 0);
  const thresholdsCrossed = Math.floor(totalDonated / DONATION_THRESHOLD);
  const newGrants = thresholdsCrossed - grantsIssued;

  if (newGrants <= 0) return;

  const { data: nextInQueue } = await admin
    .from("profiles")
    .select("id")
    .eq("verification_status", "approved")
    .order("verified_at", { ascending: true })
    .range(grantsIssued, grantsIssued + newGrants - 1);

  if (!nextInQueue?.length) return;

  for (const profile of nextInQueue) {
    await admin.rpc("grant_tokens", {
      p_user_id: profile.id,
      p_amount: TOKENS_PER_GRANT,
      p_reason: "queue_grant",
    });
  }

  await admin
    .from("token_queue_state")
    .update({ grants_issued: grantsIssued + nextInQueue.length })
    .eq("id", 1);
}

export async function syncVenmoDonations() {
  await requireAdmin();

  const admin = createAdminClient();

  const { data: existing } = await admin
    .from("donations")
    .select("email_message_id");

  const seenIds = new Set<string>(
    (existing ?? [])
      .map((d) => d.email_message_id)
      .filter((id): id is string => Boolean(id))
  );

  let parsed;
  try {
    parsed = await fetchVenmoEmails(seenIds);
  } catch (err) {
    redirect(
      `/admin/donations?error=${encodeURIComponent(
        err instanceof Error ? err.message : "IMAP connection failed"
      )}`
    );
  }

  if (!parsed.length) {
    revalidatePath("/admin/donations");
    redirect("/admin/donations?success=No+new+Venmo+payments+found");
  }

  const { error: insertError } = await admin.from("donations").insert(
    parsed.map((d) => ({
      amount: d.amount,
      donor_name: d.donorName,
      note: d.note,
      anonymous: d.anonymous,
      email_message_id: d.messageId,
    }))
  );

  if (insertError) {
    redirect(
      `/admin/donations?error=${encodeURIComponent(insertError.message)}`
    );
  }

  await processTokenGrants();

  revalidatePath("/admin/donations");
  redirect(
    `/admin/donations?success=${encodeURIComponent(
      `Imported ${parsed.length} payment${parsed.length === 1 ? "" : "s"}`
    )}`
  );
}
