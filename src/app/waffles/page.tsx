import Link from "next/link";

import { WaffleCard } from "@/components/waffles/waffle-card";
import { SectionHeading } from "@/components/section-heading";
import { isVerifiedMember } from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getOpenWaffles } from "@/lib/waffles/queries";
import { CATEGORIES } from "@/lib/listings/categories";

interface WafflesPageProps {
  searchParams: Promise<{ category?: string }>;
}

export default async function WafflesPage({ searchParams }: WafflesPageProps) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <SectionHeading
          eyebrow="Waffles"
          title="Connect Supabase to load waffles"
          description="Add your Supabase credentials to .env.local and restart the dev server."
        />
      </div>
    );
  }

  const { category } = await searchParams;
  const { waffles, error } = await getOpenWaffles(category);
  const { user, profile } = await getCurrentProfile();
  const canHost = Boolean(user && profile && isVerifiedMember(profile));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          eyebrow="Waffles"
          title="Donation-based giveaways"
          description="Claim a numbered spot, donate to the host off-platform, and enter the verifiable draw. Free AMOE entry always available."
        />
        {canHost ? (
          <Link
            href="/waffles/new"
            className="inline-flex h-11 items-center justify-center rounded-full bg-stone-900 px-5 text-sm font-medium text-white transition-colors hover:bg-stone-700"
          >
            Host a waffle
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
          href="/waffles"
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
            href={`/waffles?category=${encodeURIComponent(cat)}`}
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
          Could not load waffles: {error.message}
        </p>
      ) : null}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {waffles.length > 0 ? (
          waffles.map((waffle) => (
            <WaffleCard key={waffle.id} waffle={waffle} />
          ))
        ) : (
          <div className="col-span-full rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
            <p className="text-base font-medium text-stone-900">
              No open waffles{category ? ` in ${category}` : ""} right now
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
