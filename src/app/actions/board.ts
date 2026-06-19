"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createAdminClient } from "@/lib/auth/admin";
import { isProfileComplete } from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { ListingKind, PostType } from "@/types/database";

export type BoardActionState = {
  error?: string;
};

const validPostTypes: PostType[] = [
  "discussion",
  "wants",
  "showcase",
  "for_sale",
  "auction",
  "waffle",
];

const listingPostTypeToKind: Partial<Record<PostType, ListingKind>> = {
  for_sale: "sale",
  auction: "auction",
  waffle: "waffle",
};

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export async function createBoardPost(
  _prevState: BoardActionState,
  formData: FormData,
): Promise<BoardActionState> {
  const { user, profile } = await getCurrentProfile();

  if (!user || !profile || !isProfileComplete(profile)) {
    return { error: "Complete your profile and get approved before posting." };
  }

  const postType = getString(formData, "post_type") as PostType;
  const title = getString(formData, "title");
  const body = getString(formData, "body");

  if (!validPostTypes.includes(postType)) {
    return { error: "Choose a valid post type." };
  }

  if (title.length < 3) {
    return { error: "Title must be at least 3 characters." };
  }

  if (title.length > 120) {
    return { error: "Title must be 120 characters or fewer." };
  }

  if (body.length > 5000) {
    return { error: "Post body must be 5000 characters or fewer." };
  }

  const expectedKind = listingPostTypeToKind[postType] ?? null;
  const rawListingId = getString(formData, "linked_listing_id");
  let linked_listing_kind: ListingKind | null = null;
  let linked_listing_id: string | null = null;

  if (expectedKind && rawListingId) {
    if (!UUID_RE.test(rawListingId)) {
      return { error: "Invalid listing ID." };
    }
    linked_listing_kind = expectedKind;
    linked_listing_id = rawListingId;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("board_posts")
    .insert({
      author_id: user.id,
      post_type: postType,
      title,
      body,
      linked_listing_kind,
      linked_listing_id,
    })
    .select("id")
    .single();

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/board");
  redirect(`/board/${data.id}`);
}

export async function deleteBoardPost(postId: string) {
  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: post } = await supabase
    .from("board_posts")
    .select("author_id")
    .eq("id", postId)
    .single();

  if (!post || post.author_id !== user.id) {
    redirect("/board");
  }

  await supabase.from("board_posts").delete().eq("id", postId);

  revalidatePath("/board");
  redirect("/board");
}

export async function reactivateBoardPost(postId: string) {
  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  // Verify ownership using user session
  const supabase = await createClient();
  const { data: post } = await supabase
    .from("board_posts")
    .select("author_id, moderation_status")
    .eq("id", postId)
    .single();

  if (!post || post.author_id !== user.id) {
    redirect("/board");
  }

  // Only paused posts can be reactivated by the author
  if (post.moderation_status !== "paused") {
    redirect(`/board/${postId}`);
  }

  // Use admin client to clear moderation fields (user client can't write moderation_status)
  const admin = createAdminClient();
  await admin
    .from("board_posts")
    .update({
      moderation_status: "active",
      moderation_reason: null,
      moderated_at: null,
      moderated_by: null,
    })
    .eq("id", postId);

  revalidatePath(`/board/${postId}`);
  revalidatePath("/board");
  redirect(`/board/${postId}`);
}
