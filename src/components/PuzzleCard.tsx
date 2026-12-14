"use client";

import { useState } from "react";
import type { Card } from "./types";
import ResultEntry from "./ResultEntry";

export default function PuzzleCard({
  card,
  reorganizing,
  isFirst,
  isLast,
  onMove,
  onRemove,
  onChanged,
}: {
  card: Card;
  reorganizing: boolean;
  isFirst: boolean;
  isLast: boolean;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
  onChanged: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmMsg, setConfirmMsg] = useState<string | null>(null);

  async function submit(force = false) {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/results", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ puzzleId: card.puzzle.id, rawText: text, force }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);

    if (res.status === 409 && data.needsConfirm) {
      setConfirmMsg(data.message);
      return;
    }
    if (!res.ok) {
      setError(data.error ?? "Couldn't save that.");
      return;
    }
    setConfirmMsg(null);
    setText("");
    onChanged();
  }

  return (
    <div className="rounded-card border border-border bg-surface">
      <div
        role={reorganizing ? undefined : "button"}
        tabIndex={reorganizing ? undefined : 0}
        onClick={() => !reorganizing && setExpanded((v) => !v)}
        onKeyDown={(e) => {
          if (!reorganizing && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            setExpanded((v) => !v);
          }
        }}
        className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left"
      >
        <span className="relative text-2xl leading-none">
          {card.puzzle.emoji}
          {card.completed && (
            <span className="absolute -left-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-good text-[10px] text-white ring-2 ring-surface">
              ✓
            </span>
          )}
        </span>
        <span className="flex-1">
          <span className="block text-sm font-medium">{card.puzzle.name}</span>
          <span className="block text-xs text-subtext">
            {card.completed ? "Completed today" : "Not done yet"}
          </span>
        </span>

        {reorganizing ? (
          <span className="flex gap-1">
            <IconBtn disabled={isFirst} onClick={() => onMove(-1)} label="Move up">
              ↑
            </IconBtn>
            <IconBtn disabled={isLast} onClick={() => onMove(1)} label="Move down">
              ↓
            </IconBtn>
            <IconBtn onClick={onRemove} label="Remove from feed" danger>
              ✕
            </IconBtn>
          </span>
        ) : (
          <span className="text-subtext">{expanded ? "▴" : "▾"}</span>
        )}
      </div>

      {expanded && !reorganizing && (
        <div className="border-t border-border px-4 py-3">
          {!card.completed ? (
            <div className="flex flex-col gap-2">
              <a
                href={card.puzzle.url}
                target="_blank"
                rel="noreferrer"
                className="self-start rounded-lg bg-surface2 px-3 py-1.5 text-xs font-medium text-accent hover:brightness-125"
              >
                Open {card.puzzle.name} ↗
              </a>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste your result here…"
                rows={3}
                className="rounded-lg border border-border bg-surface2 px-3 py-2 text-sm outline-none focus:border-accent"
              />
              {error && <p className="text-xs text-red-400">{error}</p>}
              {confirmMsg ? (
                <div className="flex flex-col gap-2 rounded-lg border border-yellow-600/40 bg-yellow-600/10 p-2">
                  <p className="text-xs text-yellow-300">{confirmMsg}</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => submit(true)}
                      disabled={busy}
                      className="rounded-lg bg-yellow-600 px-3 py-1 text-xs font-medium text-white"
                    >
                      Save anyway
                    </button>
                    <button
                      onClick={() => setConfirmMsg(null)}
                      className="rounded-lg border border-border px-3 py-1 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => submit(false)}
                  disabled={busy || !text.trim()}
                  className="self-start rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"
                >
                  {busy ? "Saving…" : "Submit result"}
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {card.entries.length === 0 ? (
                <p className="text-xs text-subtext">No results to show.</p>
              ) : (
                card.entries.map((entry) => (
                  <ResultEntry key={entry.resultId} entry={entry} onChanged={onChanged} />
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function IconBtn({
  children,
  onClick,
  disabled,
  label,
  danger,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  label: string;
  danger?: boolean;
}) {
  return (
    <button
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`flex h-7 w-7 items-center justify-center rounded-md border border-border text-xs disabled:opacity-30 ${
        danger ? "text-red-400" : "text-subtext"
      }`}
    >
      {children}
    </button>
  );
}
