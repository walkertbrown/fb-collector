"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { isVerifiedMember } from "@/lib/auth/profile";
import { getCurrentProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { AuctionCloseType } from "@/types/database";

export type AuctionActionState = {
  error?: string;
};

function getString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function getCheckbox(formData: FormData, key: string) {
  const value = formData.get(key);
  return value === "true" || value === "on";
}

export async function createAuction(
  _prevState: AuctionActionState,
  formData: FormData,
): Promise<AuctionActionState> {
  const { user, profile } = await getCurrentProfile();

  if (!user || !profile || !isVerifiedMember(profile)) {
    return { error: "You must be a verified member to host an auction." };
  }

  const title = getString(formData, "title");
  const description = getString(formData, "description");
  const closeType = getString(formData, "close_type") as AuctionCloseType;
  const category = getString(formData, "category") || null;

  if (title.length < 3) {
    return { error: "Title must be at least 3 characters." };
  }

  if (title.length > 120) {
    return { error: "Title must be 120 characters or fewer." };
  }

  if (closeType !== "hard" && closeType !== "auto_extend") {
    return { error: "Choose a valid close type." };
  }

  const extendWindow = parseInt(getString(formData, "extend_window_minutes"), 10);
  const extendBy = parseInt(getString(formData, "extend_by_minutes"), 10);
  const paymentWindow = parseInt(getString(formData, "payment_window_hours"), 10);

  const extendWindowMinutes = Number.isNaN(extendWindow) ? 3 : extendWindow;
  const extendByMinutes = Number.isNaN(extendBy) ? 3 : extendBy;
  const paymentWindowHours = Number.isNaN(paymentWindow) ? 48 : paymentWindow;

  if (extendWindowMinutes < 0 || extendByMinutes < 0) {
    return { error: "Extend values cannot be negative." };
  }

  if (paymentWindowHours <= 0) {
    return { error: "Payment window must be at least 1 hour." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("auctions")
    .insert({
      host_id: user.id,
      title,
      description,
      close_type: closeType,
      extend_window_minutes: extendWindowMinutes,
      extend_by_minutes: extendByMinutes,
      payment_window_hours: paymentWindowHours,
      category,
      status: "draft",
    })
    .select("id")
    .single();

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/auctions");
  redirect(`/auctions/${data.id}`);
}

export async function addLot(
  _prevState: AuctionActionState,
  formData: FormData,
): Promise<AuctionActionState> {
  const { user, profile } = await getCurrentProfile();

  if (!user || !profile || !isVerifiedMember(profile)) {
    return { error: "You must be a verified member to add lots." };
  }

  const auctionId = getString(formData, "auction_id");
  if (!auctionId) {
    return { error: "Missing auction." };
  }

  const supabase = await createClient();
  const { data: auction } = await supabase
    .from("auctions")
    .select("host_id, status")
    .eq("id", auctionId)
    .single();

  if (!auction || auction.host_id !== user.id) {
    return { error: "Only the host can add lots." };
  }

  if (!["draft", "scheduled"].includes(auction.status)) {
    return { error: "Lots can only be added to a draft auction." };
  }

  const title = getString(formData, "title");
  if (title.length < 3) {
    return { error: "Lot title must be at least 3 characters." };
  }
  if (title.length > 120) {
    return { error: "Lot title must be 120 characters or fewer." };
  }

  const description = getString(formData, "description");
  const imageUrl = getString(formData, "image_url");
  const conditionNotes = getString(formData, "condition_notes");
  const grade = getString(formData, "grade");
  const certNumber = getString(formData, "cert_number");
  const hasSignature = getCheckbox(formData, "has_signature");
  const signatureVerified = hasSignature && getCheckbox(formData, "signature_verified");
  const signatureAuthCompany = getString(formData, "signature_auth_company");
  const signatureCertNumber = getString(formData, "signature_cert_number");

  if (hasSignature && signatureVerified) {
    if (!signatureAuthCompany || !signatureCertNumber) {
      return {
        error:
          "Verified signatures require an authentication company and cert number.",
      };
    }
  }

  const startingBidRaw = getString(formData, "starting_bid");
  const reservePriceRaw = getString(formData, "reserve_price");
  const bidIncrementRaw = getString(formData, "bid_increment");

  const startingBid = startingBidRaw ? parseFloat(startingBidRaw) : 1;
  if (Number.isNaN(startingBid) || startingBid < 0) {
    return { error: "Starting bid must be a non-negative number." };
  }

  const bidIncrement = bidIncrementRaw ? parseFloat(bidIncrementRaw) : 1;
  if (Number.isNaN(bidIncrement) || bidIncrement <= 0) {
    return { error: "Bid increment must be a positive number." };
  }

  let reservePrice: number | null = null;
  if (reservePriceRaw) {
    reservePrice = parseFloat(reservePriceRaw);
    if (Number.isNaN(reservePrice) || reservePrice < 0) {
      return { error: "Reserve price must be a non-negative number." };
    }
  }

  const { data: lastLot } = await supabase
    .from("auction_lots")
    .select("lot_number")
    .eq("auction_id", auctionId)
    .order("lot_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextLotNumber = (lastLot?.lot_number ?? 0) + 1;

  const { error } = await supabase.from("auction_lots").insert({
    auction_id: auctionId,
    lot_number: nextLotNumber,
    title,
    description,
    image_url: imageUrl || null,
    condition_notes: conditionNotes || null,
    grade: grade || null,
    cert_number: certNumber || null,
    has_signature: hasSignature,
    signature_verified: signatureVerified,
    signature_auth_company: hasSignature ? signatureAuthCompany || null : null,
    signature_cert_number: hasSignature ? signatureCertNumber || null : null,
    starting_bid: startingBid,
    current_bid: 0,
    reserve_price: reservePrice,
    bid_increment: bidIncrement,
    status: "pending",
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(`/auctions/${auctionId}`);
  redirect(`/auctions/${auctionId}`);
}

export async function removeLot(lotId: string) {
  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: lot } = await supabase
    .from("auction_lots")
    .select("auction_id, status, auctions(host_id, status)")
    .eq("id", lotId)
    .single();

  const auction = lot?.auctions as unknown as
    | { host_id: string; status: string }
    | null;

  if (
    !lot ||
    !auction ||
    auction.host_id !== user.id ||
    lot.status !== "pending" ||
    !["draft", "scheduled"].includes(auction.status)
  ) {
    redirect(`/auctions/${lot?.auction_id ?? ""}`);
  }

  await supabase.from("auction_lots").delete().eq("id", lotId);

  revalidatePath(`/auctions/${lot.auction_id}`);
  redirect(`/auctions/${lot.auction_id}`);
}

export async function scheduleLot(lotId: string) {
  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: lot } = await supabase
    .from("auction_lots")
    .select("auction_id, status, auctions(host_id)")
    .eq("id", lotId)
    .single();

  const auction = lot?.auctions as unknown as { host_id: string } | null;

  if (!lot || !auction || auction.host_id !== user.id || lot.status !== "pending") {
    redirect(`/auctions/${lot?.auction_id ?? ""}`);
  }

  await supabase
    .from("auction_lots")
    .update({ status: "live" })
    .eq("id", lotId)
    .eq("status", "pending");

  revalidatePath(`/auctions/${lot.auction_id}`);
}

export async function goLive(auctionId: string) {
  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: auction } = await supabase
    .from("auctions")
    .select("host_id, status, starts_at")
    .eq("id", auctionId)
    .single();

  if (
    !auction ||
    auction.host_id !== user.id ||
    !["draft", "scheduled"].includes(auction.status)
  ) {
    redirect(`/auctions/${auctionId}`);
  }

  const now = new Date().toISOString();

  await supabase
    .from("auctions")
    .update({
      status: "live",
      starts_at: auction.starts_at ?? now,
    })
    .eq("id", auctionId);

  await supabase
    .from("auction_lots")
    .update({ status: "live" })
    .eq("auction_id", auctionId)
    .eq("status", "pending");

  revalidatePath(`/auctions/${auctionId}`);
  revalidatePath("/auctions");
  redirect(`/auctions/${auctionId}`);
}

export async function placeBid(lotId: string, amount: number) {
  const { user, profile } = await getCurrentProfile();

  if (!user || !profile || !isVerifiedMember(profile)) {
    return { error: "You must be a verified member to bid." };
  }

  if (Number.isNaN(amount) || amount <= 0) {
    return { error: "Enter a valid bid amount." };
  }

  const supabase = await createClient();
  const { data: lot } = await supabase
    .from("auction_lots")
    .select(
      "auction_id, status, current_bid, starting_bid, bid_increment, auctions(host_id, status, close_type, ends_at, extend_window_minutes, extend_by_minutes)",
    )
    .eq("id", lotId)
    .single();

  const auction = lot?.auctions as unknown as
    | {
        host_id: string;
        status: string;
        close_type: AuctionCloseType;
        ends_at: string | null;
        extend_window_minutes: number;
        extend_by_minutes: number;
      }
    | null;

  if (!lot || !auction) {
    return { error: "Lot not found." };
  }

  if (auction.host_id === user.id) {
    return { error: "Hosts cannot bid on their own auction." };
  }

  if (auction.status !== "live" || lot.status !== "live") {
    return { error: "This lot is not open for bidding." };
  }

  const now = new Date();

  if (auction.ends_at && now > new Date(auction.ends_at)) {
    return { error: "Bidding has closed for this auction." };
  }

  const currentBid = Number(lot.current_bid);
  const startingBid = Number(lot.starting_bid);
  const increment = Number(lot.bid_increment);

  const minBid = currentBid > 0 ? currentBid + increment : startingBid;

  if (amount < minBid) {
    return {
      error: `Bid must be at least $${minBid.toFixed(2)}.`,
    };
  }

  const { error: bidError } = await supabase.from("auction_bids").insert({
    lot_id: lotId,
    bidder_id: user.id,
    amount,
  });

  if (bidError) {
    return { error: bidError.message };
  }

  await supabase
    .from("auction_lots")
    .update({ current_bid: amount })
    .eq("id", lotId);

  if (auction.close_type === "auto_extend" && auction.ends_at) {
    const endsAt = new Date(auction.ends_at);
    const windowMs = auction.extend_window_minutes * 60 * 1000;
    if (endsAt.getTime() - now.getTime() <= windowMs) {
      const newEndsAt = new Date(
        now.getTime() + auction.extend_by_minutes * 60 * 1000,
      ).toISOString();
      await supabase
        .from("auctions")
        .update({ ends_at: newEndsAt })
        .eq("id", lot.auction_id);
    }
  }

  revalidatePath(`/auctions/${lot.auction_id}`);
  return {};
}

export async function closeLot(lotId: string) {
  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: lot } = await supabase
    .from("auction_lots")
    .select("auction_id, status, current_bid, reserve_price, auctions(host_id)")
    .eq("id", lotId)
    .single();

  const auction = lot?.auctions as unknown as { host_id: string } | null;

  if (!lot || !auction || auction.host_id !== user.id || lot.status !== "live") {
    redirect(`/auctions/${lot?.auction_id ?? ""}`);
  }

  const { data: topBid } = await supabase
    .from("auction_bids")
    .select("bidder_id, amount")
    .eq("lot_id", lotId)
    .order("amount", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (topBid) {
    const reservePrice = lot.reserve_price ? Number(lot.reserve_price) : null;
    if (reservePrice !== null && topBid.amount < reservePrice) {
      await supabase
        .from("auction_lots")
        .update({
          status: "reserve_not_met",
          reserve_offer_bidder_id: topBid.bidder_id,
        })
        .eq("id", lotId);
    } else {
      await supabase
        .from("auction_lots")
        .update({
          status: "sold",
          winner_id: topBid.bidder_id,
          winning_bid: topBid.amount,
        })
        .eq("id", lotId);
    }
  } else {
    await supabase
      .from("auction_lots")
      .update({ status: "unsold" })
      .eq("id", lotId);
  }

  revalidatePath(`/auctions/${lot.auction_id}`);
  redirect(`/auctions/${lot.auction_id}`);
}

export async function matchReserve(lotId: string) {
  const { user } = await getCurrentProfile();
  if (!user) redirect("/login");

  const supabase = await createClient();
  const { data: lot } = await supabase
    .from("auction_lots")
    .select("auction_id, status, reserve_price, reserve_offer_bidder_id")
    .eq("id", lotId)
    .single();

  if (
    !lot ||
    lot.status !== "reserve_not_met" ||
    lot.reserve_offer_bidder_id !== user.id
  ) {
    redirect(`/auctions/${lot?.auction_id ?? ""}`);
  }

  await supabase
    .from("auction_lots")
    .update({
      status: "sold",
      winner_id: user.id,
      winning_bid: Number(lot.reserve_price),
      reserve_offer_bidder_id: null,
    })
    .eq("id", lotId);

  revalidatePath(`/auctions/${lot.auction_id}`);
  redirect(`/auctions/${lot.auction_id}`);
}

export async function declineReserve(lotId: string) {
  const { user } = await getCurrentProfile();
  if (!user) redirect("/login");

  const supabase = await createClient();
  const { data: lot } = await supabase
    .from("auction_lots")
    .select("auction_id, status, reserve_offer_bidder_id")
    .eq("id", lotId)
    .single();

  if (
    !lot ||
    lot.status !== "reserve_not_met" ||
    lot.reserve_offer_bidder_id !== user.id
  ) {
    redirect(`/auctions/${lot?.auction_id ?? ""}`);
  }

  await supabase
    .from("auction_lots")
    .update({ status: "unsold", reserve_offer_bidder_id: null })
    .eq("id", lotId);

  revalidatePath(`/auctions/${lot.auction_id}`);
  redirect(`/auctions/${lot.auction_id}`);
}

export async function closeAuction(auctionId: string) {
  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: auction } = await supabase
    .from("auctions")
    .select("host_id, status")
    .eq("id", auctionId)
    .single();

  if (
    !auction ||
    auction.host_id !== user.id ||
    !["live", "scheduled"].includes(auction.status)
  ) {
    redirect(`/auctions/${auctionId}`);
  }

  const { data: liveLots } = await supabase
    .from("auction_lots")
    .select("id, reserve_price")
    .eq("auction_id", auctionId)
    .eq("status", "live");

  for (const lot of liveLots ?? []) {
    const { data: topBid } = await supabase
      .from("auction_bids")
      .select("bidder_id, amount")
      .eq("lot_id", lot.id)
      .order("amount", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (topBid) {
      const reservePrice = lot.reserve_price ? Number(lot.reserve_price) : null;
      if (reservePrice !== null && topBid.amount < reservePrice) {
        await supabase
          .from("auction_lots")
          .update({
            status: "reserve_not_met",
            reserve_offer_bidder_id: topBid.bidder_id,
          })
          .eq("id", lot.id);
      } else {
        await supabase
          .from("auction_lots")
          .update({
            status: "sold",
            winner_id: topBid.bidder_id,
            winning_bid: topBid.amount,
          })
          .eq("id", lot.id);
      }
    } else {
      await supabase
        .from("auction_lots")
        .update({ status: "unsold" })
        .eq("id", lot.id);
    }
  }

  await supabase
    .from("auctions")
    .update({ status: "ended" })
    .eq("id", auctionId);

  revalidatePath(`/auctions/${auctionId}`);
  revalidatePath("/auctions");
  redirect(`/auctions/${auctionId}`);
}

export async function markLotPaymentReceived(lotId: string) {
  const { user } = await getCurrentProfile();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: lot } = await supabase
    .from("auction_lots")
    .select("auction_id, auctions(host_id)")
    .eq("id", lotId)
    .single();

  const auction = lot?.auctions as unknown as { host_id: string } | null;

  if (!lot || !auction || auction.host_id !== user.id) {
    redirect(`/auctions/${lot?.auction_id ?? ""}`);
  }

  revalidatePath(`/auctions/${lot.auction_id}`);
}

export async function reactivateAuction(auctionId: string) {
  const { user } = await getCurrentProfile();
  if (!user) redirect("/login");

  const supabase = await createClient();
  const { data: auction } = await supabase
    .from("auctions")
    .select("host_id, moderation_status")
    .eq("id", auctionId)
    .single();

  if (!auction || auction.host_id !== user.id || auction.moderation_status !== "paused") {
    redirect(`/auctions/${auctionId}`);
  }

  const { createAdminClient } = await import("@/lib/auth/admin");
  const admin = createAdminClient();
  await admin
    .from("auctions")
    .update({ moderation_status: "active", moderation_reason: null, moderated_at: null, moderated_by: null })
    .eq("id", auctionId);

  revalidatePath(`/auctions/${auctionId}`);
  revalidatePath("/auctions");
  redirect(`/auctions/${auctionId}`);
}
