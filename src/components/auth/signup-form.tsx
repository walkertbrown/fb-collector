"use client";

import { useActionState } from "react";

import { signUp, type AuthActionState } from "@/app/actions/auth";
import {
  FormError,
  FormField,
  FormSuccess,
  SubmitButton,
} from "@/components/ui/form-field";

const initialState: AuthActionState = {};

export function SignupForm() {
  const [state, formAction, pending] = useActionState(signUp, initialState);

  return (
    <form action={formAction} className="space-y-5">
      <FormField
        id="email"
        name="email"
        label="Email"
        type="email"
        required
        autoComplete="email"
        placeholder="you@example.com"
      />
      <FormField
        id="password"
        name="password"
        label="Password"
        type="password"
        required
        autoComplete="new-password"
        helpText="At least 8 characters."
      />
      <FormError message={state.error} />
      <FormSuccess message={state.success} />
      <SubmitButton
        label="Create account"
        pending={pending}
        pendingLabel="Creating account..."
      />
    </form>
  );
}
