"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createAdminClient, isAdminUser } from "@/lib/auth/admin";
import { getCurrentProfile } from "@/lib/auth/session";
import { getSiteUrl } from "@/lib/auth/site-url";
import { sendApprovalEmail } from "@/lib/email/send-approval";
import { sendRejectionEmail } from "@/lib/email/send-rejection";

export type AdminActionState = {
  error?: string;
  success?: string;
};

const REJECTION_COOLDOWN_DAYS = 30;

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

function redirectPostsWithMessage(type: "success" | "error", message: string): never {
  const param = type === "success" ? "success" : "error";
  redirect(`/admin/posts?${param}=${encodeURIComponent(message)}`);
}

function redirectListingsWithMessage(type: "success" | "error", message: string): never {
  const param = type === "success" ? "success" : "error";
  redirect(`/admin/listings?${param}=${encodeURIComponent(message)}`);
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
      rejected_at: null,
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

  const { data: profile, error: fetchError } = await admin
    .from("profiles")
    .select("id, username, email, verification_status")
    .eq("id", profileId)
    .single();

  if (fetchError || !profile) {
    redirectWithMessage("error", "Member not found.");
  }

  if (profile.verification_status !== "pending") {
    redirectWithMessage("error", "This member is not pending review.");
  }

  const rejectedAt = new Date();
  const reapplyDate = new Date(
    rejectedAt.getTime() + REJECTION_COOLDOWN_DAYS * 24 * 60 * 60 * 1000,
  );

  const { error } = await admin
    .from("profiles")
    .update({
      verification_status: "rejected",
      rejection_reason: trimmedReason,
      rejected_at: rejectedAt.toISOString(),
      verified_at: null,
    })
    .eq("id", profileId)
    .eq("verification_status", "pending");

  if (error) {
    redirectWithMessage("error", error.message);
  }

  if (profile.email) {
    const siteUrl = await getSiteUrl();
    try {
      await sendRejectionEmail({
        to: profile.email,
        username: profile.username,
        reason: trimmedReason,
        reapplyDate,
        siteUrl,
      });
    } catch {
      // Email failure doesn't block the rejection — member sees reason on next login
    }
  }

  revalidatePath("/admin/verifications");
  redirectWithMessage("success", `@${profile.username} rejected. Email sent.`);
}

export async function moderatePost(
  postId: string,
  action: "pause" | "remove",
  reason: string,
) {
  const { user } = await requireAdmin();

  const trimmedReason = reason.trim();
  if (!trimmedReason) {
    redirectPostsWithMessage("error", "Add a reason so the author understands what to fix.");
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("board_posts")
    .update({
      moderation_status: action === "pause" ? "paused" : "removed",
      moderation_reason: trimmedReason,
      moderated_at: new Date().toISOString(),
      moderated_by: user.id,
    })
    .eq("id", postId);

  if (error) {
    redirectPostsWithMessage("error", error.message);
  }

  revalidatePath("/board");
  revalidatePath(`/board/${postId}`);
  revalidatePath("/admin/posts");
  redirectPostsWithMessage(
    "success",
    action === "pause" ? "Post paused. Author can fix and reactivate." : "Post removed.",
  );
}

export async function adminReactivatePost(postId: string) {
  await requireAdmin();

  const admin = createAdminClient();
  const { error } = await admin
    .from("board_posts")
    .update({
      moderation_status: "active",
      moderation_reason: null,
      moderated_at: null,
      moderated_by: null,
    })
    .eq("id", postId);

  if (error) {
    redirectPostsWithMessage("error", error.message);
  }

  revalidatePath("/board");
  revalidatePath(`/board/${postId}`);
  revalidatePath("/admin/posts");
  redirectPostsWithMessage("success", "Post reactivated.");
}

type ListingKind = "auction" | "sale" | "waffle";

function listingTable(kind: ListingKind) {
  if (kind === "auction") return "auctions" as const;
  if (kind === "sale") return "sales" as const;
  return "waffles" as const;
}

export async function moderateListing(
  listingId: string,
  kind: ListingKind,
  action: "pause" | "remove",
  reason: string,
) {
  const { user } = await requireAdmin();

  const trimmedReason = reason.trim();
  if (!trimmedReason) {
    redirectListingsWithMessage("error", "Add a reason so the host understands what to fix.");
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from(listingTable(kind))
    .update({
      moderation_status: action === "pause" ? "paused" : "removed",
      moderation_reason: trimmedReason,
      moderated_at: new Date().toISOString(),
      moderated_by: user.id,
    })
    .eq("id", listingId);

  if (error) {
    redirectListingsWithMessage("error", error.message);
  }

  revalidatePath(`/${listingTable(kind)}/${listingId}`);
  revalidatePath(`/${listingTable(kind)}`);
  revalidatePath("/admin/listings");
  revalidatePath("/explore");
  redirectListingsWithMessage(
    "success",
    action === "pause" ? "Listing paused. Host can fix and reactivate." : "Listing removed.",
  );
}

export async function adminReactivateListing(listingId: string, kind: ListingKind) {
  await requireAdmin();

  const admin = createAdminClient();
  const { error } = await admin
    .from(listingTable(kind))
    .update({
      moderation_status: "active",
      moderation_reason: null,
      moderated_at: null,
      moderated_by: null,
    })
    .eq("id", listingId);

  if (error) {
    redirectListingsWithMessage("error", error.message);
  }

  revalidatePath(`/${listingTable(kind)}/${listingId}`);
  revalidatePath(`/${listingTable(kind)}`);
  revalidatePath("/admin/listings");
  revalidatePath("/explore");
  redirectListingsWithMessage("success", "Listing reactivated.");
}

// Form-bound wrappers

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

export async function moderatePostAction(formData: FormData) {
  const postId = String(formData.get("postId") ?? "");
  const action = String(formData.get("action") ?? "") as "pause" | "remove";
  const reason = String(formData.get("reason") ?? "");
  await moderatePost(postId, action, reason);
}

export async function adminReactivatePostAction(postId: string) {
  await adminReactivatePost(postId);
}

export async function moderateListingAction(formData: FormData) {
  const listingId = String(formData.get("listingId") ?? "");
  const kind = String(formData.get("kind") ?? "") as ListingKind;
  const action = String(formData.get("action") ?? "") as "pause" | "remove";
  const reason = String(formData.get("reason") ?? "");
  await moderateListing(listingId, kind, action, reason);
}

export async function adminReactivateListingAction(
  listingId: string,
  kind: ListingKind,
) {
  await adminReactivateListing(listingId, kind);
}
