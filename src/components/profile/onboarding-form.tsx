"use client";

import { useActionState } from "react";

import { completeProfile, type AuthActionState } from "@/app/actions/auth";
import {
  FormError,
  FormField,
  SubmitButton,
  TextAreaField,
} from "@/components/ui/form-field";
import type { Profile } from "@/types/database";

const initialState: AuthActionState = {};

interface OnboardingFormProps {
  profile: Profile;
  submitLabel?: string;
}

export function OnboardingForm({
  profile,
  submitLabel = "Submit for review",
}: OnboardingFormProps) {
  const [state, formAction, pending] = useActionState(
    completeProfile,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-8">
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">Your profile</h2>
          <p className="mt-1 text-sm text-stone-600">
            Choose a public username and add the social links other members use
            to recognize you.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            id="username"
            name="username"
            label="Username"
            required
            defaultValue={profile.username.startsWith("user_") ? "" : profile.username}
            placeholder="comic_hunter"
            helpText="3–30 characters. Letters, numbers, underscores."
          />
          <FormField
            id="display_name"
            name="display_name"
            label="Display name"
            defaultValue={profile.display_name ?? ""}
            placeholder="Nathan"
          />
        </div>
        <TextAreaField
          id="bio"
          name="bio"
          label="Bio"
          defaultValue={profile.bio ?? ""}
          placeholder="What you collect, what you sell, what groups you know."
        />
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">Social links</h2>
          <p className="mt-1 text-sm text-stone-600">
            At least one is required. We manually verify these before you get
            access — make sure they are accurate and reachable.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            id="facebook_handle"
            name="facebook_handle"
            label="Facebook"
            defaultValue={profile.facebook_handle ?? ""}
            placeholder="facebook.com/your.profile"
          />
          <FormField
            id="instagram_handle"
            name="instagram_handle"
            label="Instagram"
            defaultValue={profile.instagram_handle ?? ""}
            placeholder="@yourhandle"
          />
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">Referral</h2>
          <p className="mt-1 text-sm text-stone-600">
            Optional. If someone in the community vouched for you, add their
            name or handle — it helps us verify you faster.
          </p>
        </div>
        <FormField
          id="referred_by"
          name="referred_by"
          label="Referred by"
          defaultValue={profile.referred_by ?? ""}
          placeholder="Group admin, host name, or @handle"
        />
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">
            Payment handles
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Optional for now, but you will need at least one before hosting
            waffles, auctions, or sales.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <FormField
            id="venmo_handle"
            name="venmo_handle"
            label="Venmo"
            defaultValue={profile.venmo_handle ?? ""}
            placeholder="@username"
          />
          <FormField
            id="paypal_handle"
            name="paypal_handle"
            label="PayPal"
            defaultValue={profile.paypal_handle ?? ""}
            placeholder="paypal.me/username"
          />
          <FormField
            id="cashapp_handle"
            name="cashapp_handle"
            label="Cash App"
            defaultValue={profile.cashapp_handle ?? ""}
            placeholder="$cashtag"
          />
        </div>
      </section>

      <FormError message={state.error} />
      <SubmitButton
        label={submitLabel}
        pending={pending}
        pendingLabel="Saving profile..."
      />
    </form>
  );
}
