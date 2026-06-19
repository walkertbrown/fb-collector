import Link from "next/link";
import { redirect } from "next/navigation";

import {
  moderateListingAction,
  adminReactivateListingAction,
} from "@/app/actions/admin";
import { SectionHeading } from "@/components/section-heading";
import { createAdminClient, isAdminUser } from "@/lib/auth/admin";
import { getCurrentProfile } from "@/lib/auth/session";

interface AdminListingsPageProps {
  searchParams: Promise<{ success?: string; error?: string }>;
}

type ListingKind = "auction" | "sale" | "waffle";

type ListingRow = {
  id: string;
  kind: ListingKind;
  title: string;
  host_id: string;
  status: string;
  moderation_status: "active" | "paused" | "removed";
  moderation_reason: string | null;
  created_at: string;
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const MODERATION_BADGE: Record<string, string> = {
  active: "bg-green-100 text-green-800",
  paused: "bg-amber-100 text-amber-900",
  removed: "bg-red-100 text-red-800",
};

const KIND_LABEL: Record<ListingKind, string> = {
  auction: "Auction",
  sale: "Sale",
  waffle: "Waffle",
};

function listingHref(kind: ListingKind, id: string) {
  if (kind === "auction") return `/auctions/${id}`;
  if (kind === "sale") return `/sales/${id}`;
  return `/waffles/${id}`;
}

export default async function AdminListingsPage({
  searchParams,
}: AdminListingsPageProps) {
  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const isAdmin = await isAdminUser(user.id, user.email);
  if (!isAdmin) {
    redirect("/");
  }

  const { success, error } = await searchParams;

  const admin = createAdminClient();

  const [{ data: auctions }, { data: sales }, { data: waffles }] =
    await Promise.all([
      admin
        .from("auctions")
        .select("id, title, host_id, status, moderation_status, moderation_reason, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
      admin
        .from("sales")
        .select("id, title, seller_id, status, moderation_status, moderation_reason, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
      admin
        .from("waffles")
        .select("id, title, host_id, status, moderation_status, moderation_reason, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

  const listings: ListingRow[] = [
    ...(auctions ?? []).map((a) => ({
      id: a.id,
      kind: "auction" as const,
      title: a.title,
      host_id: a.host_id,
      status: a.status,
      moderation_status: a.moderation_status as "active" | "paused" | "removed",
      moderation_reason: a.moderation_reason,
      created_at: a.created_at,
    })),
    ...(sales ?? []).map((s) => ({
      id: s.id,
      kind: "sale" as const,
      title: s.title,
      host_id: s.seller_id,
      status: s.status,
      moderation_status: s.moderation_status as "active" | "paused" | "removed",
      moderation_reason: s.moderation_reason,
      created_at: s.created_at,
    })),
    ...(waffles ?? []).map((w) => ({
      id: w.id,
      kind: "waffle" as const,
      title: w.title,
      host_id: w.host_id,
      status: w.status,
      moderation_status: w.moderation_status as "active" | "paused" | "removed",
      moderation_reason: w.moderation_reason,
      created_at: w.created_at,
    })),
  ].sort((a, b) => b.created_at.localeCompare(a.created_at));

  const hostIds = [...new Set(listings.map((l) => l.host_id))];
  const { data: profiles } = await admin
    .from("profiles")
    .select("id, username")
    .in("id", hostIds);
  const profileById = new Map(profiles?.map((p) => [p.id, p]) ?? []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex items-center gap-4">
        <Link
          href="/admin/verifications"
          className="text-sm font-medium text-stone-600 hover:text-stone-900"
        >
          ← Members
        </Link>
        <Link
          href="/admin/posts"
          className="text-sm font-medium text-stone-600 hover:text-stone-900"
        >
          Posts →
        </Link>
      </div>

      <div className="mt-6">
        <SectionHeading
          eyebrow="Admin"
          title="Listing moderation"
          description="Pause listings so the host can fix an issue. Remove listings that violate community rules."
        />
      </div>

      {success ? (
        <div className="mt-6 rounded-xl border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-800">
          {success}
        </div>
      ) : null}

      {error ? (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <div className="mt-8 space-y-3">
        {listings.length === 0 ? (
          <p className="text-sm text-stone-500">No listings yet.</p>
        ) : null}

        {listings.map((listing) => {
          const host = profileById.get(listing.host_id);
          const isPaused = listing.moderation_status === "paused";
          const isRemoved = listing.moderation_status === "removed";
          const isActive = listing.moderation_status === "active";

          return (
            <div
              key={`${listing.kind}-${listing.id}`}
              className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-700">
                      {KIND_LABEL[listing.kind]}
                    </span>
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-600">
                      {listing.status}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        MODERATION_BADGE[listing.moderation_status] ??
                        "bg-stone-100 text-stone-700"
                      }`}
                    >
                      {listing.moderation_status}
                    </span>
                  </div>
                  <Link
                    href={listingHref(listing.kind, listing.id)}
                    className="mt-1.5 block text-sm font-semibold text-stone-900 hover:underline"
                  >
                    {listing.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-stone-500">
                    by @{host?.username ?? "unknown"} · {formatDate(listing.created_at)}
                  </p>
                  {(isPaused || isRemoved) && listing.moderation_reason ? (
                    <p className="mt-1 text-xs text-stone-500">
                      Reason: {listing.moderation_reason}
                    </p>
                  ) : null}
                </div>

                {(isPaused || isRemoved) ? (
                  <form
                    action={adminReactivateListingAction.bind(
                      null,
                      listing.id,
                      listing.kind,
                    )}
                  >
                    <button
                      type="submit"
                      className="shrink-0 rounded-full border border-green-300 px-3 py-1.5 text-xs font-medium text-green-800 transition-colors hover:bg-green-50"
                    >
                      Reactivate
                    </button>
                  </form>
                ) : null}
              </div>

              {(isActive || isPaused) ? (
                <details className="mt-4">
                  <summary className="cursor-pointer text-xs font-medium text-stone-500 hover:text-stone-800">
                    {isActive ? "Moderate this listing ▸" : "Change moderation ▸"}
                  </summary>
                  <form action={moderateListingAction} className="mt-3 space-y-3">
                    <input type="hidden" name="listingId" value={listing.id} />
                    <input type="hidden" name="kind" value={listing.kind} />
                    <div>
                      <label className="block text-xs font-medium text-stone-700">
                        Reason (shown to host)
                      </label>
                      <textarea
                        name="reason"
                        rows={2}
                        required
                        placeholder="Describe what needs to be fixed or why the listing was removed."
                        className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-stone-500 focus:ring-2 focus:ring-stone-200"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        name="action"
                        value="pause"
                        className="rounded-full border border-amber-300 bg-amber-50 px-4 py-1.5 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100"
                      >
                        Pause
                      </button>
                      <button
                        type="submit"
                        name="action"
                        value="remove"
                        className="rounded-full border border-red-200 bg-red-50 px-4 py-1.5 text-xs font-medium text-red-800 transition-colors hover:bg-red-100"
                      >
                        Remove
                      </button>
                    </div>
                  </form>
                </details>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
