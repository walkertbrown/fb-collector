import Link from "next/link";

import { AuctionCard } from "@/components/auctions/auction-card";
import { PostCard } from "@/components/board/post-card";
import { SaleCard } from "@/components/sales/sale-card";
import { SectionHeading } from "@/components/section-heading";
import { WaffleCard } from "@/components/waffles/waffle-card";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getExploreData } from "@/lib/explore/queries";

export default async function ExplorePage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <SectionHeading
          eyebrow="Explore"
          title="Active listings and community activity"
          description="Add your Supabase credentials to .env.local and restart the dev server."
        />
      </div>
    );
  }

  const { boardPosts, waffles, auctions, sales } = await getExploreData();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-14">
      <SectionHeading
        eyebrow="Explore"
        title="Active listings and community activity"
        description="Recent posts from the board and open listings across the community."
      />

      <section>
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="text-lg font-semibold text-stone-900">Recent from the board</h2>
          <Link
            href="/board"
            className="text-sm font-medium text-stone-600 transition-colors hover:text-stone-900"
          >
            View all &rarr;
          </Link>
        </div>
        {boardPosts.length > 0 ? (
          <div className="space-y-3">
            {boardPosts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-stone-500">No posts yet.</p>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="text-lg font-semibold text-stone-900">Open waffles</h2>
          <Link
            href="/waffles"
            className="text-sm font-medium text-stone-600 transition-colors hover:text-stone-900"
          >
            View all &rarr;
          </Link>
        </div>
        {waffles.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {waffles.map((waffle) => (
              <WaffleCard key={waffle.id} waffle={waffle} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-stone-500">No open waffles.</p>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="text-lg font-semibold text-stone-900">Live auctions</h2>
          <Link
            href="/auctions"
            className="text-sm font-medium text-stone-600 transition-colors hover:text-stone-900"
          >
            View all &rarr;
          </Link>
        </div>
        {auctions.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {auctions.map((auction) => (
              <AuctionCard key={auction.id} auction={auction} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-stone-500">No live auctions.</p>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="text-lg font-semibold text-stone-900">Active sales</h2>
          <Link
            href="/sales"
            className="text-sm font-medium text-stone-600 transition-colors hover:text-stone-900"
          >
            View all &rarr;
          </Link>
        </div>
        {sales.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sales.map((sale) => (
              <SaleCard key={sale.id} sale={sale} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-stone-500">No active sales.</p>
        )}
      </section>
    </div>
  );
}
