"use client";

import { useActionState } from "react";

import { createBoardPost, type BoardActionState } from "@/app/actions/board";
import { POST_TYPE_LABELS } from "@/lib/board/constants";
import {
  FormError,
  FormField,
  SubmitButton,
  TextAreaField,
} from "@/components/ui/form-field";
import type { PostType } from "@/types/database";

const initialState: BoardActionState = {};

const postTypes: PostType[] = [
  "discussion",
  "wants",
  "showcase",
  "for_sale",
  "auction",
  "waffle",
];

export function CreatePostForm() {
  const [state, formAction, pending] = useActionState(
    createBoardPost,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-5">
      <div className="space-y-2">
        <label htmlFor="post_type" className="block text-sm font-medium text-stone-800">
          Post type
        </label>
        <select
          id="post_type"
          name="post_type"
          defaultValue="discussion"
          className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm text-stone-900 outline-none transition focus:border-stone-500 focus:ring-2 focus:ring-stone-200"
        >
          {postTypes.map((type) => (
            <option key={type} value={type}>
              {POST_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
        <p className="text-sm text-stone-500">
          Use For Sale, Auction, or Waffle to advertise listings. Linked listing
          pages will attach automatically once those features ship.
        </p>
      </div>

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
