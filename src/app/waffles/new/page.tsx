import Link from "next/link";
import { redirect } from "next/navigation";

import { CreateWaffleForm } from "@/components/waffles/create-waffle-form";
import { SectionHeading } from "@/components/section-heading";
import { isVerifiedMember } from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";

export default async function NewWafflePage() {
  const { user, profile } = await getCurrentProfile();

  if (!user) {
    redirect("/signup");
  }

  if (!profile || !isVerifiedMember(profile)) {
    redirect("/onboarding");
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <SectionHeading
        eyebrow="Waffles"
        title="Host a waffle"
        description="Create a donation-based giveaway. Spots will be seeded when you publish."
      />
      <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <CreateWaffleForm userId={user.id} />
      </div>
      <p className="mt-6 text-center text-sm text-stone-600">
        <Link href="/waffles" className="font-medium text-stone-900 underline">
          Back to waffles
        </Link>
      </p>
    </div>
  );
}
