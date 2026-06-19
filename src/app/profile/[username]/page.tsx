import Link from "next/link";
import { notFound } from "next/navigation";

import { FlagCard } from "@/components/flags/flag-card";
import { SectionHeading } from "@/components/section-heading";
import { getCurrentProfile } from "@/lib/auth/session";
import { getFlagsForUser } from "@/lib/flags/queries";
import { getQueuePosition } from "@/lib/tokens/queries";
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
  const isLoggedIn = Boolean(currentUser);

  const socials = [
    { label: "Facebook", value: profile.facebook_handle },
    { label: "Instagram", value: profile.instagram_handle },
  ].filter((item) => item.value);

  const paymentHandles = [
    { label: "Venmo", value: profile.venmo_handle },
    { label: "PayPal", value: profile.paypal_handle },
    { label: "Cash App", value: profile.cashapp_handle },
  ].filter((item) => item.value);

  const { flags } = await getFlagsForUser(profile.id);
  const queuePosition = await getQueuePosition(profile.id);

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

        <div className="flex flex-wrap gap-6">
          <div>
            <p className="text-sm text-stone-500">Tokens</p>
            <p className="text-2xl font-semibold text-stone-900">
              {profile.token_balance ?? 0}
            </p>
          </div>
          {queuePosition !== null ? (
            <div>
              <p className="text-sm text-stone-500">Queue position</p>
              <p className="text-2xl font-semibold text-stone-900">
                #{queuePosition}
              </p>
            </div>
          ) : null}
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

        <div className="flex flex-wrap gap-3 pt-2">
          {isOwnProfile ? (
            <Link
              href="/settings"
              className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-stone-400 hover:text-stone-900"
            >
              Edit profile
            </Link>
          ) : null}

          {isLoggedIn && !isOwnProfile ? (
            <Link
              href={`/messages/${profile.id}`}
              className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-stone-400 hover:text-stone-900"
            >
              Send message
            </Link>
          ) : null}

          {isLoggedIn && !isOwnProfile ? (
            <Link
              href={`/flags/new?user=${profile.username}`}
              className="rounded-full border border-red-200 px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:border-red-300 hover:text-red-800"
            >
              Flag this user
            </Link>
          ) : null}
        </div>
      </div>

      {flags.length > 0 ? (
        <div className="mt-8">
          <div className="mb-4 flex items-center gap-2">
            <h2 className="text-sm font-semibold text-stone-900">Flags</h2>
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
              {flags.length}
            </span>
          </div>
          <div className="space-y-3">
            {flags.map((flag) => (
              <FlagCard key={flag.id} flag={flag} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
