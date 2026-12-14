"use client";

import { useState } from "react";
import type { Entry } from "./types";

const EMOJI_OPTIONS = ["👍", "🔥", "😂", "😮", "😢", "🎉", "💀", "👏"];

export default function ResultEntry({
  entry,
  onChanged,
}: {
  entry: Entry;
  onChanged: () => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [busy, setBusy] = useState(false);

  async function toggleEmoji(emoji: string) {
    setPickerOpen(false);
    await fetch(`/api/results/${entry.resultId}/reactions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emoji }),
    });
    onChanged();
  }

  async function postComment() {
    const text = commentText.trim();
    if (!text) return;
    setBusy(true);
    await fetch(`/api/results/${entry.resultId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    setCommentText("");
    setBusy(false);
    onChanged();
  }

  return (
    <div
      className={`rounded-xl border px-3 py-2 ${
        entry.isMe ? "border-accent/40 bg-accent/5" : "border-border bg-surface2"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">
          {entry.isMe ? "You" : entry.displayName}
        </span>
        <span
          className={`whitespace-pre-wrap text-right font-mono text-sm ${
            entry.success === false ? "text-red-400" : "text-good"
          }`}
        >
          {entry.display}
          {!entry.verified && entry.display && (
            <span className="ml-1 text-[10px] text-subtext" title="Couldn't verify this is today's puzzle">
              ⚠
            </span>
          )}
        </span>
      </div>

      {(entry.reactions.length > 0 || !entry.isMe) && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {entry.reactions.map((r) => (
            <button
              key={r.emoji}
              onClick={() => toggleEmoji(r.emoji)}
              className={`rounded-full border px-2 py-0.5 text-xs ${
                r.mine ? "border-accent bg-accent/20" : "border-border bg-surface"
              }`}
              title={r.usernames.join(", ")}
            >
              {r.emoji} {r.count}
            </button>
          ))}
          {!entry.isMe && (
            <div className="relative">
              <button
                onClick={() => setPickerOpen((v) => !v)}
                className="rounded-full border border-border bg-surface px-2 py-0.5 text-xs text-subtext"
              >
                + react
              </button>
              {pickerOpen && (
                <div className="absolute left-0 top-full z-10 mt-1 flex gap-1 rounded-lg border border-border bg-surface p-1.5 shadow-lg">
                  {EMOJI_OPTIONS.map((e) => (
                    <button
                      key={e}
                      onClick={() => toggleEmoji(e)}
                      className="rounded px-1 text-base hover:bg-surface2"
                    >
                      {e}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {entry.comments.length > 0 && (
        <div className="mt-2 flex flex-col gap-1 border-t border-border/60 pt-2">
          {entry.comments.map((c) => (
            <p key={c.id} className="text-xs text-subtext">
              <span className="font-medium text-text">{c.displayName}:</span> {c.text}
            </p>
          ))}
        </div>
      )}

      <div className="mt-2 flex gap-1.5">
        <input
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") postComment();
          }}
          placeholder="comment…"
          className="w-full rounded-lg border border-border bg-surface px-2 py-1 text-xs outline-none focus:border-accent"
        />
        <button
          disabled={busy || !commentText.trim()}
          onClick={postComment}
          className="rounded-lg bg-accent px-2.5 text-xs text-white disabled:opacity-40"
        >
          Send
        </button>
      </div>
    </div>
  );
}
