import Link from "next/link";
import { notFound } from "next/navigation";

import { SectionHeading } from "@/components/section-heading";
import { getCurrentProfile } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

interface ProfilePageProps {
  params: Promise<{ username: string }>;
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const { username } = await params;

  if (!isSupabaseConfigured()) {
    notFound();
  }

  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", username)
    .single();

  if (!profile) {
    notFound();
  }

  const { user: currentUser } = await getCurrentProfile();
  const isOwnProfile = currentUser?.id === profile.id;

  const socials = [
    { label: "Facebook", value: profile.facebook_handle },
    { label: "Instagram", value: profile.instagram_handle },
  ].filter((item) => item.value);

  const paymentHandles = [
    { label: "Venmo", value: profile.venmo_handle },
    { label: "PayPal", value: profile.paypal_handle },
    { label: "Cash App", value: profile.cashapp_handle },
  ].filter((item) => item.value);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <SectionHeading
        eyebrow="Profile"
        title={profile.display_name || profile.username}
        description={profile.bio || "Collector on FB Collector."}
      />

      <div className="mt-8 space-y-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div>
          <p className="text-sm text-stone-500">Username</p>
          <p className="text-lg font-medium text-stone-900">@{profile.username}</p>
        </div>

        {socials.length > 0 ? (
          <div>
            <h2 className="text-sm font-medium uppercase tracking-[0.15em] text-stone-500">
              Social
            </h2>
            <ul className="mt-3 space-y-2">
              {socials.map((social) => (
                <li key={social.label} className="text-sm text-stone-800">
                  <span className="font-medium">{social.label}:</span> {social.value}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {paymentHandles.length > 0 ? (
          <div>
            <h2 className="text-sm font-medium uppercase tracking-[0.15em] text-stone-500">
              Payment handles
            </h2>
            <ul className="mt-3 space-y-2">
              {paymentHandles.map((handle) => (
                <li key={handle.label} className="text-sm text-stone-800">
                  <span className="font-medium">{handle.label}:</span> {handle.value}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {isOwnProfile ? (
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/settings"
              className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-stone-400 hover:text-stone-900"
            >
              Edit profile
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}
