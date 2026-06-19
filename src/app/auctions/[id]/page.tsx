import Link from "next/link";
import { notFound } from "next/navigation";

import { HostPanel } from "@/components/auctions/host-panel";
import { RealtimeLots } from "@/components/auctions/realtime-lots";
import { removeLot, reactivateAuction } from "@/app/actions/auctions";
import { SectionHeading } from "@/components/section-heading";
import { isVerifiedMember } from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  getAuctionById,
  getAuctionLots,
  getLotBids,
} from "@/lib/auctions/queries";

interface AuctionDetailPageProps {
  params: Promise<{ id: string }>;
}

const STATUS_BADGE: Record<string, string> = {
  draft: "bg-stone-100 text-stone-700",
  scheduled: "bg-blue-100 text-blue-900",
  live: "bg-amber-100 text-amber-900",
  ended: "bg-green-100 text-green-900",
  cancelled: "bg-red-100 text-red-700",
};

const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  scheduled: "Scheduled",
  live: "Live",
  ended: "Ended",
  cancelled: "Cancelled",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default async function AuctionDetailPage({
  params,
}: AuctionDetailPageProps) {
  const { id } = await params;

  if (!isSupabaseConfigured()) {
    notFound();
  }

  const { auction } = await getAuctionById(id);

  if (!auction || auction.moderation_status === "removed") {
    notFound();
  }

  const { lots } = await getAuctionLots(id);
  const { user, profile } = await getCurrentProfile();

  const isHost = user?.id === auction.host_id;
  const isPaused = auction.moderation_status === "paused";

  if (isPaused && !isHost) {
    notFound();
  }

  const isVerified = Boolean(user && profile && isVerifiedMember(profile));
  const canBid = isVerified && !isHost && !isPaused;
  const auctionLive = auction.status === "live";

  // Fetch initial bid history for each lot
  const lotBids = await Promise.all(
    lots.map(async (lot) => {
      const { bids } = await getLotBids(lot.id);
      return { lotId: lot.id, bids };
    }),
  );
  const bidsByLot = new Map(lotBids.map((lb) => [lb.lotId, lb.bids]));

  const hostName =
    auction.host?.display_name || auction.host?.username || "Member";

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link
        href="/auctions"
        className="text-sm font-medium text-stone-600 transition-colors hover:text-stone-900"
      >
        ← Back to auctions
      </Link>

      {isPaused ? (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <p className="font-medium">This auction has been paused by a moderator.</p>
          {auction.moderation_reason ? (
            <p className="mt-1">Reason: {auction.moderation_reason}</p>
          ) : null}
          <p className="mt-2 text-amber-800">Fix the issue above, then reactivate.</p>
          <form action={reactivateAuction.bind(null, auction.id)} className="mt-3">
            <button
              type="submit"
              className="rounded-full bg-amber-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-amber-900"
            >
              Reactivate auction
            </button>
          </form>
        </div>
      ) : null}

      <div className="mt-6 space-y-6">
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm md:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                STATUS_BADGE[auction.status] ?? "bg-stone-100 text-stone-700"
              }`}
            >
              {STATUS_LABEL[auction.status] ?? auction.status}
            </span>
            {auction.close_type === "auto_extend" ? (
              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                Auto-extend
              </span>
            ) : (
              <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-600">
                Hard close
              </span>
            )}
          </div>

          <SectionHeading title={auction.title} />

          <p className="mt-3 text-sm text-stone-600">
            Hosted by{" "}
            <Link
              href={`/profile/${auction.host?.username ?? ""}`}
              className="font-medium text-stone-900 hover:underline"
            >
              {hostName}
            </Link>
          </p>

          {auction.description ? (
            <p className="mt-5 whitespace-pre-wrap text-base leading-7 text-stone-800">
              {auction.description}
            </p>
          ) : null}

          <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">
                Lots
              </dt>
              <dd className="mt-1 text-lg font-semibold text-stone-900">
                {lots.length}
              </dd>
            </div>
            {auction.ends_at ? (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">
                  Ends
                </dt>
                <dd className="mt-1 text-sm font-medium text-stone-900">
                  {formatDate(auction.ends_at)}
                </dd>
              </div>
            ) : null}
            {auction.starts_at ? (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">
                  Started
                </dt>
                <dd className="mt-1 text-sm font-medium text-stone-900">
                  {formatDate(auction.starts_at)}
                </dd>
              </div>
            ) : null}
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">
                Payment window
              </dt>
              <dd className="mt-1 text-lg font-semibold text-stone-900">
                {auction.payment_window_hours}h
              </dd>
            </div>
          </dl>

          {auction.host ? (
            <div className="mt-6 border-t border-stone-100 pt-5">
              <p className="text-sm font-medium text-stone-800">
                Winners pay the host off-platform within{" "}
                {auction.payment_window_hours} hours:
              </p>
              <div className="mt-2 flex flex-wrap gap-3">
                {auction.host.venmo_handle ? (
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-800">
                    Venmo: @{auction.host.venmo_handle}
                  </span>
                ) : null}
                {auction.host.paypal_handle ? (
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-800">
                    PayPal: {auction.host.paypal_handle}
                  </span>
                ) : null}
                {auction.host.cashapp_handle ? (
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-800">
                    Cash App: ${auction.host.cashapp_handle}
                  </span>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        {auction.close_type === "auto_extend" ? (
          <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5">
            <p className="text-sm font-semibold text-blue-900">
              Auto-extend enabled
            </p>
            <p className="mt-1 text-sm text-blue-800">
              A bid placed within {auction.extend_window_minutes} minute
              {auction.extend_window_minutes === 1 ? "" : "s"} of the close
              extends the auction by {auction.extend_by_minutes} minute
              {auction.extend_by_minutes === 1 ? "" : "s"}.
            </p>
          </div>
        ) : null}

        {isHost ? (
          <>
            <HostPanel
              auctionId={auction.id}
              status={auction.status}
              lotCount={lots.length}
            />
            {(auction.status === "live" || auction.status === "scheduled") ? (
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                <p className="text-sm font-medium text-stone-800">
                  Share on the community board
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  Post it as an Auction promo so members see it in the feed.
                </p>
                <Link
                  href={`/board/new?type=auction&id=${auction.id}`}
                  className="mt-3 inline-block rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-stone-500 hover:bg-stone-50"
                >
                  Post to board
                </Link>
              </div>
            ) : null}
          </>
        ) : null}

        {!isVerified && auctionLive ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-sm">
            <p className="text-sm text-stone-600">
              <Link
                href={user ? "/onboarding" : "/signup"}
                className="font-medium text-stone-900 underline"
              >
                {user ? "Complete verification" : "Sign up"}
              </Link>{" "}
              to bid on lots.
            </p>
          </div>
        ) : null}

        <RealtimeLots
          auctionId={auction.id}
          initialLots={lots}
          initialBidsByLot={Object.fromEntries(bidsByLot)}
          canBid={canBid}
          isHost={isHost}
          auctionLive={auctionLive}
          auctionStatus={auction.status}
          currentUserId={user?.id}
        />
      </div>
    </div>
  );
}
