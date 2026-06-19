"use client";

import { useActionState } from "react";

import {
  createAuction,
  type AuctionActionState,
} from "@/app/actions/auctions";
import {
  FormError,
  FormField,
  SubmitButton,
  TextAreaField,
} from "@/components/ui/form-field";
import { CATEGORIES } from "@/lib/listings/categories";

const initialState: AuctionActionState = {};

export function CreateAuctionForm() {
  const [state, formAction, pending] = useActionState(
    createAuction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-5">
      <FormField
        id="title"
        name="title"
        label="Title"
        required
        placeholder="Name your auction event"
        helpText="Keep it short and descriptive. 3–120 characters."
      />

      <TextAreaField
        id="description"
        name="description"
        label="Description"
        placeholder="Describe the auction, what is on offer, and any rules participants should know."
      />

      <div className="space-y-2">
        <label htmlFor="category" className="block text-sm font-medium text-stone-800">
          Category (optional)
        </label>
        <select
          id="category"
          name="category"
          defaultValue=""
          className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm text-stone-900 outline-none transition focus:border-stone-500 focus:ring-2 focus:ring-stone-200"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="close_type"
          className="block text-sm font-medium text-stone-800"
        >
          Close type
        </label>
        <select
          id="close_type"
          name="close_type"
          defaultValue="hard"
          className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm text-stone-900 outline-none transition focus:border-stone-500 focus:ring-2 focus:ring-stone-200"
        >
          <option value="hard">Hard close — ends at the set time</option>
          <option value="auto_extend">
            Auto-extend — late bids extend the end time
          </option>
        </select>
        <p className="text-sm text-stone-500">
          Auto-extend prevents last-second sniping by extending the end time
          when bids land near the close.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <FormField
          id="extend_window_minutes"
          name="extend_window_minutes"
          label="Extend window (minutes)"
          type="number"
          defaultValue="3"
          helpText="Bids inside this window of the close trigger an extension."
        />

        <FormField
          id="extend_by_minutes"
          name="extend_by_minutes"
          label="Extend by (minutes)"
          type="number"
          defaultValue="3"
          helpText="How much each qualifying late bid extends the close."
        />
      </div>

      <FormField
        id="payment_window_hours"
        name="payment_window_hours"
        label="Payment window (hours)"
        type="number"
        defaultValue="48"
        helpText="How long winners have to pay off-platform after the auction ends."
      />

      <FormError message={state.error} />
      <SubmitButton
        label="Save draft"
        pending={pending}
        pendingLabel="Saving..."
      />
    </form>
  );
}
