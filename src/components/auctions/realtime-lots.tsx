"use client";

import { useEffect, useState } from "react";

import { LotCard } from "@/components/auctions/lot-card";
import { removeLot } from "@/app/actions/auctions";
import { createClient } from "@/lib/supabase/client";
import type {
  AuctionLotWithWinner,
  AuctionBidWithBidder,
} from "@/lib/auctions/queries";
import type { AuctionStatus } from "@/types/database";

interface RealtimeLotsProps {
  auctionId: string;
  initialLots: AuctionLotWithWinner[];
  initialBidsByLot: Record<string, AuctionBidWithBidder[]>;
  canBid: boolean;
  isHost: boolean;
  auctionLive: boolean;
  auctionStatus: AuctionStatus;
  currentUserId?: string;
}

export function RealtimeLots({
  auctionId,
  initialLots,
  initialBidsByLot,
  canBid,
  isHost,
  auctionLive,
  auctionStatus,
  currentUserId,
}: RealtimeLotsProps) {
  const [lots, setLots] = useState<AuctionLotWithWinner[]>(initialLots);

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`auction-lots-${auctionId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "auction_lots",
          filter: `auction_id=eq.${auctionId}`,
        },
        (payload) => {
          const updated = payload.new as AuctionLotWithWinner;
          setLots((prev) =>
            prev.map((lot) =>
              lot.id === updated.id ? { ...lot, ...updated } : lot,
            ),
          );
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [auctionId]);

  if (lots.length === 0) {
    return (
      <div>
        <h2 className="text-lg font-semibold text-stone-900">Lots (0)</h2>
        <div className="mt-4 rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
          <p className="text-base font-medium text-stone-900">No lots yet</p>
          <p className="mt-2 text-sm text-stone-600">
            {isHost
              ? "Add lots from the host controls above."
              : "The host has not added any lots yet."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-stone-900">
        Lots ({lots.length})
      </h2>
      {lots.map((lot) => (
        <div key={lot.id}>
          <LotCard
            lot={lot}
            bids={initialBidsByLot[lot.id] ?? []}
            canBid={canBid}
            isHost={isHost}
            auctionLive={auctionLive}
            currentUserId={currentUserId}
          />
          {isHost &&
          (auctionStatus === "draft" || auctionStatus === "scheduled") &&
          lot.status === "pending" ? (
            <form action={removeLot.bind(null, lot.id)} className="mt-2">
              <button
                type="submit"
                className="rounded-full border border-red-200 px-4 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-50"
              >
                Remove lot
              </button>
            </form>
          ) : null}
        </div>
      ))}
    </div>
  );
}
