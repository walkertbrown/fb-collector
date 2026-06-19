"use server";

import { revalidatePath } from "next/cache";

import { isVerifiedMember } from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function sendMessage(
  recipientId: string,
  body: string,
  imageUrl?: string,
) {
  const { user, profile } = await getCurrentProfile();
  if (!user || !profile || !isVerifiedMember(profile)) {
    return { error: "You must be a verified member to send messages." };
  }
  if (recipientId === user.id) {
    return { error: "You cannot message yourself." };
  }
  if (!body.trim() && !imageUrl) {
    return { error: "Message cannot be empty." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("messages").insert({
    sender_id: user.id,
    recipient_id: recipientId,
    body: body.trim() || null,
    image_url: imageUrl || null,
  });

  if (error) return { error: error.message };

  revalidatePath(`/messages/${recipientId}`);
  return {};
}

export async function markThreadRead(senderId: string) {
  const { user } = await getCurrentProfile();
  if (!user) return;

  const supabase = await createClient();
  await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("sender_id", senderId)
    .eq("recipient_id", user.id)
    .is("read_at", null);

  revalidatePath(`/messages/${senderId}`);
  revalidatePath("/messages");
}
