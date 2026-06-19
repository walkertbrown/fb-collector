"use client";

import { useActionState, useState } from "react";

import { createWaffle, type WaffleActionState } from "@/app/actions/waffles";
import {
  FormError,
  FormField,
  SubmitButton,
  TextAreaField,
} from "@/components/ui/form-field";
import { ImageUpload } from "@/components/ui/image-upload";
import { CATEGORIES } from "@/lib/listings/categories";

const initialState: WaffleActionState = {};

export function CreateWaffleForm({ userId }: { userId: string }) {
  const [state, formAction, pending] = useActionState(
    createWaffle,
    initialState,
  );
  const [uploading, setUploading] = useState(false);

  return (
    <form action={formAction} className="space-y-5">
      <FormField
        id="title"
        name="title"
        label="Title"
        required
        placeholder="What are you giving away?"
        helpText="Keep it short and descriptive. 3–120 characters."
      />

      <TextAreaField
        id="description"
        name="description"
        label="Description"
        placeholder="Describe the prize, condition, and anything else participants should know."
      />

      <ImageUpload
        name="image_url"
        userId={userId}
        label="Item photo (optional)"
        onUploadingChange={setUploading}
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <FormField
          id="donation_per_spot"
          name="donation_per_spot"
          label="Donation per spot ($)"
          type="number"
          required
          placeholder="5.00"
          helpText="Suggested donation amount per spot."
        />

        <FormField
          id="total_spots"
          name="total_spots"
          label="Total spots"
          type="number"
          required
          placeholder="20"
          helpText="Number of spots available."
        />
      </div>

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

      <FormField
        id="ends_at"
        name="ends_at"
        label="Close date (optional)"
        type="datetime-local"
        helpText="Leave blank to close manually."
      />

      <div className="space-y-2">
        <label className="block text-sm font-medium text-stone-800">
          AMOE (free entry)
        </label>
        <div className="flex items-center gap-3">
          <input
            type="hidden"
            name="amoe_enabled"
            value="false"
          />
          <input
            id="amoe_enabled"
            name="amoe_enabled"
            type="checkbox"
            defaultChecked
            value="true"
            className="h-4 w-4 rounded border-stone-300 text-stone-900"
          />
          <label htmlFor="amoe_enabled" className="text-sm text-stone-700">
            Enable AMOE (alternate method of entry — required for legal compliance)
          </label>
        </div>
        <p className="text-sm text-stone-500">
          Participants can request a free thank-you entry by emailing you directly.
          AMOE spots are included in the draw pool.
        </p>
      </div>

      <FormError message={state.error} />
      <SubmitButton
        label="Save draft"
        pending={pending || uploading}
        pendingLabel={uploading ? "Uploading image..." : "Saving..."}
      />
    </form>
  );
}
