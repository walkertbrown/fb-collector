"use client";

import Link from "next/link";
import { useState, useActionState } from "react";

import { createBoardPost, type BoardActionState } from "@/app/actions/board";
import { POST_TYPE_LABELS } from "@/lib/board/constants";
import {
  FormError,
  FormField,
  SubmitButton,
  TextAreaField,
} from "@/components/ui/form-field";
import type { PostType } from "@/types/database";

export type ListingOption = {
  id: string;
  title: string;
};

export type ActiveListings = {
  sales: ListingOption[];
  auctions: ListingOption[];
  waffles: ListingOption[];
};

export type PostPreselect = {
  postType: PostType;
  listingId: string;
};

interface CreatePostFormProps {
  activeListings?: ActiveListings;
  preselect?: PostPreselect;
}

const initialState: BoardActionState = {};

const postTypes: PostType[] = [
  "discussion",
  "wants",
  "showcase",
  "for_sale",
  "auction",
  "waffle",
];

const listingPostTypes = new Set<PostType>(["for_sale", "auction", "waffle"]);

function getListingsForType(
  postType: PostType,
  activeListings: ActiveListings,
): ListingOption[] {
  if (postType === "for_sale") return activeListings.sales;
  if (postType === "auction") return activeListings.auctions;
  if (postType === "waffle") return activeListings.waffles;
  return [];
}

function getCreateLinkForType(postType: PostType): string {
  if (postType === "for_sale") return "/sales/new";
  if (postType === "auction") return "/auctions/new";
  if (postType === "waffle") return "/waffles/new";
  return "#";
}

function getTypeLabelPlural(postType: PostType): string {
  if (postType === "for_sale") return "sales";
  if (postType === "auction") return "auctions";
  if (postType === "waffle") return "waffles";
  return "listings";
}

export function CreatePostForm({ activeListings, preselect }: CreatePostFormProps) {
  const [state, formAction, pending] = useActionState(
    createBoardPost,
    initialState,
  );
  const [postType, setPostType] = useState<PostType>(preselect?.postType ?? "discussion");

  const isListingType = listingPostTypes.has(postType);
  const listings = activeListings ? getListingsForType(postType, activeListings) : [];

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-2">
        <label htmlFor="post_type" className="block text-sm font-medium text-stone-800">
          Post type
        </label>
        <select
          id="post_type"
          name="post_type"
          defaultValue={preselect?.postType ?? "discussion"}
          onChange={(e) => setPostType(e.target.value as PostType)}
          className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm text-stone-900 outline-none transition focus:border-stone-500 focus:ring-2 focus:ring-stone-200"
        >
          {postTypes.map((type) => (
            <option key={type} value={type}>
              {POST_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </div>

      {isListingType && activeListings ? (
        <div className="space-y-2">
          <label htmlFor="linked_listing_id" className="block text-sm font-medium text-stone-800">
            Link to listing{" "}
            <span className="font-normal text-stone-500">(optional)</span>
          </label>
          {listings.length > 0 ? (
            <select
              id="linked_listing_id"
              name="linked_listing_id"
              defaultValue={preselect?.listingId ?? ""}
              className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm text-stone-900 outline-none transition focus:border-stone-500 focus:ring-2 focus:ring-stone-200"
            >
              <option value="">No linked listing</option>
              {listings.map((listing) => (
                <option key={listing.id} value={listing.id}>
                  {listing.title}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-sm text-stone-500">
              You have no active {getTypeLabelPlural(postType)} to link.{" "}
              <Link
                href={getCreateLinkForType(postType)}
                className="font-medium text-stone-800 underline"
              >
                Create one
              </Link>
            </p>
          )}
        </div>
      ) : (
        <input type="hidden" name="linked_listing_id" value="" />
      )}

      <FormField
        id="title"
        name="title"
        label="Title"
        required
        placeholder="What is this post about?"
        helpText="Keep it short and specific."
      />

      <TextAreaField
        id="body"
        name="body"
        label="Body"
        placeholder="Add details, price, payment method, or what you are looking for."
        helpText="For sale posts: include price, condition, and how to pay."
      />

      <FormError message={state.error} />
      <SubmitButton
        label="Post to board"
        pending={pending}
        pendingLabel="Posting..."
      />
    </form>
  );
}
