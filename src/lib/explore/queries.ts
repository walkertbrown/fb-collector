import { createClient } from "@/lib/supabase/server";
import type { BoardPostWithAuthor } from "@/lib/board/queries";
import type { WaffleWithHost } from "@/lib/waffles/queries";
import type { AuctionWithHost } from "@/lib/auctions/queries";
import type { SaleWithSeller } from "@/lib/sales/queries";
import type { Profile } from "@/types/database";

type BoardAuthor = Pick<Profile, "username" | "display_name">;
type WaffleHost = Pick<Profile, "username" | "display_name" | "venmo_handle" | "paypal_handle" | "cashapp_handle">;
type AuctionHost = Pick<Profile, "username" | "display_name" | "venmo_handle" | "paypal_handle" | "cashapp_handle">;
type SaleSeller = Pick<Profile, "username" | "display_name" | "venmo_handle" | "paypal_handle" | "cashapp_handle">;

export type ExploreData = {
  boardPosts: BoardPostWithAuthor[];
  waffles: WaffleWithHost[];
  auctions: AuctionWithHost[];
  sales: SaleWithSeller[];
};

export async function getExploreData(): Promise<ExploreData> {
  const supabase = await createClient();

  const [boardResult, wafflesResult, auctionsResult, salesResult] =
    await Promise.all([
      supabase
        .from("board_posts")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(10),
      supabase
        .from("waffles")
        .select("*")
        .eq("status", "open")
        .order("created_at", { ascending: false })
        .limit(6),
      supabase
        .from("auctions")
        .select("*")
        .in("status", ["scheduled", "live"])
        .order("starts_at", { ascending: true, nullsFirst: false })
        .limit(6),
      supabase
        .from("sales")
        .select("*")
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(6),
    ]);

  const boardPosts = boardResult.data ?? [];
  const waffles = wafflesResult.data ?? [];
  const auctions = auctionsResult.data ?? [];
  const sales = salesResult.data ?? [];

  const allUserIds = new Set<string>([
    ...boardPosts.map((p) => p.author_id),
    ...waffles.map((w) => w.host_id),
    ...auctions.map((a) => a.host_id),
    ...sales.map((s) => s.seller_id),
  ]);

  let profileById = new Map<string, Profile>();
  if (allUserIds.size > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("*")
      .in("id", [...allUserIds]);
    profileById = new Map((profiles ?? []).map((p) => [p.id, p as Profile]));
  }

  const auctionIds = auctions.map((a) => a.id);
  const lotCountByAuction = new Map<string, number>();
  if (auctionIds.length > 0) {
    const { data: lots } = await supabase
      .from("auction_lots")
      .select("auction_id")
      .in("auction_id", auctionIds);
    for (const lot of lots ?? []) {
      lotCountByAuction.set(
        lot.auction_id,
        (lotCountByAuction.get(lot.auction_id) ?? 0) + 1,
      );
    }
  }

  return {
    boardPosts: boardPosts.map((p) => ({
      ...p,
      author: profileById.get(p.author_id) as BoardAuthor | null ?? null,
    })),
    waffles: waffles.map((w) => ({
      ...w,
      host: profileById.get(w.host_id) as WaffleHost | null ?? null,
    })),
    auctions: auctions.map((a) => ({
      ...a,
      host: profileById.get(a.host_id) as AuctionHost | null ?? null,
      lot_count: lotCountByAuction.get(a.id) ?? 0,
    })),
    sales: sales.map((s) => ({
      ...s,
      seller: profileById.get(s.seller_id) as SaleSeller | null ?? null,
    })),
  };
}
