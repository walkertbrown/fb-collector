import type { Profile } from "@/types/database";

export type VerificationStatus =
  | "incomplete"
  | "pending"
  | "approved"
  | "rejected";

export function hasRequiredSocials(
  profile: Pick<Profile, "facebook_handle" | "instagram_handle">,
) {
  return Boolean(
    profile.facebook_handle?.trim() || profile.instagram_handle?.trim(),
  );
}

export function isVerifiedMember(profile: Profile) {
  return profile.verification_status === "approved" && hasRequiredSocials(profile);
}

/** @deprecated Use isVerifiedMember for platform access checks. */
export function isProfileComplete(profile: Profile) {
  return isVerifiedMember(profile);
}

export function isPendingVerification(profile: Profile) {
  return profile.verification_status === "pending";
}

export function isRejected(profile: Profile) {
  return profile.verification_status === "rejected";
}

export function needsOnboarding(profile: Profile) {
  return (
    profile.verification_status === "incomplete" ||
    profile.verification_status === "rejected" ||
    !hasRequiredSocials(profile)
  );
}

export function normalizeHandle(value: FormDataEntryValue | null) {
  const trimmed = String(value ?? "").trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function normalizeUsername(value: FormDataEntryValue | null) {
  return String(value ?? "").trim().toLowerCase();
}

export const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,30}$/;

export function getVerificationRedirectPath(profile: Profile) {
  if (isVerifiedMember(profile)) {
    return `/profile/${profile.username}`;
  }

  if (isPendingVerification(profile)) {
    return "/pending";
  }

  return "/onboarding";
}
