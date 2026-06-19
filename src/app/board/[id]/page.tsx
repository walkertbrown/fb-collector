import Link from "next/link";
import { notFound } from "next/navigation";

import { deleteBoardPost, reactivateBoardPost } from "@/app/actions/board";
import {
  POST_TYPE_LABELS,
  formatPostDate,
  isListingPostType,
} from "@/lib/board/constants";
import { getBoardPost } from "@/lib/board/queries";
import { getCurrentProfile } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";

interface BoardPostPageProps {
  params: Promise<{ id: string }>;
}

export default async function BoardPostPage({ params }: BoardPostPageProps) {
  const { id } = await params;

  if (!isSupabaseConfigured()) {
    notFound();
  }

  const { post } = await getBoardPost(id);

  if (!post || post.moderation_status === "removed") {
    notFound();
  }

  const { user } = await getCurrentProfile();
  const isAuthor = user?.id === post.author_id;
  const authorName =
    post.author?.display_name || post.author?.username || "Member";

  const isPaused = post.moderation_status === "paused";

  // Non-authors can't see paused posts
  if (isPaused && !isAuthor) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link
        href="/board"
        className="text-sm font-medium text-stone-600 transition-colors hover:text-stone-900"
      >
        ← Back to board
      </Link>

      {isPaused ? (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <p className="font-medium">This post has been paused by a moderator.</p>
          {post.moderation_reason ? (
            <p className="mt-1">Reason: {post.moderation_reason}</p>
          ) : null}
          <p className="mt-2 text-amber-800">
            Fix the issue described above, then use the button below to reactivate.
          </p>
          <form action={reactivateBoardPost.bind(null, post.id)} className="mt-3">
            <button
              type="submit"
              className="rounded-full bg-amber-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-amber-900"
            >
              Reactivate post
            </button>
          </form>
        </div>
      ) : null}

      <article className="mt-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm md:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
              isListingPostType(post.post_type)
                ? "bg-amber-100 text-amber-900"
                : "bg-stone-100 text-stone-700"
            }`}
          >
            {POST_TYPE_LABELS[post.post_type]}
          </span>
          <span className="text-xs text-stone-500">
            {formatPostDate(post.created_at)}
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-stone-900">
          {post.title}
        </h1>

        <p className="mt-3 text-sm text-stone-600">
          Posted by{" "}
          <Link
            href={`/profile/${post.author?.username ?? ""}`}
            className="font-medium text-stone-900 hover:underline"
          >
            {authorName}
          </Link>
        </p>

        {post.body ? (
          <div className="mt-8 whitespace-pre-wrap text-base leading-7 text-stone-800">
            {post.body}
          </div>
        ) : null}

        {isAuthor && !isPaused ? (
          <form action={deleteBoardPost.bind(null, post.id)} className="mt-8">
            <button
              type="submit"
              className="rounded-full border border-red-200 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
            >
              Delete post
            </button>
          </form>
        ) : null}
      </article>
    </div>
  );
}
