"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  USERNAME_PATTERN,
  getVerificationRedirectPath,
  hasRequiredSocials,
  normalizeHandle,
  normalizeUsername,
} from "@/lib/auth/profile";
import { getAuthCallbackUrl, getSiteUrl } from "@/lib/auth/site-url";
import { createClient } from "@/lib/supabase/server";

export type AuthActionState = {
  error?: string;
  success?: string;
};

function getString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function signUp(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = getString(formData, "email");
  const password = getString(formData, "password");

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  const supabase = await createClient();
  const siteUrl = await getSiteUrl();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: getAuthCallbackUrl(siteUrl),
    },
  });

  if (error) {
    return { error: error.message };
  }

  if (data.session) {
    redirect("/onboarding");
  }

  return {
    success: "Check your email to confirm your account, then log in.",
  };
}

export async function signIn(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = getString(formData, "email");
  const password = getString(formData, "password");

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: error.message };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile || !hasRequiredSocials(profile)) {
    redirect("/onboarding");
  }

  redirect(getVerificationRedirectPath(profile));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function completeProfile(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "You must be signed in to complete your profile." };
  }

  const username = normalizeUsername(formData.get("username"));
  const displayName = normalizeHandle(formData.get("display_name"));
  const bio = normalizeHandle(formData.get("bio"));
  const facebookHandle = normalizeHandle(formData.get("facebook_handle"));
  const instagramHandle = normalizeHandle(formData.get("instagram_handle"));
  const venmoHandle = normalizeHandle(formData.get("venmo_handle"));
  const paypalHandle = normalizeHandle(formData.get("paypal_handle"));
  const cashappHandle = normalizeHandle(formData.get("cashapp_handle"));
  const referredBy = normalizeHandle(formData.get("referred_by"));

  if (!USERNAME_PATTERN.test(username)) {
    return {
      error:
        "Username must be 3–30 characters and use only letters, numbers, or underscores.",
    };
  }

  if (!facebookHandle && !instagramHandle) {
    return {
      error: "Add at least one social handle (Facebook or Instagram).",
    };
  }

  const { data: existingUsername } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", username)
    .neq("id", user.id)
    .maybeSingle();

  if (existingUsername) {
    return { error: "That username is already taken." };
  }

  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("verification_status, rejected_at")
    .eq("id", user.id)
    .single();

  if (
    existingProfile?.verification_status === "rejected" &&
    existingProfile?.rejected_at
  ) {
    const rejectedAt = new Date(existingProfile.rejected_at);
    const cooldownEnd = new Date(rejectedAt.getTime() + 30 * 24 * 60 * 60 * 1000);
    if (new Date() < cooldownEnd) {
      return {
        error: `You can reapply on ${cooldownEnd.toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        })}.`,
      };
    }
  }

  const updatePayload = {
    username,
    display_name: displayName,
    bio,
    facebook_handle: facebookHandle,
    instagram_handle: instagramHandle,
    venmo_handle: venmoHandle,
    paypal_handle: paypalHandle,
    cashapp_handle: cashappHandle,
    referred_by: referredBy,
    email: user.email,
    profile_complete: true,
  };

  if (existingProfile?.verification_status === "approved") {
    const { error } = await supabase
      .from("profiles")
      .update(updatePayload)
      .eq("id", user.id);

    if (error) {
      return { error: error.message };
    }

    revalidatePath("/", "layout");
    redirect(`/profile/${username}`);
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      ...updatePayload,
      verification_status: "pending",
      rejection_reason: null,
    })
    .eq("id", user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/", "layout");
  redirect("/pending");
}
