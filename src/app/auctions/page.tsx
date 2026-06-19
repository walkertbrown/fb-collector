import Link from "next/link";

import { AuctionCard } from "@/components/auctions/auction-card";
import { SectionHeading } from "@/components/section-heading";
import { isVerifiedMember } from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getLiveAndScheduledAuctions } from "@/lib/auctions/queries";
import { CATEGORIES } from "@/lib/listings/categories";

interface AuctionsPageProps {
  searchParams: Promise<{ category?: string }>;
}

export default async function AuctionsPage({ searchParams }: AuctionsPageProps) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <SectionHeading
          eyebrow="Auctions"
          title="Connect Supabase to load auctions"
          description="Add your Supabase credentials to .env.local and restart the dev server."
        />
      </div>
    );
  }

  const { category } = await searchParams;
  const { auctions, error } = await getLiveAndScheduledAuctions(category);
  const { user, profile } = await getCurrentProfile();
  const canHost = Boolean(user && profile && isVerifiedMember(profile));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          eyebrow="Auctions"
          title="Multi-lot auction events"
          description="Browse live and scheduled auctions, then bid on individual lots. Winners pay the host off-platform. Free to host in v1."
        />
        {canHost ? (
          <Link
            href="/auctions/new"
            className="inline-flex h-11 items-center justify-center rounded-full bg-stone-900 px-5 text-sm font-medium text-white transition-colors hover:bg-stone-700"
          >
            Host an auction
          </Link>
        ) : (
          <Link
            href={user ? "/onboarding" : "/signup"}
            className="inline-flex h-11 items-center justify-center rounded-full border border-stone-300 px-5 text-sm font-medium text-stone-700 transition-colors hover:border-stone-400 hover:text-stone-900"
          >
            Sign up to participate
          </Link>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link
          href="/auctions"
          className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
            !category
              ? "bg-stone-900 text-white"
              : "border border-stone-300 text-stone-700 hover:border-stone-400 hover:text-stone-900"
          }`}
        >
          All
        </Link>
        {CATEGORIES.map((cat) => (
          <Link
            key={cat}
            href={`/auctions?category=${encodeURIComponent(cat)}`}
            className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
              category === cat
                ? "bg-stone-900 text-white"
                : "border border-stone-300 text-stone-700 hover:border-stone-400 hover:text-stone-900"
            }`}
          >
            {cat}
          </Link>
        ))}
      </div>

      {error ? (
        <p className="mt-8 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Could not load auctions: {error.message}
        </p>
      ) : null}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {auctions.length > 0 ? (
          auctions.map((auction) => (
            <AuctionCard key={auction.id} auction={auction} />
          ))
        ) : (
          <div className="col-span-full rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
            <p className="text-base font-medium text-stone-900">
              No live or scheduled auctions{category ? ` in ${category}` : ""} right now
            </p>
            <p className="mt-2 text-sm text-stone-600">
              Check back soon, or host your own.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
