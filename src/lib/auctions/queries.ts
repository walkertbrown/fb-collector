import { createClient } from "@/lib/supabase/server";
import type {
  Auction,
  AuctionLotStatus,
  Profile,
} from "@/types/database";

type HostProfile = Pick<
  Profile,
  | "username"
  | "display_name"
  | "venmo_handle"
  | "paypal_handle"
  | "cashapp_handle"
>;

export type AuctionWithHost = Auction & {
  host: HostProfile | null;
  lot_count?: number;
};

export type AuctionLotWithWinner = {
  id: string;
  auction_id: string;
  lot_number: number;
  title: string;
  description: string;
  image_url: string | null;
  condition_notes: string | null;
  grade: string | null;
  cert_number: string | null;
  has_signature: boolean;
  signature_verified: boolean;
  signature_auth_company: string | null;
  signature_cert_number: string | null;
  starting_bid: number;
  current_bid: number;
  reserve_price: number | null;
  bid_increment: number;
  winner_id: string | null;
  winning_bid: number | null;
  status: AuctionLotStatus;
  reserve_offer_bidder_id: string | null;
  created_at: string;
  updated_at: string;
  winner: Pick<Profile, "username"> | null;
};

export type AuctionBidWithBidder = {
  id: string;
  lot_id: string;
  bidder_id: string;
  amount: number;
  created_at: string;
  bidder: Pick<Profile, "username" | "display_name"> | null;
};

const HOST_FIELDS =
  "username, display_name, venmo_handle, paypal_handle, cashapp_handle";

export async function getLiveAndScheduledAuctions(category?: string) {
  const supabase = await createClient();

  let query = supabase
    .from("auctions")
    .select("*")
    .in("status", ["scheduled", "live"])
    .eq("moderation_status", "active");

  if (category) {
    query = query.eq("category", category);
  }

  const { data: auctions, error } = await query
    .order("starts_at", { ascending: true, nullsFirst: false })
    .limit(50);

  if (error || !auctions?.length) {
    return { auctions: [] as AuctionWithHost[], error };
  }

  const hostIds = [...new Set(auctions.map((a) => a.host_id))];
  const { data: profiles } = await supabase
    .from("profiles")
    .select(`id, ${HOST_FIELDS}`)
    .in("id", hostIds);

  const profileById = new Map(profiles?.map((p) => [p.id, p]) ?? []);

  const auctionIds = auctions.map((a) => a.id);
  const { data: lots } = await supabase
    .from("auction_lots")
    .select("auction_id")
    .in("auction_id", auctionIds);

  const lotCountByAuction = new Map<string, number>();
  for (const lot of lots ?? []) {
    lotCountByAuction.set(
      lot.auction_id,
      (lotCountByAuction.get(lot.auction_id) ?? 0) + 1,
    );
  }

  return {
    auctions: auctions.map((a) => ({
      ...a,
      host: (profileById.get(a.host_id) as HostProfile | undefined) ?? null,
      lot_count: lotCountByAuction.get(a.id) ?? 0,
    })),
    error: null,
  };
}

export async function getAuctionById(id: string) {
  const supabase = await createClient();

  const { data: auction, error } = await supabase
    .from("auctions")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !auction) {
    return { auction: null, error };
  }

  const { data: host } = await supabase
    .from("profiles")
    .select(HOST_FIELDS)
    .eq("id", auction.host_id)
    .single();

  return {
    auction: {
      ...auction,
      host: (host as HostProfile | null) ?? null,
    } as AuctionWithHost,
    error: null,
  };
}

export async function getAuctionLots(auctionId: string) {
  const supabase = await createClient();

  const { data: lots, error } = await supabase
    .from("auction_lots")
    .select("*")
    .eq("auction_id", auctionId)
    .order("lot_number", { ascending: true });

  if (error || !lots?.length) {
    return { lots: [] as AuctionLotWithWinner[], error };
  }

  const winnerIds = [
    ...new Set(lots.map((l) => l.winner_id).filter(Boolean) as string[]),
  ];

  const winnerById = new Map<string, Pick<Profile, "username">>();
  if (winnerIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, username")
      .in("id", winnerIds);
    profiles?.forEach((p) => winnerById.set(p.id, p));
  }

  return {
    lots: lots.map((l) => ({
      ...l,
      winner: l.winner_id ? (winnerById.get(l.winner_id) ?? null) : null,
    })) as AuctionLotWithWinner[],
    error: null,
  };
}

export async function getLotBids(lotId: string) {
  const supabase = await createClient();

  const { data: bids, error } = await supabase
    .from("auction_bids")
    .select("*")
    .eq("lot_id", lotId)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error || !bids?.length) {
    return { bids: [] as AuctionBidWithBidder[], error };
  }

  const bidderIds = [...new Set(bids.map((b) => b.bidder_id))];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .in("id", bidderIds);

  const profileById = new Map(profiles?.map((p) => [p.id, p]) ?? []);

  return {
    bids: bids.map((b) => ({
      ...b,
      bidder:
        (profileById.get(b.bidder_id) as Pick<
          Profile,
          "username" | "display_name"
        > | undefined) ?? null,
    })) as AuctionBidWithBidder[],
    error: null,
  };
}

export async function getMyAuctions(userId: string) {
  const supabase = await createClient();

  const { data: auctions, error } = await supabase
    .from("auctions")
    .select("*")
    .eq("host_id", userId)
    .order("created_at", { ascending: false });

  return { auctions: auctions ?? [], error };
}
