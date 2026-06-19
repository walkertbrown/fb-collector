"use client";

import { useEffect, useRef, useState, useTransition } from "react";

import { sendMessage, markThreadRead } from "@/app/actions/messages";
import { createClient } from "@/lib/supabase/client";
import type { ThreadMessage } from "@/lib/messages/queries";

interface ConversationProps {
  initialMessages: ThreadMessage[];
  currentUserId: string;
  otherUserId: string;
  otherUsername: string;
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function Conversation({
  initialMessages,
  currentUserId,
  otherUserId,
  otherUsername,
}: ConversationProps) {
  const [messages, setMessages] = useState<ThreadMessage[]>(initialMessages);
  const [body, setBody] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [pending, startTransition] = useTransition();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    markThreadRead(otherUserId);
  }, [otherUserId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`dm-${currentUserId}-${otherUserId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `recipient_id=eq.${currentUserId}`,
        },
        (payload) => {
          const msg = payload.new as ThreadMessage;
          if (msg.sender_id === otherUserId) {
            setMessages((prev) => {
              if (prev.some((m) => m.id === msg.id)) return prev;
              return [...prev, msg];
            });
            markThreadRead(otherUserId);
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUserId, otherUserId]);

  async function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be 5 MB or smaller.");
      return;
    }
    setUploading(true);
    setError(undefined);
    const path = `${currentUserId}/${Date.now()}-${file.name}`;
    const supabase = createClient();
    const { error: uploadError } = await supabase.storage
      .from("dm-images")
      .upload(path, file, { upsert: false });
    if (uploadError) {
      setError(uploadError.message);
      setUploading(false);
      return;
    }
    const { data } = supabase.storage.from("dm-images").getPublicUrl(path);
    setImageUrl(data.publicUrl);
    setUploading(false);
  }

  function handleSend() {
    const msgBody = body.trim();
    const msgImage = imageUrl;
    if (!msgBody && !msgImage) return;

    const optimisticId = `opt-${Date.now()}`;
    const optimistic: ThreadMessage = {
      id: optimisticId,
      sender_id: currentUserId,
      recipient_id: otherUserId,
      body: msgBody || null,
      image_url: msgImage || null,
      read_at: null,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimistic]);
    setBody("");
    setImageUrl("");
    setError(undefined);

    startTransition(async () => {
      const result = await sendMessage(otherUserId, msgBody, msgImage || undefined);
      if (result?.error) {
        setError(result.error);
        setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="min-h-[200px] space-y-3">
        {messages.length === 0 ? (
          <p className="text-sm text-stone-500">No messages yet. Say hello!</p>
        ) : null}
        {messages.map((msg) => {
          const isMine = msg.sender_id === currentUserId;
          return (
            <div
              key={msg.id}
              className={`flex flex-col gap-1 ${isMine ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                  isMine
                    ? "bg-stone-900 text-white"
                    : "bg-stone-100 text-stone-900"
                }`}
              >
                {msg.image_url ? (
                  <img
                    src={msg.image_url}
                    alt="attachment"
                    className="max-h-64 rounded-lg object-contain"
                  />
                ) : null}
                {msg.body ? (
                  <p className={msg.image_url ? "mt-2" : ""}>{msg.body}</p>
                ) : null}
              </div>
              <span className="text-xs text-stone-400">
                {formatTime(msg.created_at)}
              </span>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {imageUrl ? (
        <div className="relative inline-block self-start">
          <img
            src={imageUrl}
            alt="preview"
            className="max-h-32 rounded-lg object-contain"
          />
          <button
            type="button"
            onClick={() => setImageUrl("")}
            className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-stone-900 text-xs font-bold text-white hover:bg-stone-700"
          >
            ×
          </button>
        </div>
      ) : null}

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="flex items-end gap-2 border-t border-stone-100 pt-4">
        <label className="cursor-pointer rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-600 transition hover:border-stone-400 hover:bg-stone-50">
          {uploading ? "…" : "Photo"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={uploading || pending}
            onChange={handleImageSelect}
          />
        </label>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder={`Message @${otherUsername}…`}
          rows={1}
          className="flex-1 resize-none rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm text-stone-900 outline-none transition focus:border-stone-500 focus:ring-2 focus:ring-stone-200"
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={pending || uploading || (!body.trim() && !imageUrl)}
          className="rounded-full bg-stone-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Sending…" : "Send"}
        </button>
      </div>
    </div>
  );
}
