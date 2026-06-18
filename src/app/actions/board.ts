"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { isProfileComplete } from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { PostType } from "@/types/database";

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

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("board_posts")
    .insert({
      author_id: user.id,
      post_type: postType,
      title,
      body,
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
