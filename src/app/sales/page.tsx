import Link from "next/link";

import { SaleCard } from "@/components/sales/sale-card";
import { SectionHeading } from "@/components/section-heading";
import { isVerifiedMember } from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getActiveSales } from "@/lib/sales/queries";
import { CATEGORIES } from "@/lib/listings/categories";

interface SalesPageProps {
  searchParams: Promise<{ category?: string }>;
}

export default async function SalesPage({ searchParams }: SalesPageProps) {
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <SectionHeading
          eyebrow="Direct Sales"
          title="Connect Supabase to load listings"
          description="Add your Supabase credentials to .env.local and restart the dev server."
        />
      </div>
    );
  }

  const { category } = await searchParams;
  const { sales, error } = await getActiveSales(category);
  const { user, profile } = await getCurrentProfile();
  const canSell = Boolean(user && profile && isVerifiedMember(profile));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          eyebrow="Direct Sales"
          title="Fixed-price listings"
          description="Sellers list items at a fixed price. Claim an item to buy it — payment happens off-platform via the seller's handles."
        />
        {canSell ? (
          <Link
            href="/sales/new"
            className="inline-flex h-11 items-center justify-center rounded-full bg-stone-900 px-5 text-sm font-medium text-white transition-colors hover:bg-stone-700"
          >
            List an item
          </Link>
        ) : (
          <Link
            href={user ? "/onboarding" : "/signup"}
            className="inline-flex h-11 items-center justify-center rounded-full border border-stone-300 px-5 text-sm font-medium text-stone-700 transition-colors hover:border-stone-400 hover:text-stone-900"
          >
            Sign up to buy or sell
          </Link>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link
          href="/sales"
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
            href={`/sales?category=${encodeURIComponent(cat)}`}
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
          Could not load listings: {error.message}
        </p>
      ) : null}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sales.length > 0 ? (
          sales.map((sale) => <SaleCard key={sale.id} sale={sale} />)
        ) : (
          <div className="col-span-full rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
            <p className="text-base font-medium text-stone-900">
              No active listings{category ? ` in ${category}` : ""} right now
            </p>
            <p className="mt-2 text-sm text-stone-600">
              Check back soon, or list your own item.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
