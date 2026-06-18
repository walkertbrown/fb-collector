import { redirect } from "next/navigation";

import { OnboardingForm } from "@/components/profile/onboarding-form";
import { SectionHeading } from "@/components/section-heading";
import { getCurrentProfile } from "@/lib/auth/session";

export default async function SettingsPage() {
  const { user, profile } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  if (!profile) {
    redirect("/signup");
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <SectionHeading
        eyebrow="Settings"
        title="Edit your profile"
        description="Update your public identity, social links, and payment handles."
      />
      <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm md:p-8">
        <OnboardingForm profile={profile} submitLabel="Save changes" />
      </div>
    </div>
  );
}
