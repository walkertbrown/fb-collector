import Link from "next/link";
import { redirect } from "next/navigation";

import {
  moderatePostAction,
  adminReactivatePostAction,
} from "@/app/actions/admin";
import { SectionHeading } from "@/components/section-heading";
import { createAdminClient, isAdminUser } from "@/lib/auth/admin";
import { getCurrentProfile } from "@/lib/auth/session";
import { POST_TYPE_LABELS } from "@/lib/board/constants";

interface AdminPostsPageProps {
  searchParams: Promise<{ success?: string; error?: string }>;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const MODERATION_BADGE: Record<string, string> = {
  active: "bg-green-100 text-green-800",
  paused: "bg-amber-100 text-amber-900",
  removed: "bg-red-100 text-red-800",
};

export default async function AdminPostsPage({
  searchParams,
}: AdminPostsPageProps) {
  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const isAdmin = await isAdminUser(user.id, user.email);
  if (!isAdmin) {
    redirect("/");
  }

  const { success, error } = await searchParams;

  const admin = createAdminClient();

  const { data: posts } = await admin
    .from("board_posts")
    .select("id, post_type, title, author_id, moderation_status, moderation_reason, moderated_at, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  const authorIds = [
    ...new Set((posts ?? []).map((p) => p.author_id)),
  ];

  const { data: profiles } = await admin
    .from("profiles")
    .select("id, username")
    .in("id", authorIds);

  const profileById = new Map(profiles?.map((p) => [p.id, p]) ?? []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex items-center gap-4">
        <Link
          href="/admin/verifications"
          className="text-sm font-medium text-stone-600 hover:text-stone-900"
        >
          ← Members
        </Link>
      </div>

      <div className="mt-6">
        <SectionHeading
          eyebrow="Admin"
          title="Board post moderation"
          description="Pause posts so the author can fix an issue. Remove posts that violate community rules."
        />
      </div>

      {success ? (
        <div className="mt-6 rounded-xl border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-800">
          {success}
        </div>
      ) : null}

      {error ? (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <div className="mt-8 space-y-3">
        {!posts?.length ? (
          <p className="text-sm text-stone-500">No board posts yet.</p>
        ) : null}

        {(posts ?? []).map((post) => {
          const author = profileById.get(post.author_id);
          const isActive = post.moderation_status === "active";
          const isPaused = post.moderation_status === "paused";
          const isRemoved = post.moderation_status === "removed";

          return (
            <div
              key={post.id}
              className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-700">
                      {POST_TYPE_LABELS[post.post_type]}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        MODERATION_BADGE[post.moderation_status] ??
                        "bg-stone-100 text-stone-700"
                      }`}
                    >
                      {post.moderation_status}
                    </span>
                  </div>
                  <Link
                    href={`/board/${post.id}`}
                    className="mt-1.5 block text-sm font-semibold text-stone-900 hover:underline"
                  >
                    {post.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-stone-500">
                    by @{author?.username ?? "unknown"} · {formatDate(post.created_at)}
                  </p>
                  {(isPaused || isRemoved) && post.moderation_reason ? (
                    <p className="mt-1 text-xs text-stone-500">
                      Reason: {post.moderation_reason}
                    </p>
                  ) : null}
                </div>

                <div className="flex shrink-0 flex-col gap-2">
                  {(isPaused || isRemoved) ? (
                    <form
                      action={adminReactivatePostAction.bind(null, post.id)}
                    >
                      <button
                        type="submit"
                        className="rounded-full border border-green-300 px-3 py-1.5 text-xs font-medium text-green-800 transition-colors hover:bg-green-50"
                      >
                        Reactivate
                      </button>
                    </form>
                  ) : null}
                </div>
              </div>

              {isActive || isPaused ? (
                <details className="mt-4 group">
                  <summary className="cursor-pointer text-xs font-medium text-stone-500 hover:text-stone-800">
                    {isActive ? "Moderate this post ▸" : "Change moderation ▸"}
                  </summary>
                  <form action={moderatePostAction} className="mt-3 space-y-3">
                    <input type="hidden" name="postId" value={post.id} />
                    <div>
                      <label className="block text-xs font-medium text-stone-700">
                        Reason (shown to author)
                      </label>
                      <textarea
                        name="reason"
                        rows={2}
                        required
                        placeholder="Describe what needs to be fixed or why the post was removed."
                        className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-stone-500 focus:ring-2 focus:ring-stone-200"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        name="action"
                        value="pause"
                        className="rounded-full border border-amber-300 bg-amber-50 px-4 py-1.5 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100"
                      >
                        Pause
                      </button>
                      <button
                        type="submit"
                        name="action"
                        value="remove"
                        className="rounded-full border border-red-200 bg-red-50 px-4 py-1.5 text-xs font-medium text-red-800 transition-colors hover:bg-red-100"
                      >
                        Remove
                      </button>
                    </div>
                  </form>
                </details>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
