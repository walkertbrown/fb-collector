import Link from "next/link";
import { notFound } from "next/navigation";

import { DisputeForm } from "@/components/flags/dispute-form";
import { SectionHeading } from "@/components/section-heading";
import { dismissFlag, resolveFlag } from "@/app/actions/flags";
import { getCurrentProfile } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getFlagById } from "@/lib/flags/queries";
import type { FlagStatus, TransactionKind } from "@/types/database";

interface FlagDetailPageProps {
  params: Promise<{ id: string }>;
}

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

const TRANSACTION_PATH: Record<TransactionKind, string> = {
  waffle: "/waffles",
  auction_lot: "/auctions",
  sale: "/sales",
};

const TRANSACTION_LABEL: Record<TransactionKind, string> = {
  waffle: "Waffle",
  auction_lot: "Auction lot",
  sale: "Direct sale",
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

export default async function FlagDetailPage({ params }: FlagDetailPageProps) {
  const { id } = await params;

  if (!isSupabaseConfigured()) {
    notFound();
  }

  const { flag } = await getFlagById(id);

  if (!flag) {
    notFound();
  }

  const { user } = await getCurrentProfile();

  const status = flag.status as FlagStatus;
  const transactionKind = flag.transaction_kind as TransactionKind;

  const isFlagger = user?.id === flag.flagger_id;
  const isFlaggedUser = user?.id === flag.flagged_user_id;
  const isInvolved = isFlagger || isFlaggedUser;
  const isOpenStatus = status === "active" || status === "disputed";

  const flaggerName =
    flag.flagger?.display_name || flag.flagger?.username || "Member";
  const flaggedUserName =
    flag.flagged_user?.display_name || flag.flagged_user?.username || "Member";

  const transactionHref = `${TRANSACTION_PATH[transactionKind]}/${flag.transaction_id}`;

  // Parse dispute notes into separate entries
  const noteEntries: Array<{ timestamp: string; text: string }> = [];
  if (flag.dispute_notes) {
    // Notes are joined with \n\n[ISO]\n format; first entry may or may not have leading newlines
    const raw = flag.dispute_notes.trim();
    const parts = raw.split(/\n\n(?=\[[\d\-T:.Z]+\])/);
    for (const part of parts) {
      const match = part.match(/^\[([\d\-T:.Z]+)\]\n([\s\S]*)$/);
      if (match) {
        noteEntries.push({ timestamp: match[1], text: match[2].trim() });
      } else if (part.trim()) {
        noteEntries.push({ timestamp: "", text: part.trim() });
      }
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link
        href="/"
        className="text-sm font-medium text-stone-600 transition-colors hover:text-stone-900"
      >
        ← Home
      </Link>

      <div className="mt-6 space-y-6">
        {/* Flag summary card */}
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm md:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                STATUS_BADGE[status] ?? "bg-stone-100 text-stone-700"
              }`}
            >
              {STATUS_LABEL[status] ?? status}
            </span>
            <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700">
              {TRANSACTION_LABEL[transactionKind]}
            </span>
          </div>

          <SectionHeading eyebrow="Flag" title="Transaction dispute" />

          <dl className="mt-4 space-y-4">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">
                Flagged user
              </dt>
              <dd className="mt-1 text-sm text-stone-900">
                {flag.flagged_user?.username ? (
                  <Link
                    href={`/profile/${flag.flagged_user.username}`}
                    className="font-medium hover:underline"
                  >
                    @{flag.flagged_user.username}
                  </Link>
                ) : (
                  <span>{flaggedUserName}</span>
                )}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">
                Filed by
              </dt>
              <dd className="mt-1 text-sm text-stone-900">
                {flag.flagger?.username ? (
                  <Link
                    href={`/profile/${flag.flagger.username}`}
                    className="font-medium hover:underline"
                  >
                    @{flag.flagger.username}
                  </Link>
                ) : (
                  <span>{flaggerName}</span>
                )}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">
                Transaction
              </dt>
              <dd className="mt-1 text-sm text-stone-900">
                <Link
                  href={transactionHref}
                  className="font-medium text-stone-700 hover:underline"
                >
                  {TRANSACTION_LABEL[transactionKind]} — {flag.transaction_id}
                </Link>
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">
                Filed on
              </dt>
              <dd className="mt-1 text-sm text-stone-700">
                {formatDate(flag.created_at)}
              </dd>
            </div>

            {flag.resolved_at ? (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">
                  Resolved on
                </dt>
                <dd className="mt-1 text-sm text-stone-700">
                  {formatDate(flag.resolved_at)}
                </dd>
              </div>
            ) : null}
          </dl>

          <div className="mt-6 border-t border-stone-100 pt-5">
            <h2 className="text-xs font-medium uppercase tracking-wide text-stone-500">
              Reason
            </h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-stone-800">
              {flag.reason}
            </p>
          </div>
        </div>

        {/* Dispute notes */}
        {noteEntries.length > 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-stone-900">
              Dispute notes
            </h2>
            <div className="mt-4 space-y-4">
              {noteEntries.map((entry, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-stone-100 bg-stone-50 p-4"
                >
                  {entry.timestamp ? (
                    <p className="mb-2 text-xs text-stone-400">
                      {formatDate(entry.timestamp)}
                    </p>
                  ) : null}
                  <p className="whitespace-pre-wrap text-sm leading-6 text-stone-800">
                    {entry.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Add note form — only for involved parties on active/disputed flags */}
        {isInvolved && isOpenStatus ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-stone-900">
              Add a note
            </h2>
            <DisputeForm flagId={flag.id} />
          </div>
        ) : null}

        {/* Action buttons */}
        {isOpenStatus ? (
          <div className="flex flex-wrap gap-3">
            {isFlagger ? (
              <form action={resolveFlag.bind(null, flag.id)}>
                <button
                  type="submit"
                  className="rounded-full bg-green-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-green-800"
                >
                  Mark resolved
                </button>
              </form>
            ) : null}
            {isFlaggedUser ? (
              <form action={dismissFlag.bind(null, flag.id)}>
                <button
                  type="submit"
                  className="rounded-full border border-stone-300 px-5 py-2.5 text-sm font-medium text-stone-700 transition-colors hover:border-stone-400 hover:text-stone-900"
                >
                  Dismiss
                </button>
              </form>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
