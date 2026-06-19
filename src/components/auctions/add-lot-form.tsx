"use client";

import { useActionState, useState } from "react";

import { addLot, type AuctionActionState } from "@/app/actions/auctions";
import {
  FormError,
  FormField,
  SubmitButton,
  TextAreaField,
} from "@/components/ui/form-field";
import { ImageUpload } from "@/components/ui/image-upload";

const initialState: AuctionActionState = {};

export function AddLotForm({
  auctionId,
  userId,
}: {
  auctionId: string;
  userId: string;
}) {
  const [state, formAction, pending] = useActionState(addLot, initialState);
  const [hasSignature, setHasSignature] = useState(false);
  const [signatureVerified, setSignatureVerified] = useState(false);
  const [uploading, setUploading] = useState(false);

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="auction_id" value={auctionId} />

      <FormField
        id="title"
        name="title"
        label="Lot title"
        required
        placeholder="What is this lot?"
        helpText="3–120 characters."
      />

      <TextAreaField
        id="description"
        name="description"
        label="Description"
        placeholder="Describe the item in detail."
      />

      <ImageUpload
        name="image_url"
        userId={userId}
        label="Lot photo (optional)"
        onUploadingChange={setUploading}
      />

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <FormField
          id="grade"
          name="grade"
          label="Grade (optional)"
          placeholder="e.g. CGC 9.8"
        />
        <FormField
          id="cert_number"
          name="cert_number"
          label="Cert number (optional)"
          placeholder="Grading cert number"
        />
      </div>

      <TextAreaField
        id="condition_notes"
        name="condition_notes"
        label="Condition notes (optional)"
        placeholder="Note any flaws, restoration, or details about condition."
      />

      <div className="space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-4">
        <div className="flex items-center gap-3">
          <input
            id="has_signature"
            name="has_signature"
            type="checkbox"
            value="true"
            checked={hasSignature}
            onChange={(e) => {
              setHasSignature(e.target.checked);
              if (!e.target.checked) {
                setSignatureVerified(false);
              }
            }}
            className="h-4 w-4 rounded border-stone-300 text-stone-900"
          />
          <label htmlFor="has_signature" className="text-sm text-stone-700">
            This lot is signed
          </label>
        </div>

        {hasSignature ? (
          <div className="space-y-4 border-t border-stone-200 pt-4">
            <div className="flex items-center gap-3">
              <input
                id="signature_verified"
                name="signature_verified"
                type="checkbox"
                value="true"
                checked={signatureVerified}
                onChange={(e) => setSignatureVerified(e.target.checked)}
                className="h-4 w-4 rounded border-stone-300 text-stone-900"
              />
              <label
                htmlFor="signature_verified"
                className="text-sm text-stone-700"
              >
                Signature is authenticated/verified
              </label>
            </div>

            {signatureVerified ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <FormField
                  id="signature_auth_company"
                  name="signature_auth_company"
                  label="Authentication company"
                  required
                  placeholder="e.g. PSA/DNA, JSA, Beckett"
                  helpText="Required for verified signatures."
                />
                <FormField
                  id="signature_cert_number"
                  name="signature_cert_number"
                  label="Signature cert number"
                  required
                  placeholder="Authentication cert number"
                  helpText="Required for verified signatures."
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <FormField
          id="starting_bid"
          name="starting_bid"
          label="Starting bid ($)"
          type="number"
          defaultValue="1"
          helpText="Opening bid amount."
        />
        <FormField
          id="bid_increment"
          name="bid_increment"
          label="Bid increment ($)"
          type="number"
          defaultValue="1"
          helpText="Minimum raise between bids."
        />
        <FormField
          id="reserve_price"
          name="reserve_price"
          label="Reserve price ($)"
          type="number"
          placeholder="Optional"
          helpText="Hidden from bidders."
        />
      </div>

      <FormError message={state.error} />
      <SubmitButton
        label="Add lot"
        pending={pending || uploading}
        pendingLabel={uploading ? "Uploading image..." : "Adding..."}
      />
    </form>
  );
}
