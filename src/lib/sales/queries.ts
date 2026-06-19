import { createClient } from "@/lib/supabase/server";
import type { Profile, Sale, SaleStatus } from "@/types/database";

type SellerProfile = Pick<
  Profile,
  | "username"
  | "display_name"
  | "venmo_handle"
  | "paypal_handle"
  | "cashapp_handle"
>;

export type SaleWithSeller = Sale & {
  seller: SellerProfile | null;
};

export type SaleWithSellerAndBuyer = Sale & {
  seller: SellerProfile | null;
  buyer: Pick<Profile, "username"> | null;
};

export async function getActiveSales(category?: string) {
  const supabase = await createClient();

  let query = supabase
    .from("sales")
    .select("*")
    .eq("status", "active" as SaleStatus)
    .eq("moderation_status", "active");

  if (category) {
    query = query.eq("category", category);
  }

  const { data: sales, error } = await query
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !sales?.length) {
    return { sales: [] as SaleWithSeller[], error };
  }

  const sellerIds = [...new Set(sales.map((s) => s.seller_id))];
  const { data: profiles } = await supabase
    .from("profiles")
    .select(
      "id, username, display_name, venmo_handle, paypal_handle, cashapp_handle",
    )
    .in("id", sellerIds);

  const profileById = new Map(profiles?.map((p) => [p.id, p]) ?? []);

  return {
    sales: sales.map((s) => ({
      ...s,
      seller: (profileById.get(s.seller_id) as SellerProfile | undefined) ?? null,
    })),
    error: null,
  };
}

export async function getSaleById(id: string) {
  const supabase = await createClient();

  const { data: sale, error } = await supabase
    .from("sales")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !sale) {
    return { sale: null, error };
  }

  const { data: seller } = await supabase
    .from("profiles")
    .select(
      "username, display_name, venmo_handle, paypal_handle, cashapp_handle",
    )
    .eq("id", sale.seller_id)
    .single();

  let buyer: Pick<Profile, "username"> | null = null;
  if (sale.buyer_id) {
    const { data: buyerProfile } = await supabase
      .from("profiles")
      .select("username")
      .eq("id", sale.buyer_id)
      .single();
    buyer = buyerProfile ?? null;
  }

  return {
    sale: {
      ...sale,
      seller: (seller as SellerProfile | null) ?? null,
      buyer,
    } as SaleWithSellerAndBuyer,
    error: null,
  };
}

export async function getMySales(userId: string) {
  const supabase = await createClient();

  const { data: sales, error } = await supabase
    .from("sales")
    .select("*")
    .eq("seller_id", userId)
    .order("created_at", { ascending: false });

  return { sales: sales ?? [], error };
}
