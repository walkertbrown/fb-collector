import type { WaffleSpotWithClaimant } from "@/lib/waffles/queries";

const STATUS_STYLES: Record<WaffleSpotWithClaimant["status"], string> = {
  available: "bg-white border-stone-300 text-stone-700 hover:border-stone-400",
  claimed: "bg-yellow-50 border-yellow-300 text-yellow-900",
  pending_payment: "bg-orange-50 border-orange-300 text-orange-900",
  paid: "bg-green-50 border-green-300 text-green-900",
  amoe: "bg-blue-50 border-blue-300 text-blue-900",
};

const STATUS_LABELS: Record<WaffleSpotWithClaimant["status"], string> = {
  available: "Available",
  claimed: "Claimed",
  pending_payment: "Payment sent",
  paid: "Paid",
  amoe: "AMOE",
};

interface SpotGridProps {
  spots: WaffleSpotWithClaimant[];
  winningSpotId?: string | null;
  onClaimSpotId?: string;
}

export function SpotGrid({ spots, winningSpotId }: SpotGridProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded border border-stone-300 bg-white" />
          Available
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded border border-yellow-300 bg-yellow-50" />
          Claimed
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded border border-orange-300 bg-orange-50" />
          Payment sent
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded border border-green-300 bg-green-50" />
          Paid
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded border border-blue-300 bg-blue-50" />
          AMOE
        </span>
      </div>

      <div className="grid grid-cols-5 gap-2 sm:grid-cols-8 md:grid-cols-10">
        {spots.map((spot) => {
          const isWinner = spot.id === winningSpotId;
          return (
            <div
              key={spot.id}
              title={`Spot #${spot.spot_number} — ${STATUS_LABELS[spot.status]}${
                spot.claimant ? ` (@${spot.claimant.username})` : ""
              }`}
              className={`relative flex h-12 w-full items-center justify-center rounded-lg border text-xs font-semibold transition-colors ${
                STATUS_STYLES[spot.status]
              } ${isWinner ? "ring-2 ring-amber-400 ring-offset-1" : ""}`}
            >
              {spot.spot_number}
              {isWinner ? (
                <span className="absolute -top-1.5 -right-1.5 text-base leading-none">
                  ★
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
