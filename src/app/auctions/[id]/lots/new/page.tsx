import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { AddLotForm } from "@/components/auctions/add-lot-form";
import { SectionHeading } from "@/components/section-heading";
import { isVerifiedMember } from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getAuctionById } from "@/lib/auctions/queries";

interface NewLotPageProps {
  params: Promise<{ id: string }>;
}

export default async function NewLotPage({ params }: NewLotPageProps) {
  const { id } = await params;

  if (!isSupabaseConfigured()) {
    notFound();
  }

  const { user, profile } = await getCurrentProfile();

  if (!user) {
    redirect("/signup");
  }

  if (!profile || !isVerifiedMember(profile)) {
    redirect("/onboarding");
  }

  const { auction } = await getAuctionById(id);

  if (!auction) {
    notFound();
  }

  if (auction.host_id !== user.id) {
    redirect(`/auctions/${id}`);
  }

  if (auction.status !== "draft" && auction.status !== "scheduled") {
    redirect(`/auctions/${id}`);
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <SectionHeading
        eyebrow="Auctions"
        title={`Add a lot to "${auction.title}"`}
        description="Lots stay pending until you take the auction live."
      />
      <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <AddLotForm auctionId={auction.id} userId={user.id} />
      </div>
      <p className="mt-6 text-center text-sm text-stone-600">
        <Link
          href={`/auctions/${auction.id}`}
          className="font-medium text-stone-900 underline"
        >
          Back to auction
        </Link>
      </p>
    </div>
  );
}
