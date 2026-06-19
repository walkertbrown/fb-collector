"use client";

import { useActionState } from "react";

import { createFlag, type FlagActionState } from "@/app/actions/flags";
import {
  FormError,
  FormField,
  SubmitButton,
  TextAreaField,
} from "@/components/ui/form-field";

const initialState: FlagActionState = {};

interface CreateFlagFormProps {
  prefillUsername?: string;
  prefillUserId?: string;
  prefillTransactionKind?: string;
  prefillTransactionId?: string;
}

export function CreateFlagForm({
  prefillUsername,
  prefillUserId,
  prefillTransactionKind,
  prefillTransactionId,
}: CreateFlagFormProps) {
  const [state, formAction, pending] = useActionState(createFlag, initialState);

  return (
    <form action={formAction} className="space-y-5">
      {/* Flagged user — hidden id field + visible readonly display */}
      {prefillUserId ? (
        <>
          <input type="hidden" name="flagged_user_id" value={prefillUserId} />
          <div className="space-y-2">
            <label className="block text-sm font-medium text-stone-800">
              User being flagged
            </label>
            <div className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-700">
              @{prefillUsername ?? prefillUserId}
            </div>
          </div>
        </>
      ) : (
        <FormField
          id="flagged_user_id"
          name="flagged_user_id"
          label="User ID to flag"
          required
          placeholder="User ID (UUID)"
          helpText="The internal ID of the user you are flagging."
        />
      )}

      {/* Transaction kind */}
      <div className="space-y-2">
        <label
          htmlFor="transaction_kind"
          className="block text-sm font-medium text-stone-800"
        >
          Transaction type <span className="text-red-500">*</span>
        </label>
        <select
          id="transaction_kind"
          name="transaction_kind"
          required
          defaultValue={prefillTransactionKind ?? ""}
          className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm text-stone-900 outline-none transition focus:border-stone-500 focus:ring-2 focus:ring-stone-200"
        >
          <option value="" disabled>
            Select type…
          </option>
          <option value="waffle">Waffle</option>
          <option value="auction_lot">Auction lot</option>
          <option value="sale">Direct sale</option>
        </select>
      </div>

      {/* Transaction ID */}
      <FormField
        id="transaction_id"
        name="transaction_id"
        label="Transaction ID"
        required
        defaultValue={prefillTransactionId}
        placeholder="UUID of the waffle, auction lot, or sale"
        helpText="The ID of the specific transaction this flag is about."
      />

      {/* Reason */}
      <TextAreaField
        id="reason"
        name="reason"
        label="Reason"
        placeholder="Describe what happened — minimum 10 characters."
        helpText="Be specific. This will be publicly visible."
      />

      <FormError message={state.error} />
      <SubmitButton
        label="Submit flag"
        pending={pending}
        pendingLabel="Submitting…"
      />
    </form>
  );
}
