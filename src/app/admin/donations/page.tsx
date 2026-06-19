import { redirect } from "next/navigation";

import { SectionHeading } from "@/components/section-heading";
import { syncVenmoDonations } from "@/app/actions/donations";
import { createAdminClient, isAdminUser } from "@/lib/auth/admin";
import { getCurrentProfile } from "@/lib/auth/session";
import { getQueueStats } from "@/lib/tokens/queries";

interface DonationsPageProps {
  searchParams: Promise<{ success?: string; error?: string }>;
}

function fmt(n: number) {
  return n.toFixed(2);
}

export default async function AdminDonationsPage({ searchParams }: DonationsPageProps) {
  const { success, error } = await searchParams;
  const { user } = await getCurrentProfile();

  if (!user) redirect("/login");
  const allowed = await isAdminUser(user.id, user.email);
  if (!allowed) redirect("/");

  const admin = createAdminClient();

  const stats = await getQueueStats();

  const [{ data: donations }, { data: nextUp }] = await Promise.all([
    admin
      .from("donations")
      .select("id, amount, donor_name, note, anonymous, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
    admin
      .from("profiles")
      .select("id, username, display_name, verified_at")
      .eq("verification_status", "approved")
      .order("verified_at", { ascending: true })
      .range(stats.grantsIssued, stats.grantsIssued + 4),
  ]);

  const progressPct = Math.min((stats.progressToNext / 20) * 100, 100);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <SectionHeading
        eyebrow="Admin"
        title="Donations & token queue"
        description="Venmo donations fund the platform. Every $20 sends 10 tokens to the next member in line."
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

      {/* Pot progress */}
      <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.15em] text-stone-500">
              Community pot
            </p>
            <p className="mt-1 text-3xl font-semibold text-stone-900">
              ${fmt(stats.totalDonated)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-stone-500">Next grant at</p>
            <p className="text-lg font-semibold text-stone-900">
              ${fmt(stats.nextThresholdAt)}
            </p>
          </div>
        </div>
        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-stone-100">
          <div
            className="h-full rounded-full bg-stone-900 transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-stone-500">
          ${fmt(stats.progressToNext)} of $20 toward next grant ·{" "}
          {stats.grantsIssued} grant{stats.grantsIssued !== 1 ? "s" : ""} issued so far
        </p>

        <form action={syncVenmoDonations} className="mt-6">
          <button
            type="submit"
            className="rounded-full bg-stone-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-stone-700"
          >
            Sync Venmo payments
          </button>
        </form>
      </div>

      {/* Queue — next up */}
      {nextUp && nextUp.length > 0 ? (
        <div className="mt-8">
          <h2 className="text-sm font-semibold text-stone-900">Next in queue</h2>
          <p className="mt-1 text-sm text-stone-500">
            These members receive tokens when the next $20 threshold is crossed.
          </p>
          <div className="mt-3 space-y-2">
            {nextUp.map((member, i) => (
              <div
                key={member.id}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                  i === 0
                    ? "border-stone-900 bg-stone-50"
                    : "border-stone-200 bg-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-stone-500">
                    #{stats.grantsIssued + i + 1}
                  </span>
                  <div>
                    <span className="text-sm font-medium text-stone-900">
                      @{member.username}
                    </span>
                    {member.display_name ? (
                      <span className="ml-2 text-sm text-stone-500">
                        {member.display_name}
                      </span>
                    ) : null}
                  </div>
                </div>
                {i === 0 ? (
                  <span className="rounded-full bg-stone-900 px-2 py-0.5 text-xs font-medium text-white">
                    Next up
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-10 text-center">
          <p className="text-sm text-stone-600">
            No members waiting in queue yet.
          </p>
        </div>
      )}

      {/* Donation history */}
      <div className="mt-10">
        <h2 className="text-sm font-semibold text-stone-900">Donation history</h2>
        <p className="mt-1 text-sm text-stone-500">
          {stats.totalInQueue} verified member{stats.totalInQueue !== 1 ? "s" : ""} in
          queue · {donations?.length ?? 0} payment{donations?.length !== 1 ? "s" : ""}{" "}
          recorded
        </p>
        <div className="mt-3 space-y-2">
          {donations && donations.length > 0 ? (
            donations.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between rounded-xl border border-stone-200 bg-white px-4 py-3"
              >
                <div>
                  <span className="text-sm font-medium text-stone-900">
                    {d.anonymous ? "Anonymous" : (d.donor_name ?? "Unknown")}
                  </span>
                  {d.note ? (
                    <span className="ml-2 text-sm text-stone-500">"{d.note}"</span>
                  ) : null}
                </div>
                <div className="text-right">
                  <span className="text-sm font-semibold text-stone-900">
                    ${fmt(Number(d.amount))}
                  </span>
                  <span className="ml-3 text-xs text-stone-400">
                    {new Date(d.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-10 text-center">
              <p className="text-sm text-stone-600">
                No donations yet. Hit "Sync Venmo payments" to import.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
