import Link from "next/link";
import { notFound } from "next/navigation";

import { HostPanel } from "@/components/waffles/host-panel";
import { SpotGrid } from "@/components/waffles/spot-grid";
import { SectionHeading } from "@/components/section-heading";
import { isVerifiedMember } from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getWaffleById, getWaffleSpots } from "@/lib/waffles/queries";
import { claimSpot, markPaymentSent, reactivateWaffle } from "@/app/actions/waffles";

interface WaffleDetailPageProps {
  params: Promise<{ id: string }>;
}

const STATUS_BADGE: Record<string, string> = {
  draft: "bg-stone-100 text-stone-700",
  open: "bg-amber-100 text-amber-900",
  closed: "bg-blue-100 text-blue-900",
  drawn: "bg-green-100 text-green-900",
  cancelled: "bg-red-100 text-red-700",
};

const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  open: "Open",
  closed: "Closed — draw pending",
  drawn: "Drawn",
  cancelled: "Cancelled",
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

export default async function WaffleDetailPage({
  params,
}: WaffleDetailPageProps) {
  const { id } = await params;

  if (!isSupabaseConfigured()) {
    notFound();
  }

  const { waffle } = await getWaffleById(id);

  if (!waffle || waffle.moderation_status === "removed") {
    notFound();
  }

  const { spots } = await getWaffleSpots(id);
  const { user, profile } = await getCurrentProfile();

  const isHost = user?.id === waffle.host_id;
  const isPaused = waffle.moderation_status === "paused";

  if (isPaused && !isHost) {
    notFound();
  }
  const isVerified = Boolean(user && profile && isVerifiedMember(profile));

  const pendingSpots = spots.filter((s) => s.status === "pending_payment");
  const mySpots = spots.filter((s) => s.claimant_id === user?.id);
  const availableSpots = spots.filter((s) => s.status === "available");

  const winningSpot = waffle.winning_spot_id
    ? spots.find((s) => s.id === waffle.winning_spot_id)
    : null;

  const hostName =
    waffle.host?.display_name || waffle.host?.username || "Member";

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link
        href="/waffles"
        className="text-sm font-medium text-stone-600 transition-colors hover:text-stone-900"
      >
        ← Back to waffles
      </Link>

      {isPaused ? (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <p className="font-medium">This waffle has been paused by a moderator.</p>
          {waffle.moderation_reason ? (
            <p className="mt-1">Reason: {waffle.moderation_reason}</p>
          ) : null}
          <p className="mt-2 text-amber-800">Fix the issue above, then reactivate.</p>
          <form action={reactivateWaffle.bind(null, waffle.id)} className="mt-3">
            <button
              type="submit"
              className="rounded-full bg-amber-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-amber-900"
            >
              Reactivate waffle
            </button>
          </form>
        </div>
      ) : null}

      <div className="mt-6 space-y-6">
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm md:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                STATUS_BADGE[waffle.status] ?? "bg-stone-100 text-stone-700"
              }`}
            >
              {STATUS_LABEL[waffle.status] ?? waffle.status}
            </span>
          </div>

          <SectionHeading title={waffle.title} />

          <p className="mt-3 text-sm text-stone-600">
            Hosted by{" "}
            <Link
              href={`/profile/${waffle.host?.username ?? ""}`}
              className="font-medium text-stone-900 hover:underline"
            >
              {hostName}
            </Link>
          </p>

          {waffle.image_url ? (
            <img
              src={waffle.image_url}
              alt={waffle.title}
              className="mt-5 w-full rounded-lg object-contain max-h-80"
            />
          ) : null}

          {waffle.description ? (
            <p className="mt-5 whitespace-pre-wrap text-base leading-7 text-stone-800">
              {waffle.description}
            </p>
          ) : null}

          <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">
                Donation/spot
              </dt>
              <dd className="mt-1 text-lg font-semibold text-stone-900">
                ${Number(waffle.donation_per_spot).toFixed(2)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">
                Total spots
              </dt>
              <dd className="mt-1 text-lg font-semibold text-stone-900">
                {waffle.total_spots}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">
                Available
              </dt>
              <dd className="mt-1 text-lg font-semibold text-stone-900">
                {availableSpots.length}
              </dd>
            </div>
            {waffle.ends_at ? (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">
                  Closes
                </dt>
                <dd className="mt-1 text-sm font-medium text-stone-900">
                  {formatDate(waffle.ends_at)}
                </dd>
              </div>
            ) : null}
          </dl>

          {waffle.host && (
            <div className="mt-6 border-t border-stone-100 pt-5">
              <p className="text-sm font-medium text-stone-800">
                Pay the host off-platform after claiming your spot:
              </p>
              <div className="mt-2 flex flex-wrap gap-3">
                {waffle.host.venmo_handle ? (
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-800">
                    Venmo: @{waffle.host.venmo_handle}
                  </span>
                ) : null}
                {waffle.host.paypal_handle ? (
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-800">
                    PayPal: {waffle.host.paypal_handle}
                  </span>
                ) : null}
                {waffle.host.cashapp_handle ? (
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-800">
                    Cash App: ${waffle.host.cashapp_handle}
                  </span>
                ) : null}
              </div>
            </div>
          )}
        </div>

        {waffle.amoe_enabled ? (
          <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5">
            <p className="text-sm font-semibold text-blue-900">
              Free entry available (AMOE)
            </p>
            <p className="mt-1 text-sm text-blue-800">
              {waffle.amoe_instructions}
            </p>
          </div>
        ) : null}

        {waffle.status === "drawn" && winningSpot ? (
          <div className="rounded-2xl border border-green-300 bg-green-50 p-6">
            <p className="text-sm font-semibold uppercase tracking-wide text-green-800">
              Winner
            </p>
            <p className="mt-2 text-2xl font-bold text-green-900">
              Spot #{winningSpot.spot_number}
              {winningSpot.claimant ? (
                <span className="ml-3 text-lg font-medium text-green-700">
                  @{winningSpot.claimant.username}
                </span>
              ) : null}
            </p>
            {waffle.drawn_at ? (
              <p className="mt-1 text-sm text-green-700">
                Drawn {formatDate(waffle.drawn_at)}
              </p>
            ) : null}

            <details className="mt-5">
              <summary className="cursor-pointer text-sm font-medium text-green-800 hover:underline">
                Verify the draw
              </summary>
              <div className="mt-3 space-y-2 rounded-xl bg-white p-4 text-xs font-mono text-stone-700">
                <div>
                  <span className="font-semibold text-stone-500">Seed: </span>
                  {waffle.draw_seed}
                </div>
                <div>
                  <span className="font-semibold text-stone-500">
                    SHA-256 hash:{" "}
                  </span>
                  {waffle.draw_hash}
                </div>
                <div className="mt-2 text-stone-500 font-sans">
                  To verify: SHA-256(seed) = hash. Winning index = BigInt(hash[0..15], 16) mod{" "}
                  {
                    spots.filter(
                      (s) => s.status === "paid" || s.status === "amoe",
                    ).length
                  }{" "}
                  eligible spots sorted by spot number ascending.
                </div>
              </div>
            </details>
          </div>
        ) : null}

        {isHost ? (
          <>
            <HostPanel
              waffleId={waffle.id}
              status={waffle.status}
              pendingSpots={pendingSpots}
            />
            {waffle.status === "open" ? (
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                <p className="text-sm font-medium text-stone-800">
                  Share on the community board
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  Post it as a Waffle promo so members see it in the feed.
                </p>
                <Link
                  href={`/board/new?type=waffle&id=${waffle.id}`}
                  className="mt-3 inline-block rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-stone-500 hover:bg-stone-50"
                >
                  Post to board
                </Link>
              </div>
            ) : null}
          </>
        ) : null}

        {!isHost && isVerified && waffle.status === "open" && mySpots.length > 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-stone-900">
              Your spots
            </h2>
            <ul className="mt-3 space-y-2">
              {mySpots.map((spot) => (
                <li
                  key={spot.id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-stone-200 px-4 py-3"
                >
                  <span className="text-sm text-stone-800">
                    Spot #{spot.spot_number}
                  </span>
                  {spot.status === "claimed" ? (
                    <form action={markPaymentSent.bind(null, spot.id)}>
                      <button
                        type="submit"
                        className="rounded-full bg-stone-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-stone-700"
                      >
                        Mark payment sent
                      </button>
                    </form>
                  ) : (
                    <span className="text-xs text-stone-500 capitalize">
                      {spot.status.replace("_", " ")}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {!isHost && isVerified && waffle.status === "open" && availableSpots.length > 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-stone-900">
              Claim a spot
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Pick any available spot. Then donate ${Number(waffle.donation_per_spot).toFixed(2)}{" "}
              to the host off-platform and mark payment sent.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {availableSpots.slice(0, 20).map((spot) => (
                <form key={spot.id} action={claimSpot.bind(null, spot.id)}>
                  <button
                    type="submit"
                    className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-stone-500 hover:bg-stone-50"
                  >
                    #{spot.spot_number}
                  </button>
                </form>
              ))}
              {availableSpots.length > 20 ? (
                <span className="flex items-center px-2 text-sm text-stone-500">
                  +{availableSpots.length - 20} more
                </span>
              ) : null}
            </div>
          </div>
        ) : null}

        {!isVerified && waffle.status === "open" ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-sm">
            <p className="text-sm text-stone-600">
              <Link
                href={user ? "/onboarding" : "/signup"}
                className="font-medium text-stone-900 underline"
              >
                {user ? "Complete verification" : "Sign up"}
              </Link>{" "}
              to claim a spot.
            </p>
          </div>
        ) : null}

        {spots.length > 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-base font-semibold text-stone-900">
              Spot grid
            </h2>
            <SpotGrid
              spots={spots}
              winningSpotId={waffle.winning_spot_id}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
