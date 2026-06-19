import Link from "next/link";

import {
  POST_TYPE_LABELS,
  formatPostDate,
  isListingPostType,
} from "@/lib/board/constants";
import type { BoardPostWithAuthor } from "@/lib/board/queries";
import type { ListingKind } from "@/types/database";

interface PostCardProps {
  post: BoardPostWithAuthor;
}

function listingHref(kind: ListingKind, id: string): string {
  if (kind === "waffle") return `/waffles/${id}`;
  if (kind === "auction") return `/auctions/${id}`;
  return `/sales/${id}`;
}

export function PostCard({ post }: PostCardProps) {
  const authorName =
    post.author?.display_name || post.author?.username || "Member";

  return (
    <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition-colors hover:border-stone-300">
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
        {post.moderation_status === "paused" ? (
          <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-800">
            Paused
          </span>
        ) : null}
        <span className="text-xs text-stone-500">
          {formatPostDate(post.created_at)}
        </span>
      </div>

      <h2 className="mt-3 text-lg font-semibold text-stone-900">
        <Link href={`/board/${post.id}`} className="hover:underline">
          {post.title}
        </Link>
      </h2>

      {post.body ? (
        <p className="mt-2 line-clamp-3 text-sm leading-6 text-stone-600">
          {post.body}
        </p>
      ) : null}

      <div className="mt-4 flex items-center justify-between gap-3 text-sm">
        <Link
          href={`/profile/${post.author?.username ?? ""}`}
          className="font-medium text-stone-800 hover:underline"
        >
          {authorName}
        </Link>
        <div className="flex items-center gap-3">
          {post.linked_listing_kind && post.linked_listing_id ? (
            <Link
              href={listingHref(post.linked_listing_kind, post.linked_listing_id)}
              className="font-medium text-amber-700 transition-colors hover:text-amber-900"
            >
              View listing &rarr;
            </Link>
          ) : null}
          <Link
            href={`/board/${post.id}`}
            className="text-stone-500 transition-colors hover:text-stone-900"
          >
            Read more
          </Link>
        </div>
      </div>
    </article>
  );
}
