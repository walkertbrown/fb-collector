export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type PostType =
  | "discussion"
  | "wants"
  | "showcase"
  | "for_sale"
  | "auction"
  | "waffle";

export type ListingKind = "sale" | "auction" | "waffle";

export type WaffleStatus = "draft" | "open" | "closed" | "drawn" | "cancelled";

export type WaffleSpotStatus =
  | "available"
  | "claimed"
  | "pending_payment"
  | "paid"
  | "amoe";

export type AuctionStatus =
  | "draft"
  | "scheduled"
  | "live"
  | "ended"
  | "cancelled";

export type AuctionCloseType = "hard" | "auto_extend";

export type AuctionLotStatus =
  | "pending"
  | "live"
  | "sold"
  | "unsold"
  | "cancelled"
  | "reserve_not_met";

export type SaleStatus = "active" | "pending_payment" | "sold" | "cancelled";

export type FlagStatus = "active" | "disputed" | "resolved" | "dismissed";

export type TransactionKind = "waffle" | "auction_lot" | "sale";

export type VerificationStatus =
  | "incomplete"
  | "pending"
  | "approved"
  | "rejected";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          display_name: string | null;
          bio: string | null;
          avatar_url: string | null;
          facebook_handle: string | null;
          instagram_handle: string | null;
          venmo_handle: string | null;
          paypal_handle: string | null;
          cashapp_handle: string | null;
          profile_complete: boolean;
          email: string | null;
          referred_by: string | null;
          verification_status: VerificationStatus;
          verified_at: string | null;
          rejection_reason: string | null;
          rejected_at: string | null;
          is_admin: boolean;
          token_balance: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          username: string;
          display_name?: string | null;
          bio?: string | null;
          avatar_url?: string | null;
          facebook_handle?: string | null;
          instagram_handle?: string | null;
          venmo_handle?: string | null;
          paypal_handle?: string | null;
          cashapp_handle?: string | null;
          profile_complete?: boolean;
          email?: string | null;
          referred_by?: string | null;
          verification_status?: VerificationStatus;
          verified_at?: string | null;
          rejection_reason?: string | null;
          rejected_at?: string | null;
          is_admin?: boolean;
          token_balance?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          username?: string;
          display_name?: string | null;
          bio?: string | null;
          avatar_url?: string | null;
          facebook_handle?: string | null;
          instagram_handle?: string | null;
          venmo_handle?: string | null;
          paypal_handle?: string | null;
          cashapp_handle?: string | null;
          profile_complete?: boolean;
          email?: string | null;
          referred_by?: string | null;
          verification_status?: VerificationStatus;
          verified_at?: string | null;
          rejection_reason?: string | null;
          rejected_at?: string | null;
          is_admin?: boolean;
          token_balance?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      board_posts: {
        Row: {
          id: string;
          author_id: string;
          post_type: PostType;
          title: string;
          body: string;
          linked_listing_kind: ListingKind | null;
          linked_listing_id: string | null;
          is_pinned: boolean;
          moderation_status: "active" | "paused" | "removed";
          moderation_reason: string | null;
          moderated_at: string | null;
          moderated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          author_id: string;
          post_type?: PostType;
          title: string;
          body?: string;
          linked_listing_kind?: ListingKind | null;
          linked_listing_id?: string | null;
          is_pinned?: boolean;
          moderation_status?: "active" | "paused" | "removed";
          moderation_reason?: string | null;
          moderated_at?: string | null;
          moderated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          author_id?: string;
          post_type?: PostType;
          title?: string;
          body?: string;
          linked_listing_kind?: ListingKind | null;
          linked_listing_id?: string | null;
          is_pinned?: boolean;
          moderation_status?: "active" | "paused" | "removed";
          moderation_reason?: string | null;
          moderated_at?: string | null;
          moderated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          sender_id: string;
          recipient_id: string;
          body: string | null;
          image_url: string | null;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          sender_id: string;
          recipient_id: string;
          body?: string | null;
          image_url?: string | null;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          sender_id?: string;
          recipient_id?: string;
          body?: string | null;
          image_url?: string | null;
          read_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      waffles: {
        Row: {
          id: string;
          host_id: string;
          title: string;
          description: string;
          image_url: string | null;
          donation_per_spot: number;
          total_spots: number;
          status: WaffleStatus;
          ends_at: string | null;
          amoe_enabled: boolean;
          amoe_instructions: string;
          draw_seed: string | null;
          draw_hash: string | null;
          winning_spot_id: string | null;
          drawn_at: string | null;
          category: string | null;
          moderation_status: "active" | "paused" | "removed";
          moderation_reason: string | null;
          moderated_at: string | null;
          moderated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          host_id: string;
          title: string;
          description?: string;
          image_url?: string | null;
          donation_per_spot: number;
          total_spots: number;
          status?: WaffleStatus;
          ends_at?: string | null;
          amoe_enabled?: boolean;
          amoe_instructions?: string;
          draw_seed?: string | null;
          draw_hash?: string | null;
          winning_spot_id?: string | null;
          drawn_at?: string | null;
          category?: string | null;
          moderation_status?: "active" | "paused" | "removed";
          moderation_reason?: string | null;
          moderated_at?: string | null;
          moderated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          host_id?: string;
          title?: string;
          description?: string;
          image_url?: string | null;
          donation_per_spot?: number;
          total_spots?: number;
          status?: WaffleStatus;
          ends_at?: string | null;
          amoe_enabled?: boolean;
          amoe_instructions?: string;
          draw_seed?: string | null;
          draw_hash?: string | null;
          winning_spot_id?: string | null;
          drawn_at?: string | null;
          category?: string | null;
          moderation_status?: "active" | "paused" | "removed";
          moderation_reason?: string | null;
          moderated_at?: string | null;
          moderated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      waffle_spots: {
        Row: {
          id: string;
          waffle_id: string;
          spot_number: number;
          claimant_id: string | null;
          status: WaffleSpotStatus;
          payment_reference: string | null;
          payment_proof_url: string | null;
          claimed_at: string | null;
          paid_at: string | null;
        };
        Insert: {
          id?: string;
          waffle_id: string;
          spot_number: number;
          claimant_id?: string | null;
          status?: WaffleSpotStatus;
          payment_reference?: string | null;
          payment_proof_url?: string | null;
          claimed_at?: string | null;
          paid_at?: string | null;
        };
        Update: {
          id?: string;
          waffle_id?: string;
          spot_number?: number;
          claimant_id?: string | null;
          status?: WaffleSpotStatus;
          payment_reference?: string | null;
          payment_proof_url?: string | null;
          claimed_at?: string | null;
          paid_at?: string | null;
        };
        Relationships: [];
      };
      auctions: {
        Row: {
          id: string;
          host_id: string;
          title: string;
          description: string;
          status: AuctionStatus;
          starts_at: string | null;
          ends_at: string | null;
          close_type: AuctionCloseType;
          extend_window_minutes: number;
          extend_by_minutes: number;
          payment_window_hours: number;
          host_fee_paid: boolean;
          category: string | null;
          moderation_status: "active" | "paused" | "removed";
          moderation_reason: string | null;
          moderated_at: string | null;
          moderated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          host_id: string;
          title: string;
          description?: string;
          status?: AuctionStatus;
          starts_at?: string | null;
          ends_at?: string | null;
          close_type?: AuctionCloseType;
          extend_window_minutes?: number;
          extend_by_minutes?: number;
          payment_window_hours?: number;
          host_fee_paid?: boolean;
          category?: string | null;
          moderation_status?: "active" | "paused" | "removed";
          moderation_reason?: string | null;
          moderated_at?: string | null;
          moderated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          host_id?: string;
          title?: string;
          description?: string;
          status?: AuctionStatus;
          starts_at?: string | null;
          ends_at?: string | null;
          close_type?: AuctionCloseType;
          extend_window_minutes?: number;
          extend_by_minutes?: number;
          payment_window_hours?: number;
          host_fee_paid?: boolean;
          category?: string | null;
          moderation_status?: "active" | "paused" | "removed";
          moderation_reason?: string | null;
          moderated_at?: string | null;
          moderated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      auction_lots: {
        Row: {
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
        };
        Insert: {
          id?: string;
          auction_id: string;
          lot_number: number;
          title: string;
          description?: string;
          image_url?: string | null;
          condition_notes?: string | null;
          grade?: string | null;
          cert_number?: string | null;
          has_signature?: boolean;
          signature_verified?: boolean;
          signature_auth_company?: string | null;
          signature_cert_number?: string | null;
          starting_bid?: number;
          current_bid?: number;
          reserve_price?: number | null;
          bid_increment?: number;
          winner_id?: string | null;
          winning_bid?: number | null;
          status?: AuctionLotStatus;
          reserve_offer_bidder_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          auction_id?: string;
          lot_number?: number;
          title?: string;
          description?: string;
          image_url?: string | null;
          condition_notes?: string | null;
          grade?: string | null;
          cert_number?: string | null;
          has_signature?: boolean;
          signature_verified?: boolean;
          signature_auth_company?: string | null;
          signature_cert_number?: string | null;
          starting_bid?: number;
          current_bid?: number;
          reserve_price?: number | null;
          bid_increment?: number;
          winner_id?: string | null;
          winning_bid?: number | null;
          status?: AuctionLotStatus;
          reserve_offer_bidder_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      auction_bids: {
        Row: {
          id: string;
          lot_id: string;
          bidder_id: string;
          amount: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          lot_id: string;
          bidder_id: string;
          amount: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          lot_id?: string;
          bidder_id?: string;
          amount?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      sales: {
        Row: {
          id: string;
          seller_id: string;
          title: string;
          description: string;
          image_url: string | null;
          price: number;
          condition_notes: string | null;
          grade: string | null;
          cert_number: string | null;
          has_signature: boolean;
          signature_verified: boolean;
          signature_auth_company: string | null;
          signature_cert_number: string | null;
          status: SaleStatus;
          buyer_id: string | null;
          payment_window_hours: number;
          sold_at: string | null;
          category: string | null;
          moderation_status: "active" | "paused" | "removed";
          moderation_reason: string | null;
          moderated_at: string | null;
          moderated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          seller_id: string;
          title: string;
          description?: string;
          image_url?: string | null;
          price: number;
          condition_notes?: string | null;
          grade?: string | null;
          cert_number?: string | null;
          has_signature?: boolean;
          signature_verified?: boolean;
          signature_auth_company?: string | null;
          signature_cert_number?: string | null;
          status?: SaleStatus;
          buyer_id?: string | null;
          payment_window_hours?: number;
          sold_at?: string | null;
          category?: string | null;
          moderation_status?: "active" | "paused" | "removed";
          moderation_reason?: string | null;
          moderated_at?: string | null;
          moderated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          seller_id?: string;
          title?: string;
          description?: string;
          image_url?: string | null;
          price?: number;
          condition_notes?: string | null;
          grade?: string | null;
          cert_number?: string | null;
          has_signature?: boolean;
          signature_verified?: boolean;
          signature_auth_company?: string | null;
          signature_cert_number?: string | null;
          status?: SaleStatus;
          buyer_id?: string | null;
          payment_window_hours?: number;
          sold_at?: string | null;
          category?: string | null;
          moderation_status?: "active" | "paused" | "removed";
          moderation_reason?: string | null;
          moderated_at?: string | null;
          moderated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      donations: {
        Row: {
          id: string;
          amount: number;
          donor_name: string | null;
          note: string | null;
          anonymous: boolean;
          email_message_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          amount: number;
          donor_name?: string | null;
          note?: string | null;
          anonymous?: boolean;
          email_message_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          amount?: number;
          donor_name?: string | null;
          note?: string | null;
          anonymous?: boolean;
          email_message_id?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      token_transactions: {
        Row: {
          id: string;
          user_id: string;
          amount: number;
          reason: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          amount: number;
          reason: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          amount?: number;
          reason?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      token_queue_state: {
        Row: { id: number; grants_issued: number };
        Insert: { id?: number; grants_issued?: number };
        Update: { id?: number; grants_issued?: number };
        Relationships: [];
      };
      flags: {
        Row: {
          id: string;
          flagged_user_id: string;
          flagger_id: string;
          transaction_kind: TransactionKind;
          transaction_id: string;
          reason: string;
          status: FlagStatus;
          payment_proof_url: string | null;
          dispute_notes: string | null;
          created_at: string;
          resolved_at: string | null;
        };
        Insert: {
          id?: string;
          flagged_user_id: string;
          flagger_id: string;
          transaction_kind: TransactionKind;
          transaction_id: string;
          reason: string;
          status?: FlagStatus;
          payment_proof_url?: string | null;
          dispute_notes?: string | null;
          created_at?: string;
          resolved_at?: string | null;
        };
        Update: {
          id?: string;
          flagged_user_id?: string;
          flagger_id?: string;
          transaction_kind?: TransactionKind;
          transaction_id?: string;
          reason?: string;
          status?: FlagStatus;
          payment_proof_url?: string | null;
          dispute_notes?: string | null;
          created_at?: string;
          resolved_at?: string | null;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      seed_waffle_spots: {
        Args: { p_waffle_id: string };
        Returns: undefined;
      };
      grant_tokens: {
        Args: { p_user_id: string; p_amount: number; p_reason: string };
        Returns: undefined;
      };
    };
    Enums: {
      post_type: PostType;
      listing_kind: ListingKind;
      waffle_status: WaffleStatus;
      waffle_spot_status: WaffleSpotStatus;
      auction_status: AuctionStatus;
      auction_close_type: AuctionCloseType;
      auction_lot_status: AuctionLotStatus;
      sale_status: SaleStatus;
      flag_status: FlagStatus;
      transaction_kind: TransactionKind;
      verification_status: VerificationStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type BoardPost = Database["public"]["Tables"]["board_posts"]["Row"];
export type Message = Database["public"]["Tables"]["messages"]["Row"];
export type Waffle = Database["public"]["Tables"]["waffles"]["Row"];
export type Auction = Database["public"]["Tables"]["auctions"]["Row"];
export type Sale = Database["public"]["Tables"]["sales"]["Row"];
export type Flag = Database["public"]["Tables"]["flags"]["Row"];
export type Donation = Database["public"]["Tables"]["donations"]["Row"];
export type TokenTransaction = Database["public"]["Tables"]["token_transactions"]["Row"];
