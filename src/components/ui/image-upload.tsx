"use client";

import { useRef, useState } from "react";

import { createClient } from "@/lib/supabase/client";

interface ImageUploadProps {
  name: string;
  userId: string;
  label: string;
  existingUrl?: string;
  onUploadingChange?: (uploading: boolean) => void;
}

type UploadState = "idle" | "uploading" | "done" | "error";

export function ImageUpload({
  name,
  userId,
  label,
  existingUrl,
  onUploadingChange,
}: ImageUploadProps) {
  const [state, setState] = useState<UploadState>(existingUrl ? "done" : "idle");
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(existingUrl);
  const [publicUrl, setPublicUrl] = useState<string>(existingUrl ?? "");
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("File must be 5 MB or smaller.");
      setState("error");
      return;
    }

    setErrorMessage(undefined);
    setState("uploading");
    onUploadingChange?.(true);

    const path = `${userId}/${Date.now()}-${file.name}`;

    try {
      const supabase = createClient();
      const { error } = await supabase.storage
        .from("listing-images")
        .upload(path, file, { upsert: false });

      if (error) {
        setErrorMessage(error.message);
        setState("error");
        onUploadingChange?.(false);
        return;
      }

      const { data } = supabase.storage
        .from("listing-images")
        .getPublicUrl(path);

      setPublicUrl(data.publicUrl);
      setPreviewUrl(data.publicUrl);
      setState("done");
      onUploadingChange?.(false);
    } catch {
      setErrorMessage("Upload failed. Please try again.");
      setState("error");
      onUploadingChange?.(false);
    }
  }

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-stone-800">{label}</label>

      <input type="hidden" name={name} value={publicUrl} />

      {previewUrl ? (
        <div className="overflow-hidden rounded-xl border border-stone-200">
          <img
            src={previewUrl}
            alt="Preview"
            className="max-h-64 w-full object-contain"
          />
        </div>
      ) : null}

      <div className="flex items-center gap-3">
        <label className="cursor-pointer rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm text-stone-700 transition hover:border-stone-400 hover:bg-stone-50">
          {state === "uploading"
            ? "Uploading..."
            : previewUrl
              ? "Replace image"
              : "Choose image"}
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={state === "uploading"}
            onChange={handleFileChange}
          />
        </label>

        {state === "uploading" ? (
          <span className="text-sm text-stone-500">Uploading…</span>
        ) : state === "done" ? (
          <span className="text-sm text-stone-500">Uploaded</span>
        ) : null}
      </div>

      {errorMessage ? (
        <p className="text-sm text-red-600">{errorMessage}</p>
      ) : null}

      <p className="text-sm text-stone-500">Images only. Max 5 MB.</p>
    </div>
  );
}
