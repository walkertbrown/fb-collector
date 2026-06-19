"use client";

import { useActionState } from "react";

import { addDisputeNote, type FlagActionState } from "@/app/actions/flags";
import {
  FormError,
  FormSuccess,
  SubmitButton,
} from "@/components/ui/form-field";

const initialState: FlagActionState = {};

export function DisputeForm({ flagId }: { flagId: string }) {
  const [state, formAction, pending] = useActionState(
    addDisputeNote,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="flag_id" value={flagId} />

      <div className="space-y-2">
        <label
          htmlFor="note"
          className="block text-sm font-medium text-stone-800"
        >
          Add a note
        </label>
        <textarea
          id="note"
          name="note"
          rows={4}
          required
          placeholder="Provide context, respond to the claim, or share what happened."
          className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm text-stone-900 outline-none transition focus:border-stone-500 focus:ring-2 focus:ring-stone-200"
        />
      </div>

      <FormError message={state.error} />
      {state.success ? <FormSuccess message="Note added." /> : null}

      <SubmitButton
        label="Add note"
        pending={pending}
        pendingLabel="Adding…"
      />
    </form>
  );
}
