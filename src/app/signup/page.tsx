import Link from "next/link";
import { redirect } from "next/navigation";

import { SignupForm } from "@/components/auth/signup-form";
import { SectionHeading } from "@/components/section-heading";
import { getVerificationRedirectPath } from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";

export default async function SignupPage() {
  const { user, profile } = await getCurrentProfile();

  if (user && profile) {
    redirect(getVerificationRedirectPath(profile));
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <SectionHeading
        eyebrow="Auth"
        title="Create your account"
        description="After signup you will add your social links and public profile."
      />
      <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <SignupForm />
      </div>
      <p className="mt-6 text-center text-sm text-stone-600">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-stone-900 underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
