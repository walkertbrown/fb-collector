import Link from "next/link";
import { redirect } from "next/navigation";

import { CreateAuctionForm } from "@/components/auctions/create-auction-form";
import { SectionHeading } from "@/components/section-heading";
import { isVerifiedMember } from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";

export default async function NewAuctionPage() {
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
        eyebrow="Auctions"
        title="Host an auction"
        description="Create the auction event first, then add your lots. Nothing goes live until you publish."
      />
      <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <CreateAuctionForm />
      </div>
      <p className="mt-6 text-center text-sm text-stone-600">
        <Link href="/auctions" className="font-medium text-stone-900 underline">
          Back to auctions
        </Link>
      </p>
    </div>
  );
}
