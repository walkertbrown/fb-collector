import Link from "next/link";

import type { AuctionWithHost } from "@/lib/auctions/queries";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const STATUS_BADGE: Record<string, string> = {
  scheduled: "bg-blue-100 text-blue-900",
  live: "bg-amber-100 text-amber-900",
};

const STATUS_LABEL: Record<string, string> = {
  scheduled: "Scheduled",
  live: "Live",
};

export function AuctionCard({ auction }: { auction: AuctionWithHost }) {
  const hostName =
    auction.host?.display_name || auction.host?.username || "Member";

  return (
    <Link
      href={`/auctions/${auction.id}`}
      className="block rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold text-stone-900">
            {auction.title}
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Hosted by{" "}
            <span className="font-medium text-stone-800">{hostName}</span>
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
            STATUS_BADGE[auction.status] ?? "bg-stone-100 text-stone-700"
          }`}
        >
          {STATUS_LABEL[auction.status] ?? auction.status}
        </span>
      </div>

      {auction.description ? (
        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-stone-600">
          {auction.description}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-stone-500">
        <span>
          <span className="font-medium text-stone-800">
            {auction.lot_count ?? 0}
          </span>{" "}
          {auction.lot_count === 1 ? "lot" : "lots"}
        </span>
        {auction.ends_at ? (
          <span>Ends {formatDate(auction.ends_at)}</span>
        ) : (
          <span>End time TBD</span>
        )}
        {auction.close_type === "auto_extend" ? (
          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
            Auto-extend
          </span>
        ) : null}
      </div>
    </Link>
  );
}
