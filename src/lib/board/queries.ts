import { createClient } from "@/lib/supabase/server";
import type { BoardPost, PostType, Profile } from "@/types/database";

export type BoardPostWithAuthor = BoardPost & {
  author: Pick<Profile, "username" | "display_name"> | null;
};

export async function getBoardPosts(activeType?: PostType) {
  const supabase = await createClient();

  let query = supabase
    .from("board_posts")
    .select("*")
    .neq("moderation_status", "removed")
    .order("created_at", { ascending: false })
    .limit(50);

  if (activeType) {
    query = query.eq("post_type", activeType);
  }

  const { data: posts, error } = await query;

  if (error || !posts?.length) {
    return { posts: [] as BoardPostWithAuthor[], error };
  }

  const authorIds = [...new Set(posts.map((post) => post.author_id))];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .in("id", authorIds);

  const profileById = new Map(
    profiles?.map((profile) => [profile.id, profile]) ?? [],
  );

  return {
    posts: posts.map((post) => ({
      ...post,
      author: profileById.get(post.author_id) ?? null,
    })),
    error: null,
  };
}

export async function getBoardPost(id: string) {
  const supabase = await createClient();

  const { data: post, error } = await supabase
    .from("board_posts")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !post) {
    return { post: null, error };
  }

  const { data: author } = await supabase
    .from("profiles")
    .select("username, display_name")
    .eq("id", post.author_id)
    .single();

  return {
    post: {
      ...post,
      author: author ?? null,
    } satisfies BoardPostWithAuthor,
    error: null,
  };
}
