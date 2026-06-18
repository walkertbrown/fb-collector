import Link from "next/link";
import { redirect } from "next/navigation";

import { SectionHeading } from "@/components/section-heading";
import {
  getVerificationRedirectPath,
  isPendingVerification,
  isVerifiedMember,
} from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";

export default async function PendingPage() {
  const { user, profile } = await getCurrentProfile();

  if (!user) {
    redirect("/signup");
  }

  if (!profile) {
    redirect("/onboarding");
  }

  if (isVerifiedMember(profile)) {
    redirect(getVerificationRedirectPath(profile));
  }

  if (!isPendingVerification(profile)) {
    redirect("/onboarding");
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <SectionHeading
        eyebrow="Verification"
        title="Thanks — we are reviewing your profile"
        description="A real person checks social links before new members get access. You will receive an email when you are approved."
      />

      <div className="mt-8 space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <p className="text-sm leading-7 text-stone-700">
          Submitted as <span className="font-medium">@{profile.username}</span>
          {profile.referred_by ? (
            <>
              {" "}
              · referred by{" "}
              <span className="font-medium">{profile.referred_by}</span>
            </>
          ) : null}
        </p>

        <ul className="space-y-2 text-sm text-stone-700">
          {profile.facebook_handle ? (
            <li>
              <span className="font-medium">Facebook:</span>{" "}
              {profile.facebook_handle}
            </li>
          ) : null}
          {profile.instagram_handle ? (
            <li>
              <span className="font-medium">Instagram:</span>{" "}
              {profile.instagram_handle}
            </li>
          ) : null}
        </ul>

        <p className="text-sm text-stone-600">
          You can browse the site, but posting and transactions unlock after
          approval.
        </p>

        <Link
          href="/settings"
          className="inline-flex text-sm font-medium text-stone-900 underline"
        >
          Edit your submission
        </Link>
      </div>
    </div>
  );
}
