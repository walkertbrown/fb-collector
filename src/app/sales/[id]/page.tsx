import Link from "next/link";
import { notFound } from "next/navigation";

import { SellerPanel } from "@/components/sales/seller-panel";
import { SectionHeading } from "@/components/section-heading";
import { claimSale, reactivateSale } from "@/app/actions/sales";
import { isVerifiedMember } from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getSaleById } from "@/lib/sales/queries";

interface SaleDetailPageProps {
  params: Promise<{ id: string }>;
}

const STATUS_BADGE: Record<string, string> = {
  active: "bg-amber-100 text-amber-900",
  pending_payment: "bg-blue-100 text-blue-900",
  sold: "bg-green-100 text-green-900",
  cancelled: "bg-red-100 text-red-700",
};

const STATUS_LABEL: Record<string, string> = {
  active: "Active",
  pending_payment: "Pending payment",
  sold: "Sold",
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

export default async function SaleDetailPage({
  params,
}: SaleDetailPageProps) {
  const { id } = await params;

  if (!isSupabaseConfigured()) {
    notFound();
  }

  const { sale } = await getSaleById(id);

  if (!sale || sale.moderation_status === "removed") {
    notFound();
  }

  const { user, profile } = await getCurrentProfile();

  const isSeller = user?.id === sale.seller_id;
  const isPaused = sale.moderation_status === "paused";

  if (isPaused && !isSeller) {
    notFound();
  }

  const isVerified = Boolean(user && profile && isVerifiedMember(profile));
  const canClaim =
    isVerified && !isSeller && sale.status === "active" && !isPaused;

  const sellerName =
    sale.seller?.display_name || sale.seller?.username || "Member";

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link
        href="/sales"
        className="text-sm font-medium text-stone-600 transition-colors hover:text-stone-900"
      >
        ← Back to listings
      </Link>

      {isPaused ? (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <p className="font-medium">This listing has been paused by a moderator.</p>
          {sale.moderation_reason ? (
            <p className="mt-1">Reason: {sale.moderation_reason}</p>
          ) : null}
          <p className="mt-2 text-amber-800">Fix the issue above, then reactivate.</p>
          <form action={reactivateSale.bind(null, sale.id)} className="mt-3">
            <button
              type="submit"
              className="rounded-full bg-amber-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-amber-900"
            >
              Reactivate listing
            </button>
          </form>
        </div>
      ) : null}

      <div className="mt-6 space-y-6">
        {/* Main item card */}
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm md:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                STATUS_BADGE[sale.status] ?? "bg-stone-100 text-stone-700"
              }`}
            >
              {STATUS_LABEL[sale.status] ?? sale.status}
            </span>
            {sale.has_signature && sale.signature_verified ? (
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900">
                Verified signature
              </span>
            ) : sale.has_signature ? (
              <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700">
                Signed
              </span>
            ) : null}
          </div>

          <SectionHeading title={sale.title} />

          {/* Price — prominently displayed */}
          <div className="mt-3">
            <span className="text-3xl font-bold text-stone-900">
              ${Number(sale.price).toFixed(2)}
            </span>
          </div>

          <p className="mt-3 text-sm text-stone-600">
            Listed by{" "}
            <Link
              href={`/profile/${sale.seller?.username ?? ""}`}
              className="font-medium text-stone-900 hover:underline"
            >
              {sellerName}
            </Link>
          </p>

          {sale.image_url ? (
            <img
              src={sale.image_url}
              alt={sale.title}
              className="mt-5 w-full rounded-lg object-contain max-h-80"
            />
          ) : null}

          {sale.description ? (
            <p className="mt-5 whitespace-pre-wrap text-base leading-7 text-stone-800">
              {sale.description}
            </p>
          ) : null}

          {/* Collectible metadata */}
          {(sale.grade || sale.cert_number || sale.condition_notes) ? (
            <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {sale.grade ? (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">
                    Grade
                  </dt>
                  <dd className="mt-1 text-base font-semibold text-stone-900">
                    {sale.grade}
                  </dd>
                </div>
              ) : null}
              {sale.cert_number ? (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">
                    Cert number
                  </dt>
                  <dd className="mt-1 text-base font-semibold text-stone-900">
                    {sale.cert_number}
                  </dd>
                </div>
              ) : null}
              {sale.condition_notes ? (
                <div className="sm:col-span-3">
                  <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">
                    Condition notes
                  </dt>
                  <dd className="mt-1 text-sm text-stone-700">
                    {sale.condition_notes}
                  </dd>
                </div>
              ) : null}
            </dl>
          ) : null}

          {/* Signature auth details */}
          {sale.has_signature && sale.signature_verified && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
              <p className="text-sm font-medium text-amber-900">
                Authenticated signature
              </p>
              {sale.signature_auth_company ? (
                <p className="mt-1 text-sm text-amber-800">
                  Authenticated by: {sale.signature_auth_company}
                  {sale.signature_cert_number
                    ? ` — cert #${sale.signature_cert_number}`
                    : null}
                </p>
              ) : null}
            </div>
          )}

          {/* Seller payment handles */}
          {sale.seller && (
            <div className="mt-6 border-t border-stone-100 pt-5">
              <p className="text-sm font-medium text-stone-800">
                Pay the seller off-platform after claiming:
              </p>
              <div className="mt-2 flex flex-wrap gap-3">
                {sale.seller.venmo_handle ? (
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-800">
                    Venmo: @{sale.seller.venmo_handle}
                  </span>
                ) : null}
                {sale.seller.paypal_handle ? (
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-800">
                    PayPal: {sale.seller.paypal_handle}
                  </span>
                ) : null}
                {sale.seller.cashapp_handle ? (
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-800">
                    Cash App: ${sale.seller.cashapp_handle}
                  </span>
                ) : null}
                {!sale.seller.venmo_handle &&
                !sale.seller.paypal_handle &&
                !sale.seller.cashapp_handle ? (
                  <span className="text-sm text-stone-500">
                    No payment handles listed — contact seller via profile.
                  </span>
                ) : null}
              </div>
            </div>
          )}
        </div>

        {/* Active — claim button for verified non-sellers */}
        {canClaim ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-stone-900">
              Claim this item
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              First click wins. After claiming, pay the seller ${Number(sale.price).toFixed(2)}{" "}
              off-platform within {sale.payment_window_hours} hours using one of
              their payment handles above.
            </p>
            <form action={claimSale.bind(null, sale.id)} className="mt-4">
              <button
                type="submit"
                className="rounded-full bg-stone-900 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-stone-700"
              >
                Claim for ${Number(sale.price).toFixed(2)}
              </button>
            </form>
          </div>
        ) : null}

        {/* Not verified — prompt to sign up */}
        {!isSeller && !isVerified && sale.status === "active" ? (
          <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-sm">
            <p className="text-sm text-stone-600">
              <Link
                href={user ? "/onboarding" : "/signup"}
                className="font-medium text-stone-900 underline"
              >
                {user ? "Complete verification" : "Sign up"}
              </Link>{" "}
              to claim this item.
            </p>
          </div>
        ) : null}

        {/* Pending payment — show buyer info and deadline */}
        {sale.status === "pending_payment" ? (
          <div className="rounded-2xl border border-blue-200 bg-blue-50 p-6">
            <p className="text-sm font-semibold text-blue-900">
              Awaiting payment
            </p>
            {sale.buyer?.username ? (
              <p className="mt-1 text-sm text-blue-800">
                Claimed by{" "}
                <Link
                  href={`/profile/${sale.buyer.username}`}
                  className="font-medium underline"
                >
                  @{sale.buyer.username}
                </Link>
                . Payment due within {sale.payment_window_hours} hours.
              </p>
            ) : (
              <p className="mt-1 text-sm text-blue-800">
                Payment due within {sale.payment_window_hours} hours.
              </p>
            )}
            {sale.seller && (
              <div className="mt-3">
                <p className="text-sm font-medium text-blue-900">
                  Send ${Number(sale.price).toFixed(2)} to the seller:
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {sale.seller.venmo_handle ? (
                    <span className="rounded-full bg-white px-3 py-1 text-sm text-blue-800 ring-1 ring-blue-200">
                      Venmo: @{sale.seller.venmo_handle}
                    </span>
                  ) : null}
                  {sale.seller.paypal_handle ? (
                    <span className="rounded-full bg-white px-3 py-1 text-sm text-blue-800 ring-1 ring-blue-200">
                      PayPal: {sale.seller.paypal_handle}
                    </span>
                  ) : null}
                  {sale.seller.cashapp_handle ? (
                    <span className="rounded-full bg-white px-3 py-1 text-sm text-blue-800 ring-1 ring-blue-200">
                      Cash App: ${sale.seller.cashapp_handle}
                    </span>
                  ) : null}
                </div>
              </div>
            )}
          </div>
        ) : null}

        {/* Sold confirmation */}
        {sale.status === "sold" ? (
          <div className="rounded-2xl border border-green-300 bg-green-50 p-6">
            <p className="text-sm font-semibold text-green-800">
              This item has been sold
            </p>
            {sale.sold_at ? (
              <p className="mt-1 text-sm text-green-700">
                Sale completed {formatDate(sale.sold_at)}.
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Cancelled */}
        {sale.status === "cancelled" ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
            <p className="text-sm font-medium text-red-700">
              This listing has been cancelled.
            </p>
          </div>
        ) : null}

        {/* Seller management panel + Share to Board */}
        {isSeller ? (
          <>
            <SellerPanel saleId={sale.id} status={sale.status} />
            {sale.status === "active" ? (
              <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                <p className="text-sm font-medium text-stone-800">
                  Share on the community board
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  Post it as a For Sale promo so members see it in the feed.
                </p>
                <Link
                  href={`/board/new?type=for_sale&id=${sale.id}`}
                  className="mt-3 inline-block rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-stone-500 hover:bg-stone-50"
                >
                  Post to board
                </Link>
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}
