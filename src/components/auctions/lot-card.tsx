"use client";

import { useState, useTransition } from "react";

import { placeBid, closeLot, matchReserve, declineReserve } from "@/app/actions/auctions";
import type {
  AuctionLotWithWinner,
  AuctionBidWithBidder,
} from "@/lib/auctions/queries";

interface LotCardProps {
  lot: AuctionLotWithWinner;
  bids: AuctionBidWithBidder[];
  canBid: boolean;
  isHost: boolean;
  auctionLive: boolean;
  currentUserId?: string;
}

const LOT_STATUS_BADGE: Record<string, string> = {
  pending: "bg-stone-100 text-stone-700",
  live: "bg-amber-100 text-amber-900",
  sold: "bg-green-100 text-green-900",
  unsold: "bg-stone-200 text-stone-700",
  cancelled: "bg-red-100 text-red-700",
  reserve_not_met: "bg-orange-100 text-orange-900",
};

const LOT_STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  live: "Live",
  sold: "Sold",
  unsold: "Unsold",
  cancelled: "Cancelled",
  reserve_not_met: "Reserve not met",
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function BidForm({
  lotId,
  minBid,
}: {
  lotId: string;
  minBid: number;
}) {
  const [error, setError] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();

  return (
    <form
      action={(formData: FormData) => {
        const amount = parseFloat(String(formData.get("amount") ?? ""));
        startTransition(async () => {
          const result = await placeBid(lotId, amount);
          setError(result?.error);
        });
      }}
      className="mt-4 space-y-2"
    >
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <label
            htmlFor={`bid-${lotId}`}
            className="block text-xs font-medium text-stone-600"
          >
            Your bid (min ${minBid.toFixed(2)})
          </label>
          <input
            id={`bid-${lotId}`}
            name="amount"
            type="number"
            step="0.01"
            min={minBid}
            defaultValue={minBid.toFixed(2)}
            required
            className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm text-stone-900 outline-none transition focus:border-stone-500 focus:ring-2 focus:ring-stone-200"
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-stone-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Placing..." : "Place bid"}
        </button>
      </div>
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      ) : null}
    </form>
  );
}

export function LotCard({
  lot,
  bids,
  canBid,
  isHost,
  auctionLive,
  currentUserId,
}: LotCardProps) {
  const currentBid = Number(lot.current_bid);
  const startingBid = Number(lot.starting_bid);
  const increment = Number(lot.bid_increment);
  const hasBids = currentBid > 0;
  const minBid = hasBids ? currentBid + increment : startingBid;

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-stone-500">
              Lot #{lot.lot_number}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                LOT_STATUS_BADGE[lot.status] ?? "bg-stone-100 text-stone-700"
              }`}
            >
              {LOT_STATUS_LABEL[lot.status] ?? lot.status}
            </span>
          </div>
          <h3 className="mt-1 text-base font-semibold text-stone-900">
            {lot.title}
          </h3>
        </div>
      </div>

      {lot.image_url ? (
        <img
          src={lot.image_url}
          alt={lot.title}
          className="mt-3 w-full rounded-lg object-contain max-h-80"
        />
      ) : null}

      {lot.description ? (
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-stone-700">
          {lot.description}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        {lot.grade ? (
          <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700">
            Grade: {lot.grade}
          </span>
        ) : null}
        {lot.cert_number ? (
          <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700">
            Cert: {lot.cert_number}
          </span>
        ) : null}
        {lot.has_signature && lot.signature_verified ? (
          <span className="rounded-full bg-purple-100 px-2.5 py-1 text-xs font-medium text-purple-900">
            Verified signature
            {lot.signature_auth_company
              ? ` · ${lot.signature_auth_company}`
              : ""}
          </span>
        ) : lot.has_signature ? (
          <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700">
            Signed (unverified)
          </span>
        ) : null}
      </div>

      {lot.condition_notes ? (
        <p className="mt-3 text-xs text-stone-500">
          <span className="font-medium text-stone-600">Condition:</span>{" "}
          {lot.condition_notes}
        </p>
      ) : null}

      <div className="mt-5 flex items-baseline gap-2 border-t border-stone-100 pt-4">
        {hasBids ? (
          <>
            <span className="text-xs uppercase tracking-wide text-stone-500">
              Current bid
            </span>
            <span className="text-xl font-bold text-stone-900">
              ${currentBid.toFixed(2)}
            </span>
          </>
        ) : (
          <>
            <span className="text-xs uppercase tracking-wide text-stone-500">
              Starting bid
            </span>
            <span className="text-xl font-bold text-stone-900">
              ${startingBid.toFixed(2)}
            </span>
            <span className="text-xs text-stone-400">no bids yet</span>
          </>
        )}
      </div>

      {lot.status === "sold" ? (
        <p className="mt-2 text-sm font-medium text-green-800">
          Won by{" "}
          {lot.winner ? `@${lot.winner.username}` : "a bidder"} for $
          {Number(lot.winning_bid ?? lot.current_bid).toFixed(2)}
        </p>
      ) : null}

      {lot.status === "reserve_not_met" && currentUserId === lot.reserve_offer_bidder_id ? (
        <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-4">
          <p className="text-sm font-semibold text-orange-900">
            Reserve not met — you have first right of refusal
          </p>
          <p className="mt-1 text-sm text-orange-800">
            The seller set a minimum price that wasn&apos;t reached. You can match
            the reserve to win this lot, or decline to pass.
          </p>
          <div className="mt-3 flex gap-2">
            <form action={matchReserve.bind(null, lot.id)}>
              <button
                type="submit"
                className="rounded-full bg-orange-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-orange-900"
              >
                Match reserve &amp; win
              </button>
            </form>
            <form action={declineReserve.bind(null, lot.id)}>
              <button
                type="submit"
                className="rounded-full border border-orange-300 px-4 py-2 text-sm font-medium text-orange-900 transition-colors hover:bg-orange-100"
              >
                Decline
              </button>
            </form>
          </div>
        </div>
      ) : lot.status === "reserve_not_met" && isHost ? (
        <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3">
          <p className="text-sm text-orange-900">
            <span className="font-semibold">Reserve not met.</span> The top
            bidder has been offered a chance to match the reserve price.
          </p>
        </div>
      ) : null}

      {bids.length > 0 ? (
        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
            Bid history
          </p>
          <ul className="mt-2 space-y-1">
            {bids.slice(0, 5).map((bid) => (
              <li
                key={bid.id}
                className="flex items-center justify-between text-sm text-stone-700"
              >
                <span>
                  @
                  {bid.bidder?.username ?? "member"}
                </span>
                <span className="flex items-center gap-3">
                  <span className="font-medium text-stone-900">
                    ${Number(bid.amount).toFixed(2)}
                  </span>
                  <span className="text-xs text-stone-400">
                    {formatTime(bid.created_at)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {canBid && auctionLive && lot.status === "live" ? (
        <BidForm lotId={lot.id} minBid={minBid} />
      ) : null}

      {isHost && auctionLive && lot.status === "live" ? (
        <form action={closeLot.bind(null, lot.id)} className="mt-4">
          <button
            type="submit"
            className="rounded-full border border-stone-300 px-4 py-2 text-xs font-medium text-stone-700 transition-colors hover:border-stone-500 hover:bg-stone-50"
          >
            Close this lot
          </button>
        </form>
      ) : null}
    </div>
  );
}
