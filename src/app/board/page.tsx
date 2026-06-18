import Link from "next/link";

import { BoardFilters } from "@/components/board/board-filters";
import { PostCard } from "@/components/board/post-card";
import { SectionHeading } from "@/components/section-heading";
import { isProfileComplete } from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";
import { getBoardPosts } from "@/lib/board/queries";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { PostType } from "@/types/database";

const validTypes: PostType[] = [
  "discussion",
  "wants",
  "showcase",
  "for_sale",
  "auction",
  "waffle",
];

interface BoardPageProps {
  searchParams: Promise<{ type?: string }>;
}

export default async function BoardPage({ searchParams }: BoardPageProps) {
  const { type } = await searchParams;
  const activeType = validTypes.includes(type as PostType)
    ? (type as PostType)
    : undefined;

  if (!isSupabaseConfigured()) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <SectionHeading
          eyebrow="Community board"
          title="Connect Supabase to load posts"
          description="Add your Supabase credentials to .env.local and restart the dev server."
        />
      </div>
    );
  }

  const { posts, error } = await getBoardPosts(activeType);
  const { user, profile } = await getCurrentProfile();
  const canPost = Boolean(user && profile && isProfileComplete(profile));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          eyebrow="Community board"
          title="Talk, share, and advertise"
          description="Post discussions, wants lists, showcases, and promos for your sales, auctions, and waffles."
        />
        {canPost ? (
          <Link
            href="/board/new"
            className="inline-flex h-11 items-center justify-center rounded-full bg-stone-900 px-5 text-sm font-medium text-white transition-colors hover:bg-stone-700"
          >
            New post
          </Link>
        ) : (
          <Link
            href={user ? "/onboarding" : "/signup"}
            className="inline-flex h-11 items-center justify-center rounded-full border border-stone-300 px-5 text-sm font-medium text-stone-700 transition-colors hover:border-stone-400 hover:text-stone-900"
          >
            Sign up to apply
          </Link>
        )}
      </div>

      <div className="mt-8">
        <BoardFilters activeType={activeType} />
      </div>

      {error ? (
        <p className="mt-8 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Could not load board posts: {error.message}
        </p>
      ) : null}

      <div className="mt-8 grid gap-4">
        {posts.length > 0 ? (
          posts.map((post) => <PostCard key={post.id} post={post} />)
        ) : (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
            <p className="text-base font-medium text-stone-900">No posts yet</p>
            <p className="mt-2 text-sm text-stone-600">
              Be the first to start a conversation or advertise a listing.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
