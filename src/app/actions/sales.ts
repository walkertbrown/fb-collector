"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { isVerifiedMember } from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type SaleActionState = {
  error?: string;
};

function getString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function getCheckbox(formData: FormData, key: string) {
  const value = formData.get(key);
  return value === "true" || value === "on";
}

export async function createSale(
  _prevState: SaleActionState,
  formData: FormData,
): Promise<SaleActionState> {
  const { user, profile } = await getCurrentProfile();

  if (!user || !profile || !isVerifiedMember(profile)) {
    return { error: "You must be a verified member to list an item for sale." };
  }

  const title = getString(formData, "title");
  const description = getString(formData, "description");
  const imageUrl = getString(formData, "image_url");
  const priceRaw = getString(formData, "price");
  const conditionNotes = getString(formData, "condition_notes");
  const grade = getString(formData, "grade");
  const certNumber = getString(formData, "cert_number");
  const hasSignature = getCheckbox(formData, "has_signature");
  const signatureVerified = hasSignature && getCheckbox(formData, "signature_verified");
  const signatureAuthCompany = getString(formData, "signature_auth_company");
  const signatureCertNumber = getString(formData, "signature_cert_number");
  const paymentWindowRaw = getString(formData, "payment_window_hours");
  const category = getString(formData, "category") || null;

  if (title.length < 3) {
    return { error: "Title must be at least 3 characters." };
  }

  if (title.length > 120) {
    return { error: "Title must be 120 characters or fewer." };
  }

  const price = parseFloat(priceRaw);
  if (isNaN(price) || price <= 0) {
    return { error: "Price must be a positive number." };
  }

  // DB constraint: has_signature && signature_verified requires company + cert.
  if (hasSignature && signatureVerified) {
    if (!signatureAuthCompany || !signatureCertNumber) {
      return {
        error:
          "Verified signatures require an authentication company and cert number.",
      };
    }
  }

  const paymentWindow = paymentWindowRaw ? parseInt(paymentWindowRaw, 10) : 48;
  const paymentWindowHours =
    isNaN(paymentWindow) || paymentWindow <= 0 ? 48 : paymentWindow;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sales")
    .insert({
      seller_id: user.id,
      title,
      description,
      image_url: imageUrl || null,
      price,
      condition_notes: conditionNotes || null,
      grade: grade || null,
      cert_number: certNumber || null,
      has_signature: hasSignature,
      signature_verified: signatureVerified,
      signature_auth_company: hasSignature ? signatureAuthCompany || null : null,
      signature_cert_number: hasSignature ? signatureCertNumber || null : null,
      payment_window_hours: paymentWindowHours,
      category,
      status: "active",
    })
    .select("id")
    .single();

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/sales");
  redirect(`/sales/${data.id}`);
}

export async function claimSale(saleId: string) {
  const { user, profile } = await getCurrentProfile();

  if (!user || !profile || !isVerifiedMember(profile)) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: sale } = await supabase
    .from("sales")
    .select("seller_id, status")
    .eq("id", saleId)
    .single();

  if (!sale) {
    redirect("/sales");
  }

  if (sale.seller_id === user.id) {
    redirect(`/sales/${saleId}`);
  }

  if (sale.status !== "active") {
    redirect(`/sales/${saleId}`);
  }

  // First click wins — filter on status='active' to make the claim atomic.
  await supabase
    .from("sales")
    .update({
      status: "pending_payment",
      buyer_id: user.id,
    })
    .eq("id", saleId)
    .eq("status", "active");

  revalidatePath(`/sales/${saleId}`);
  revalidatePath("/sales");
  redirect(`/sales/${saleId}`);
}

export async function confirmSalePayment(saleId: string) {
  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: sale } = await supabase
    .from("sales")
    .select("seller_id, status")
    .eq("id", saleId)
    .single();

  if (
    !sale ||
    sale.seller_id !== user.id ||
    sale.status !== "pending_payment"
  ) {
    redirect(`/sales/${saleId}`);
  }

  await supabase
    .from("sales")
    .update({
      status: "sold",
      sold_at: new Date().toISOString(),
    })
    .eq("id", saleId);

  revalidatePath(`/sales/${saleId}`);
  revalidatePath("/sales");
  redirect(`/sales/${saleId}`);
}

export async function cancelSale(saleId: string) {
  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: sale } = await supabase
    .from("sales")
    .select("seller_id, status")
    .eq("id", saleId)
    .single();

  if (
    !sale ||
    sale.seller_id !== user.id ||
    !["active", "pending_payment"].includes(sale.status)
  ) {
    redirect(`/sales/${saleId}`);
  }

  await supabase
    .from("sales")
    .update({ status: "cancelled" })
    .eq("id", saleId);

  revalidatePath(`/sales/${saleId}`);
  revalidatePath("/sales");
  redirect("/sales");
}

export async function reactivateSale(saleId: string) {
  const { user } = await getCurrentProfile();
  if (!user) redirect("/login");

  const supabase = await createClient();
  const { data: sale } = await supabase
    .from("sales")
    .select("seller_id, moderation_status")
    .eq("id", saleId)
    .single();

  if (!sale || sale.seller_id !== user.id || sale.moderation_status !== "paused") {
    redirect(`/sales/${saleId}`);
  }

  const { createAdminClient } = await import("@/lib/auth/admin");
  const admin = createAdminClient();
  await admin
    .from("sales")
    .update({ moderation_status: "active", moderation_reason: null, moderated_at: null, moderated_by: null })
    .eq("id", saleId);

  revalidatePath(`/sales/${saleId}`);
  revalidatePath("/sales");
  redirect(`/sales/${saleId}`);
}
