import { redirect } from "next/navigation";

import { CreateSaleForm } from "@/components/sales/create-sale-form";
import { SectionHeading } from "@/components/section-heading";
import { isVerifiedMember } from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default async function NewSalePage() {
  if (!isSupabaseConfigured()) {
    redirect("/sales");
  }

  const { user, profile } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  if (!profile || !isVerifiedMember(profile)) {
    redirect("/onboarding");
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <SectionHeading
        eyebrow="Direct Sales"
        title="List an item for sale"
        description="Set a fixed price. Once a buyer claims it, they'll pay you off-platform using your profile handles."
      />

      <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm md:p-8">
        <CreateSaleForm userId={user.id} />
      </div>
    </div>
  );
}
