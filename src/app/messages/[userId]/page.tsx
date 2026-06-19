import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { Conversation } from "@/components/messages/conversation";
import { getCurrentProfile } from "@/lib/auth/session";
import { isVerifiedMember } from "@/lib/auth/profile";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { getThread } from "@/lib/messages/queries";

// Re-export markThreadRead as a simple async wrapper so we can call it server-side.
// The client component calls the server action version, but we also mark as read on load.
async function markReadOnLoad(senderId: string, recipientId: string) {
  const supabase = await createClient();
  await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("sender_id", senderId)
    .eq("recipient_id", recipientId)
    .is("read_at", null);
}

interface ThreadPageProps {
  params: Promise<{ userId: string }>;
}

export default async function ThreadPage({ params }: ThreadPageProps) {
  if (!isSupabaseConfigured()) {
    redirect("/");
  }

  const { userId: otherUserId } = await params;
  const { user, profile } = await getCurrentProfile();

  if (!user || !profile || !isVerifiedMember(profile)) {
    redirect("/login");
  }

  if (otherUserId === user.id) {
    redirect("/messages");
  }

  const supabase = await createClient();
  const { data: otherProfile } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .eq("id", otherUserId)
    .single();

  if (!otherProfile) {
    notFound();
  }

  const { messages } = await getThread(user.id, otherUserId);

  // Mark thread as read on page load
  await markReadOnLoad(otherUserId, user.id);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex items-center gap-4">
        <Link
          href="/messages"
          className="text-sm font-medium text-stone-600 hover:text-stone-900"
        >
          ← Messages
        </Link>
        <Link
          href={`/profile/${otherProfile.username}`}
          className="text-sm font-medium text-stone-900 hover:underline"
        >
          @{otherProfile.username}
          {otherProfile.display_name ? (
            <span className="ml-2 font-normal text-stone-500">
              {otherProfile.display_name}
            </span>
          ) : null}
        </Link>
      </div>

      <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <Conversation
          initialMessages={messages}
          currentUserId={user.id}
          otherUserId={otherUserId}
          otherUsername={otherProfile.username}
        />
      </div>
    </div>
  );
}
