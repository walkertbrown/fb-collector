import Link from "next/link";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/auth/login-form";
import { SectionHeading } from "@/components/section-heading";
import { getVerificationRedirectPath } from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";

export default async function LoginPage() {
  const { user, profile } = await getCurrentProfile();

  if (user && profile) {
    redirect(getVerificationRedirectPath(profile));
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <SectionHeading
        eyebrow="Auth"
        title="Log in"
        description="Sign in to claim spots, bid, sell, and post on the board."
      />
      <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <LoginForm />
      </div>
      <p className="mt-6 text-center text-sm text-stone-600">
        Need an account?{" "}
        <Link href="/signup" className="font-medium text-stone-900 underline">
          Sign up
        </Link>
      </p>
    </div>
  );
}
