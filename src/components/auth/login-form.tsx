"use client";

import { useActionState } from "react";

import { signIn, type AuthActionState } from "@/app/actions/auth";
import {
  FormError,
  FormField,
  SubmitButton,
} from "@/components/ui/form-field";

const initialState: AuthActionState = {};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, initialState);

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
        autoComplete="current-password"
      />
      <FormError message={state.error} />
      <SubmitButton
        label="Sign in"
        pending={pending}
        pendingLabel="Signing in..."
      />
    </form>
  );
}
