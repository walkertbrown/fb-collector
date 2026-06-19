import Link from "next/link";
import { redirect } from "next/navigation";

import { SectionHeading } from "@/components/section-heading";
import { getCurrentProfile } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getConversationList } from "@/lib/messages/queries";

function formatTime(iso: string) {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffDays === 0) {
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  } else if (diffDays === 1) {
    return "Yesterday";
  } else {
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  }
}

export default async function MessagesPage() {
  if (!isSupabaseConfigured()) {
    redirect("/");
  }

  const { user } = await getCurrentProfile();
  if (!user) {
    redirect("/login");
  }

  const { conversations } = await getConversationList(user.id);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <SectionHeading
        eyebrow="Messages"
        title="Direct messages"
        description="Private conversations with other members."
      />

      <div className="mt-8 space-y-2">
        {conversations.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
            <p className="text-base font-medium text-stone-900">
              No messages yet
            </p>
            <p className="mt-2 text-sm text-stone-600">
              Visit a member&apos;s profile to start a conversation.
            </p>
          </div>
        ) : null}

        {conversations.map((conv) => (
          <Link
            key={conv.otherUserId}
            href={`/messages/${conv.otherUserId}`}
            className="flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition-colors hover:border-stone-300 hover:bg-stone-50"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-stone-900">
                  @{conv.otherUsername}
                </span>
                {conv.otherDisplayName ? (
                  <span className="text-sm text-stone-500">
                    {conv.otherDisplayName}
                  </span>
                ) : null}
                {conv.unreadCount > 0 ? (
                  <span className="rounded-full bg-stone-900 px-2 py-0.5 text-xs font-medium text-white">
                    {conv.unreadCount}
                  </span>
                ) : null}
              </div>
              {conv.lastMessage ? (
                <p className="mt-0.5 truncate text-sm text-stone-600">
                  {conv.lastMessage}
                </p>
              ) : null}
            </div>
            <span className="shrink-0 text-xs text-stone-400">
              {formatTime(conv.lastAt)}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
