import { redirect } from "next/navigation";

import {
  approveMemberAction,
  rejectMemberAction,
  resendApprovalEmailAction,
} from "@/app/actions/admin";
import { SectionHeading } from "@/components/section-heading";
import { createAdminClient, isAdminUser } from "@/lib/auth/admin";
import { getCurrentProfile } from "@/lib/auth/session";
import type { Profile } from "@/types/database";

function SocialLinks({ profile }: { profile: Profile }) {
  return (
    <ul className="mt-2 space-y-1 text-sm text-stone-700">
      {profile.facebook_handle ? (
        <li>
          <span className="font-medium">Facebook:</span> {profile.facebook_handle}
        </li>
      ) : null}
      {profile.instagram_handle ? (
        <li>
          <span className="font-medium">Instagram:</span>{" "}
          {profile.instagram_handle}
        </li>
      ) : null}
    </ul>
  );
}

interface AdminVerificationsPageProps {
  searchParams: Promise<{ success?: string; error?: string }>;
}

export default async function AdminVerificationsPage({
  searchParams,
}: AdminVerificationsPageProps) {
  const { success, error } = await searchParams;
  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const allowed = await isAdminUser(user.id, user.email);

  if (!allowed) {
    redirect("/");
  }

  const admin = createAdminClient();
  const [{ data: pendingMembers }, { data: recentApproved }] = await Promise.all([
    admin
      .from("profiles")
      .select("*")
      .eq("verification_status", "pending")
      .order("updated_at", { ascending: true }),
    admin
      .from("profiles")
      .select("*")
      .eq("verification_status", "approved")
      .order("verified_at", { ascending: false })
      .limit(10),
  ]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <SectionHeading
        eyebrow="Admin"
        title="Pending member verification"
        description="Review social links before approving access. The welcome email sends before approval is saved."
      />

      {success ? (
        <p className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {success}
        </p>
      ) : null}

      {error ? (
        <p className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <div className="mt-8 space-y-4">
        {pendingMembers && pendingMembers.length > 0 ? (
          pendingMembers.map((member) => (
            <article
              key={member.id}
              className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-stone-900">
                    @{member.username}
                  </h2>
                  <p className="mt-1 text-sm text-stone-600">
                    {member.display_name || "No display name"} · {member.email}
                  </p>
                </div>
                {member.referred_by ? (
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-900">
                    Referred by {member.referred_by}
                  </span>
                ) : null}
              </div>

              {member.bio ? (
                <p className="mt-4 text-sm leading-6 text-stone-700">{member.bio}</p>
              ) : null}

              <SocialLinks profile={member} />

              <div className="mt-6 flex flex-wrap gap-3">
                <form action={approveMemberAction.bind(null, member.id)}>
                  <button
                    type="submit"
                    className="rounded-full bg-stone-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-stone-700"
                  >
                    Approve & email
                  </button>
                </form>
              </div>

              <form
                action={rejectMemberAction}
                className="mt-4 flex flex-col gap-3 border-t border-stone-100 pt-4 sm:flex-row"
              >
                <input type="hidden" name="profileId" value={member.id} />
                <input
                  name="reason"
                  placeholder="Reason if rejecting"
                  className="flex-1 rounded-xl border border-stone-300 px-4 py-2 text-sm outline-none focus:border-stone-500"
                />
                <button
                  type="submit"
                  className="rounded-full border border-red-200 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
                >
                  Reject
                </button>
              </form>
            </article>
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center">
            <p className="text-base font-medium text-stone-900">
              No pending members
            </p>
            <p className="mt-2 text-sm text-stone-600">
              New signups will show up here after they submit their profile.
            </p>
          </div>
        )}
      </div>

      {recentApproved && recentApproved.length > 0 ? (
        <section className="mt-12">
          <h2 className="text-lg font-semibold text-stone-900">
            Recently approved
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Resend the welcome email if someone was approved before Gmail was
            configured.
          </p>
          <div className="mt-4 space-y-3">
            {recentApproved.map((member) => (
              <div
                key={member.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3"
              >
                <div className="text-sm text-stone-700">
                  <span className="font-medium">@{member.username}</span>
                  <span className="text-stone-500"> · {member.email}</span>
                </div>
                <form action={resendApprovalEmailAction.bind(null, member.id)}>
                  <button
                    type="submit"
                    className="rounded-full border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 transition-colors hover:border-stone-400 hover:text-stone-900"
                  >
                    Resend welcome email
                  </button>
                </form>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
