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

      {isRejected(profile) && profile.rejection_reason ? (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          Your last submission needs changes: {profile.rejection_reason}
        </div>
      ) : null}

      <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm md:p-8">
        <OnboardingForm profile={profile} />
      </div>
    </div>
  );
}
