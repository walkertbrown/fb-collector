"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { FlagStatus, TransactionKind } from "@/types/database";

export type FlagActionState = {
  error?: string;
  success?: boolean;
};

function getString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function createFlag(
  _prevState: FlagActionState,
  formData: FormData,
): Promise<FlagActionState> {
  const { user } = await getCurrentProfile();

  if (!user) {
    return { error: "You must be signed in to file a flag." };
  }

  const flaggedUserId = getString(formData, "flagged_user_id");
  const transactionKind = getString(formData, "transaction_kind") as TransactionKind;
  const transactionId = getString(formData, "transaction_id");
  const reason = getString(formData, "reason");

  if (!flaggedUserId) {
    return { error: "Flagged user is required." };
  }

  if (flaggedUserId === user.id) {
    return { error: "You cannot flag yourself." };
  }

  const validKinds: TransactionKind[] = ["waffle", "auction_lot", "sale"];
  if (!validKinds.includes(transactionKind)) {
    return { error: "Transaction kind must be waffle, auction_lot, or sale." };
  }

  if (!transactionId) {
    return { error: "Transaction ID is required." };
  }

  if (reason.length < 10) {
    return { error: "Reason must be at least 10 characters." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("flags")
    .insert({
      flagged_user_id: flaggedUserId,
      flagger_id: user.id,
      transaction_kind: transactionKind,
      transaction_id: transactionId,
      reason,
      status: "active",
    })
    .select("id")
    .single();

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/flags");
  redirect(`/flags/${data.id}`);
}

export async function addDisputeNote(
  _prevState: FlagActionState,
  formData: FormData,
): Promise<FlagActionState> {
  const { user } = await getCurrentProfile();

  if (!user) {
    return { error: "You must be signed in to add a note." };
  }

  const flagId = getString(formData, "flag_id");
  const note = getString(formData, "note");

  if (!flagId) {
    return { error: "Flag ID is required." };
  }

  if (!note) {
    return { error: "Note cannot be empty." };
  }

  const supabase = await createClient();
  const { data: flag, error: fetchError } = await supabase
    .from("flags")
    .select("flagger_id, flagged_user_id, status, dispute_notes")
    .eq("id", flagId)
    .single();

  if (fetchError || !flag) {
    return { error: "Flag not found." };
  }

  const isInvolved =
    user.id === flag.flagger_id || user.id === flag.flagged_user_id;
  if (!isInvolved) {
    return { error: "Only the flagger or flagged user can add notes." };
  }

  const activeStatuses: FlagStatus[] = ["active", "disputed"];
  if (!activeStatuses.includes(flag.status as FlagStatus)) {
    return { error: "Notes can only be added to active or disputed flags." };
  }

  const timestamp = new Date().toISOString();
  const newEntry = `\n\n[${timestamp}]\n${note}`;
  const updatedNotes = (flag.dispute_notes ?? "") + newEntry;

  const { error: updateError } = await supabase
    .from("flags")
    .update({
      dispute_notes: updatedNotes,
      status: "disputed",
    })
    .eq("id", flagId);

  if (updateError) {
    return { error: updateError.message };
  }

  revalidatePath(`/flags/${flagId}`);
  return { success: true };
}

export async function resolveFlag(flagId: string) {
  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: flag } = await supabase
    .from("flags")
    .select("flagger_id, status")
    .eq("id", flagId)
    .single();

  if (!flag || flag.flagger_id !== user.id) {
    redirect(`/flags/${flagId}`);
  }

  const resolvableStatuses: FlagStatus[] = ["active", "disputed"];
  if (!resolvableStatuses.includes(flag.status as FlagStatus)) {
    redirect(`/flags/${flagId}`);
  }

  await supabase
    .from("flags")
    .update({
      status: "resolved",
      resolved_at: new Date().toISOString(),
    })
    .eq("id", flagId);

  revalidatePath(`/flags/${flagId}`);
  redirect(`/flags/${flagId}`);
}

export async function dismissFlag(flagId: string) {
  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: flag } = await supabase
    .from("flags")
    .select("flagged_user_id, status")
    .eq("id", flagId)
    .single();

  if (!flag || flag.flagged_user_id !== user.id) {
    redirect(`/flags/${flagId}`);
  }

  const dismissableStatuses: FlagStatus[] = ["active", "disputed"];
  if (!dismissableStatuses.includes(flag.status as FlagStatus)) {
    redirect(`/flags/${flagId}`);
  }

  await supabase
    .from("flags")
    .update({ status: "dismissed" })
    .eq("id", flagId);

  revalidatePath(`/flags/${flagId}`);
  redirect(`/flags/${flagId}`);
}
