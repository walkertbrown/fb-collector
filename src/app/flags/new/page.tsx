import { redirect } from "next/navigation";

import { CreateFlagForm } from "@/components/flags/create-flag-form";
import { SectionHeading } from "@/components/section-heading";
import { getCurrentProfile } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

interface NewFlagPageProps {
  searchParams: Promise<{
    user?: string;
    transaction_kind?: string;
    transaction_id?: string;
  }>;
}

export default async function NewFlagPage({ searchParams }: NewFlagPageProps) {
  if (!isSupabaseConfigured()) {
    redirect("/");
  }

  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const { user: usernameParam, transaction_kind, transaction_id } = await searchParams;

  let prefillUserId: string | undefined;
  let prefillUsername: string | undefined;

  if (usernameParam) {
    const supabase = await createClient();
    const { data: targetProfile } = await supabase
      .from("profiles")
      .select("id, username")
      .eq("username", usernameParam)
      .single();

    if (targetProfile) {
      // Prevent self-flagging at the page level too
      if (targetProfile.id === user.id) {
        redirect(`/profile/${usernameParam}`);
      }
      prefillUserId = targetProfile.id;
      prefillUsername = targetProfile.username;
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <SectionHeading
        eyebrow="Reputation"
        title="File a flag"
        description="Flags are publicly visible. Use this to report non-payment or other transaction issues."
      />

      <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm md:p-8">
        <CreateFlagForm
          prefillUserId={prefillUserId}
          prefillUsername={prefillUsername}
          prefillTransactionKind={transaction_kind}
          prefillTransactionId={transaction_id}
        />
      </div>
    </div>
  );
}
