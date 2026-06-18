import type { PostType } from "@/types/database";

export const POST_TYPE_LABELS: Record<PostType, string> = {
  discussion: "Discussion",
  wants: "Wants / ISO",
  showcase: "Showcase",
  for_sale: "For Sale",
  auction: "Auction",
  waffle: "Waffle",
};

export const POST_TYPE_DESCRIPTIONS: Record<PostType, string> = {
  discussion: "General chat, questions, or community talk.",
  wants: "Post what you are looking for.",
  showcase: "Show off a pickup or part of your collection.",
  for_sale: "Advertise a fixed-price item for sale.",
  auction: "Promote an auction you are running.",
  waffle: "Promote a waffle or taco giveaway.",
};

export const BOARD_FILTERS: Array<{ value: PostType | "all"; label: string }> = [
  { value: "all", label: "All" },
  { value: "discussion", label: "Discussion" },
  { value: "wants", label: "Wants" },
  { value: "showcase", label: "Showcase" },
  { value: "for_sale", label: "For Sale" },
  { value: "auction", label: "Auctions" },
  { value: "waffle", label: "Waffles" },
];

export const LISTING_POST_TYPES: PostType[] = [
  "for_sale",
  "auction",
  "waffle",
];

export function isListingPostType(type: PostType) {
  return LISTING_POST_TYPES.includes(type);
}

export function formatPostDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}
