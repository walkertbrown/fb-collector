"use client";

import Link from "next/link";

import { goLive, closeAuction } from "@/app/actions/auctions";
import type { AuctionStatus } from "@/types/database";

interface HostPanelProps {
  auctionId: string;
  status: AuctionStatus;
  lotCount: number;
}

export function HostPanel({ auctionId, status, lotCount }: HostPanelProps) {
  const canEditLots = status === "draft" || status === "scheduled";

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <h2 className="text-base font-semibold text-stone-900">Host controls</h2>

      <div className="mt-4 flex flex-wrap gap-3">
        {canEditLots ? (
          <Link
            href={`/auctions/${auctionId}/lots/new`}
            className="rounded-full border border-stone-300 px-5 py-2.5 text-sm font-medium text-stone-700 transition-colors hover:border-stone-500 hover:bg-stone-50"
          >
            Add a lot
          </Link>
        ) : null}

        {canEditLots ? (
          <form action={goLive.bind(null, auctionId)}>
            <button
              type="submit"
              disabled={lotCount === 0}
              className="rounded-full bg-stone-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Go live
            </button>
          </form>
        ) : null}

        {status === "live" ? (
          <form action={closeAuction.bind(null, auctionId)}>
            <button
              type="submit"
              className="rounded-full bg-amber-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-amber-700"
            >
              Close auction
            </button>
          </form>
        ) : null}
      </div>

      {canEditLots && lotCount === 0 ? (
        <p className="mt-3 text-sm text-stone-500">
          Add at least one lot before going live.
        </p>
      ) : null}

      {status === "live" ? (
        <p className="mt-3 text-sm text-stone-500">
          Close individual lots from each lot card, or close the whole auction
          to settle every remaining live lot at once.
        </p>
      ) : null}
    </div>
  );
}
