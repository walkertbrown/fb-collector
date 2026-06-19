import { redirect } from "next/navigation";

import { OnboardingForm } from "@/components/profile/onboarding-form";
import { SectionHeading } from "@/components/section-heading";
import {
  getVerificationRedirectPath,
  isPendingVerification,
  isRejected,
  isVerifiedMember,
} from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";

export default async function OnboardingPage() {
  const { user, profile } = await getCurrentProfile();

  if (!user) {
    redirect("/signup");
  }

  if (!profile) {
    redirect("/signup");
  }

  if (isVerifiedMember(profile)) {
    redirect(getVerificationRedirectPath(profile));
  }

  if (isPendingVerification(profile)) {
    redirect("/pending");
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <SectionHeading
        eyebrow="Setup"
        title="Apply for membership"
        description="Add your social links for manual review. You will get an email once approved."
      />

      {isRejected(profile) ? (() => {
        const rejectedAt = profile.rejected_at ? new Date(profile.rejected_at) : null;
        const cooldownEnd = rejectedAt
          ? new Date(rejectedAt.getTime() + 30 * 24 * 60 * 60 * 1000)
          : null;
        const inCooldown = cooldownEnd ? new Date() < cooldownEnd : false;

        if (inCooldown && cooldownEnd) {
          return (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
              <p className="font-medium">Reapplication not yet available.</p>
              {profile.rejection_reason ? (
                <p className="mt-1">Reason: {profile.rejection_reason}</p>
              ) : null}
              <p className="mt-1">
                You can resubmit on{" "}
                <strong>
                  {cooldownEnd.toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </strong>
                .
              </p>
            </div>
          );
        }

        return profile.rejection_reason ? (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            <p className="font-medium">Your last submission needs changes:</p>
            <p className="mt-1">{profile.rejection_reason}</p>
          </div>
        ) : null;
      })() : null}

      <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm md:p-8">
        <OnboardingForm profile={profile} />
      </div>
    </div>
  );
}
