import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export type ThreadMessage = {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string | null;
  image_url: string | null;
  read_at: string | null;
  created_at: string;
};

export type ConversationSummary = {
  otherUserId: string;
  otherUsername: string;
  otherDisplayName: string | null;
  lastMessage: string | null;
  lastAt: string;
  unreadCount: number;
};

export async function getThread(userId: string, otherUserId: string) {
  const supabase = await createClient();

  const { data: messages, error } = await supabase
    .from("messages")
    .select("id, sender_id, recipient_id, body, image_url, read_at, created_at")
    .or(
      `and(sender_id.eq.${userId},recipient_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},recipient_id.eq.${userId})`,
    )
    .order("created_at", { ascending: true });

  return { messages: (messages ?? []) as ThreadMessage[], error };
}

export async function getConversationList(userId: string) {
  const supabase = await createClient();

  const { data: messages, error } = await supabase
    .from("messages")
    .select("sender_id, recipient_id, body, image_url, created_at, read_at")
    .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
    .order("created_at", { ascending: false });

  if (error || !messages?.length) {
    return { conversations: [] as ConversationSummary[], error };
  }

  const convMap = new Map<
    string,
    { lastMessage: string | null; lastAt: string; unreadCount: number }
  >();

  for (const msg of messages) {
    const otherId =
      msg.sender_id === userId ? msg.recipient_id : msg.sender_id;
    if (!convMap.has(otherId)) {
      convMap.set(otherId, {
        lastMessage: msg.body ?? (msg.image_url ? "[image]" : null),
        lastAt: msg.created_at,
        unreadCount: 0,
      });
    }
    if (msg.recipient_id === userId && !msg.read_at) {
      convMap.get(otherId)!.unreadCount += 1;
    }
  }

  const otherIds = [...convMap.keys()];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .in("id", otherIds);

  const profileById = new Map(
    (profiles ?? []).map((p) => [p.id, p as Pick<Profile, "id" | "username" | "display_name">]),
  );

  const conversations: ConversationSummary[] = otherIds
    .map((otherId) => {
      const conv = convMap.get(otherId)!;
      const profile = profileById.get(otherId);
      return {
        otherUserId: otherId,
        otherUsername: profile?.username ?? "member",
        otherDisplayName: profile?.display_name ?? null,
        lastMessage: conv.lastMessage,
        lastAt: conv.lastAt,
        unreadCount: conv.unreadCount,
      };
    })
    .sort((a, b) => b.lastAt.localeCompare(a.lastAt));

  return { conversations, error: null };
}

export async function getUnreadCount(userId: string): Promise<number> {
  const supabase = await createClient();

  const { count } = await supabase
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", userId)
    .is("read_at", null);

  return count ?? 0;
}
