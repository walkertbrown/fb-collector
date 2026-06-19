import Link from "next/link";

import type { SaleWithSeller } from "@/lib/sales/queries";

export function SaleCard({ sale }: { sale: SaleWithSeller }) {
  const sellerName =
    sale.seller?.display_name || sale.seller?.username || "Member";

  return (
    <Link
      href={`/sales/${sale.id}`}
      className="block rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold text-stone-900">
            {sale.title}
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Sold by{" "}
            <span className="font-medium text-stone-800">{sellerName}</span>
          </p>
        </div>
        <span className="shrink-0 text-lg font-bold text-stone-900">
          ${Number(sale.price).toFixed(2)}
        </span>
      </div>

      {sale.image_url ? (
        <img
          src={sale.image_url}
          alt={sale.title}
          className="mt-3 h-40 w-full rounded-xl object-cover"
        />
      ) : null}

      {sale.description ? (
        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-stone-600">
          {sale.description}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-stone-500">
        {sale.grade ? (
          <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-700">
            {sale.grade}
          </span>
        ) : null}
        {sale.condition_notes ? (
          <span className="truncate text-xs text-stone-500">
            {sale.condition_notes}
          </span>
        ) : null}
        {sale.has_signature ? (
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
              sale.signature_verified
                ? "bg-amber-100 text-amber-900"
                : "bg-stone-100 text-stone-700"
            }`}
          >
            {sale.signature_verified ? "Verified signature" : "Signed"}
          </span>
        ) : null}
      </div>
    </Link>
  );
}
