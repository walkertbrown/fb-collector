import Link from "next/link";

import type { WaffleWithHost } from "@/lib/waffles/queries";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function WaffleCard({ waffle }: { waffle: WaffleWithHost }) {
  const hostName =
    waffle.host?.display_name || waffle.host?.username || "Member";

  return (
    <Link
      href={`/waffles/${waffle.id}`}
      className="block rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold text-stone-900">
            {waffle.title}
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Hosted by{" "}
            <span className="font-medium text-stone-800">{hostName}</span>
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900">
          Open
        </span>
      </div>

      {waffle.image_url ? (
        <img
          src={waffle.image_url}
          alt={waffle.title}
          className="mt-3 h-40 w-full rounded-xl object-cover"
        />
      ) : null}

      {waffle.description ? (
        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-stone-600">
          {waffle.description}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-stone-500">
        <span>
          <span className="font-medium text-stone-800">
            ${Number(waffle.donation_per_spot).toFixed(2)}
          </span>{" "}
          donation per spot
        </span>
        <span>
          <span className="font-medium text-stone-800">{waffle.total_spots}</span>{" "}
          total spots
        </span>
        {waffle.ends_at ? (
          <span>Closes {formatDate(waffle.ends_at)}</span>
        ) : null}
        {waffle.amoe_enabled ? (
          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
            AMOE available
          </span>
        ) : null}
      </div>
    </Link>
  );
}
