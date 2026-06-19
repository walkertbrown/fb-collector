"use client";

import { cancelSale, confirmSalePayment } from "@/app/actions/sales";
import type { SaleStatus } from "@/types/database";

interface SellerPanelProps {
  saleId: string;
  status: SaleStatus;
}

export function SellerPanel({ saleId, status }: SellerPanelProps) {
  const canCancel = status === "active" || status === "pending_payment";
  const canConfirm = status === "pending_payment";

  if (!canCancel && !canConfirm) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <h2 className="text-base font-semibold text-stone-900">
        Seller controls
      </h2>

      <div className="mt-4 flex flex-wrap gap-3">
        {canConfirm ? (
          <form action={confirmSalePayment.bind(null, saleId)}>
            <button
              type="submit"
              className="rounded-full bg-green-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-green-800"
            >
              Confirm payment received
            </button>
          </form>
        ) : null}

        {canCancel ? (
          <form action={cancelSale.bind(null, saleId)}>
            <button
              type="submit"
              className="rounded-full border border-red-200 px-5 py-2.5 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
            >
              Cancel listing
            </button>
          </form>
        ) : null}
      </div>

      {canConfirm ? (
        <p className="mt-3 text-xs text-stone-500">
          Only mark payment received after you have confirmed the funds
          off-platform.
        </p>
      ) : null}
    </div>
  );
}
