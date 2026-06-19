"use client";

import { useActionState, useState } from "react";

import { createSale, type SaleActionState } from "@/app/actions/sales";
import {
  FormError,
  FormField,
  SubmitButton,
  TextAreaField,
} from "@/components/ui/form-field";
import { ImageUpload } from "@/components/ui/image-upload";
import { CATEGORIES } from "@/lib/listings/categories";

const initialState: SaleActionState = {};

export function CreateSaleForm({ userId }: { userId: string }) {
  const [state, formAction, pending] = useActionState(createSale, initialState);
  const [hasSignature, setHasSignature] = useState(false);
  const [signatureVerified, setSignatureVerified] = useState(false);
  const [uploading, setUploading] = useState(false);

  return (
    <form action={formAction} className="space-y-5">
      <FormField
        id="title"
        name="title"
        label="Title"
        required
        placeholder="What are you selling?"
        helpText="3–120 characters."
      />

      <TextAreaField
        id="description"
        name="description"
        label="Description"
        placeholder="Describe the item — condition, provenance, any relevant details."
      />

      <ImageUpload
        name="image_url"
        userId={userId}
        label="Item photo (optional)"
        onUploadingChange={setUploading}
      />

      <div className="space-y-2">
        <label htmlFor="category" className="block text-sm font-medium text-stone-800">
          Category (optional)
        </label>
        <select
          id="category"
          name="category"
          defaultValue=""
          className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm text-stone-900 outline-none transition focus:border-stone-500 focus:ring-2 focus:ring-stone-200"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
      </div>

      <FormField
        id="price"
        name="price"
        label="Price ($)"
        type="number"
        required
        placeholder="0.00"
        helpText="Fixed asking price. Payment happens off-platform."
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
            This item is signed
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

      <FormField
        id="payment_window_hours"
        name="payment_window_hours"
        label="Payment window (hours)"
        type="number"
        defaultValue="48"
        helpText="How long the buyer has to pay after claiming. Default is 48 hours."
      />

      <FormError message={state.error} />
      <SubmitButton
        label="List item for sale"
        pending={pending || uploading}
        pendingLabel={uploading ? "Uploading image..." : "Listing..."}
      />
    </form>
  );
}
