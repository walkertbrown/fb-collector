import Link from "next/link";
import { redirect } from "next/navigation";

import { CreatePostForm, type ActiveListings } from "@/components/board/create-post-form";
import { SectionHeading } from "@/components/section-heading";
import { isProfileComplete } from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";
import { getMyAuctions } from "@/lib/auctions/queries";
import { getMySales } from "@/lib/sales/queries";
import { getMyWaffles } from "@/lib/waffles/queries";

export default async function NewBoardPostPage() {
  const { user, profile } = await getCurrentProfile();

  if (!user) {
    redirect("/signup");
  }

  if (!profile || !isProfileComplete(profile)) {
    redirect("/onboarding");
  }

  const [salesResult, auctionsResult, wafflesResult] = await Promise.all([
    getMySales(user.id),
    getMyAuctions(user.id),
    getMyWaffles(user.id),
  ]);

  const activeListings: ActiveListings = {
    sales: (salesResult.sales ?? [])
      .filter((s) => s.status === "active")
      .map((s) => ({ id: s.id, title: s.title })),
    auctions: (auctionsResult.auctions ?? [])
      .filter((a) => a.status === "live" || a.status === "scheduled")
      .map((a) => ({ id: a.id, title: a.title })),
    waffles: (wafflesResult.waffles ?? [])
      .filter((w) => w.status === "open")
      .map((w) => ({ id: w.id, title: w.title })),
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <SectionHeading
        eyebrow="Community board"
        title="Create a post"
        description="Share with the community or advertise something you are selling."
      />
      <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <CreatePostForm activeListings={activeListings} />
      </div>
      <p className="mt-6 text-center text-sm text-stone-600">
        <Link href="/board" className="font-medium text-stone-900 underline">
          Back to board
        </Link>
      </p>
    </div>
  );
}
