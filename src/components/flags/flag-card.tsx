import Link from "next/link";

import type { FlagWithProfiles } from "@/lib/flags/queries";
import type { FlagStatus } from "@/types/database";

const STATUS_BADGE: Record<FlagStatus, string> = {
  active: "bg-red-100 text-red-700",
  disputed: "bg-amber-100 text-amber-900",
  resolved: "bg-green-100 text-green-800",
  dismissed: "bg-stone-100 text-stone-600",
};

const STATUS_LABEL: Record<FlagStatus, string> = {
  active: "Active",
  disputed: "Disputed",
  resolved: "Resolved",
  dismissed: "Dismissed",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function FlagCard({ flag }: { flag: FlagWithProfiles }) {
  const status = flag.status as FlagStatus;
  const flaggerName =
    flag.flagger?.display_name || flag.flagger?.username || "Member";
  const truncatedReason =
    flag.reason.length > 120 ? flag.reason.slice(0, 120) + "…" : flag.reason;

  return (
    <Link
      href={`/flags/${flag.id}`}
      className="block rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="flex-1 text-sm text-stone-700">{truncatedReason}</p>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
            STATUS_BADGE[status] ?? "bg-stone-100 text-stone-600"
          }`}
        >
          {STATUS_LABEL[status] ?? status}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs text-stone-500">
        <span>Filed by {flaggerName}</span>
        <span>&middot;</span>
        <span>{formatDate(flag.created_at)}</span>
        <span>&middot;</span>
        <span className="capitalize">{flag.transaction_kind.replace("_", " ")}</span>
      </div>
    </Link>
  );
}
