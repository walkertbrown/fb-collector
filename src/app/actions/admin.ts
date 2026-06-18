"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createAdminClient, isAdminUser } from "@/lib/auth/admin";
import { getCurrentProfile } from "@/lib/auth/session";
import { getSiteUrl } from "@/lib/auth/site-url";
import { sendApprovalEmail } from "@/lib/email/send-approval";

export type AdminActionState = {
  error?: string;
  success?: string;
};

async function requireAdmin() {
  const { user, profile } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const allowed = await isAdminUser(user.id, user.email);

  if (!allowed) {
    redirect("/");
  }

  return { user, profile };
}

function redirectWithMessage(type: "success" | "error", message: string): never {
  const param = type === "success" ? "success" : "error";
  redirect(`/admin/verifications?${param}=${encodeURIComponent(message)}`);
}

export async function approveMember(profileId: string) {
  await requireAdmin();

  const admin = createAdminClient();
  const { data: profile, error } = await admin
    .from("profiles")
    .select("id, username, email, verification_status")
    .eq("id", profileId)
    .single();

  if (error || !profile) {
    redirectWithMessage("error", "Member not found.");
  }

  if (profile.verification_status !== "pending") {
    redirectWithMessage("error", "This member is not pending review.");
  }

  if (!profile.email) {
    redirectWithMessage("error", "Member has no email on file.");
  }

  const siteUrl = await getSiteUrl();

  try {
    await sendApprovalEmail({
      to: profile.email,
      username: profile.username,
      siteUrl,
    });
  } catch (emailError) {
    redirectWithMessage(
      "error",
      emailError instanceof Error
        ? emailError.message
        : "Failed to send approval email.",
    );
  }

  const { error: updateError } = await admin
    .from("profiles")
    .update({
      verification_status: "approved",
      verified_at: new Date().toISOString(),
      rejection_reason: null,
    })
    .eq("id", profileId);

  if (updateError) {
    redirectWithMessage(
      "error",
      `Email sent, but approval failed to save: ${updateError.message}`,
    );
  }

  revalidatePath("/admin/verifications");
  revalidatePath("/pending");
  redirectWithMessage(
    "success",
    `@${profile.username} approved. Email sent to ${profile.email}.`,
  );
}

export async function resendApprovalEmail(profileId: string) {
  await requireAdmin();

  const admin = createAdminClient();
  const { data: profile, error } = await admin
    .from("profiles")
    .select("id, username, email, verification_status")
    .eq("id", profileId)
    .single();

  if (error || !profile) {
    redirectWithMessage("error", "Member not found.");
  }

  if (profile.verification_status !== "approved") {
    redirectWithMessage("error", "Only approved members can receive a welcome email.");
  }

  if (!profile.email) {
    redirectWithMessage("error", "Member has no email on file.");
  }

  const siteUrl = await getSiteUrl();

  try {
    await sendApprovalEmail({
      to: profile.email,
      username: profile.username,
      siteUrl,
    });
  } catch (emailError) {
    redirectWithMessage(
      "error",
      emailError instanceof Error
        ? emailError.message
        : "Failed to resend approval email.",
    );
  }

  redirectWithMessage(
    "success",
    `Welcome email resent to ${profile.email}.`,
  );
}

export async function rejectMember(profileId: string, reason: string) {
  await requireAdmin();

  const trimmedReason = reason.trim();

  if (!trimmedReason) {
    redirectWithMessage("error", "Add a short reason so they know what to fix.");
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({
      verification_status: "rejected",
      rejection_reason: trimmedReason,
      verified_at: null,
    })
    .eq("id", profileId)
    .eq("verification_status", "pending");

  if (error) {
    redirectWithMessage("error", error.message);
  }

  revalidatePath("/admin/verifications");
  redirectWithMessage("success", "Member marked for resubmission.");
}

export async function approveMemberAction(profileId: string) {
  await approveMember(profileId);
}

export async function resendApprovalEmailAction(profileId: string) {
  await resendApprovalEmail(profileId);
}

export async function rejectMemberAction(formData: FormData) {
  const profileId = String(formData.get("profileId") ?? "");
  const reason = String(formData.get("reason") ?? "");
  await rejectMember(profileId, reason);
}
