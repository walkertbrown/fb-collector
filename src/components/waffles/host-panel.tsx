"use client";

import {
  cancelWaffle,
  closeWaffle,
  confirmPayment,
  publishWaffle,
  runDraw,
} from "@/app/actions/waffles";
import type { WaffleSpotWithClaimant } from "@/lib/waffles/queries";
import type { WaffleStatus } from "@/types/database";

interface HostPanelProps {
  waffleId: string;
  status: WaffleStatus;
  pendingSpots: WaffleSpotWithClaimant[];
}

export function HostPanel({ waffleId, status, pendingSpots }: HostPanelProps) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <h2 className="text-base font-semibold text-stone-900">Host controls</h2>

      <div className="mt-4 flex flex-wrap gap-3">
        {status === "draft" ? (
          <form action={publishWaffle.bind(null, waffleId)}>
            <button
              type="submit"
              className="rounded-full bg-stone-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-stone-700"
            >
              Publish waffle
            </button>
          </form>
        ) : null}

        {status === "open" ? (
          <form action={closeWaffle.bind(null, waffleId)}>
            <button
              type="submit"
              className="rounded-full bg-stone-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-stone-700"
            >
              Close entries
            </button>
          </form>
        ) : null}

        {status === "closed" ? (
          <form action={runDraw.bind(null, waffleId)}>
            <button
              type="submit"
              className="rounded-full bg-amber-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-amber-700"
            >
              Run draw
            </button>
          </form>
        ) : null}

        {["draft", "open"].includes(status) ? (
          <form action={cancelWaffle.bind(null, waffleId)}>
            <button
              type="submit"
              className="rounded-full border border-red-200 px-5 py-2.5 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
            >
              Cancel waffle
            </button>
          </form>
        ) : null}
      </div>

      {pendingSpots.length > 0 ? (
        <div className="mt-6">
          <h3 className="text-sm font-semibold text-stone-800">
            Pending payment confirmation
          </h3>
          <ul className="mt-3 space-y-2">
            {pendingSpots.map((spot) => (
              <li
                key={spot.id}
                className="flex items-center justify-between gap-4 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3"
              >
                <span className="text-sm text-stone-800">
                  Spot #{spot.spot_number}
                  {spot.claimant ? (
                    <span className="ml-2 text-stone-500">
                      @{spot.claimant.username}
                    </span>
                  ) : null}
                </span>
                <form action={confirmPayment.bind(null, spot.id)}>
                  <button
                    type="submit"
                    className="rounded-full bg-green-700 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-green-800"
                  >
                    Confirm payment
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
