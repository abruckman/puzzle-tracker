"use client";

import { useEffect, useState } from "react";
import type { CatalogPuzzle } from "./types";

export default function AddPuzzleModal({
  onClose,
  onAdded,
}: {
  onClose: () => void;
  onAdded: () => void;
}) {
  const [catalog, setCatalog] = useState<CatalogPuzzle[] | null>(null);
  const [showCustom, setShowCustom] = useState(false);
  const [showVerify, setShowVerify] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    name: "",
    url: "",
    emoji: "🧩",
    color: "#5b8def",
    regex: "",
    numberGroup: "",
    epochDate: "",
    epochNumber: "",
    dateGroup: "",
    dateFormat: "YYYY-MM-DD",
    scoreGroup: "",
    maxScore: "",
    failToken: "",
  });

  useEffect(() => {
    fetch("/api/puzzles")
      .then((r) => r.json())
      .then((d) => setCatalog(d.puzzles ?? []));
  }, []);

  async function addExisting(puzzleId: string) {
    setBusy(true);
    await fetch("/api/user-puzzles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ puzzleId }),
    });
    setBusy(false);
    onAdded();
  }

  async function createCustom() {
    setError(null);
    setBusy(true);
    const res = await fetch("/api/puzzles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Couldn't create that puzzle.");
      return;
    }
    onAdded();
  }

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/60 sm:items-center" onClick={onClose}>
      <div
        className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-card border border-border bg-surface p-4 sm:rounded-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold">Add a puzzle</h2>
          <button onClick={onClose} className="text-subtext">
            ✕
          </button>
        </div>

        {!catalog ? (
          <p className="text-sm text-subtext">Loading…</p>
        ) : (
          <div className="flex flex-col gap-2">
            {catalog
              .filter((p) => !p.added)
              .map((p) => (
                <button
                  key={p.id}
                  disabled={busy}
                  onClick={() => addExisting(p.id)}
                  className="flex items-center gap-3 rounded-xl border border-border bg-surface2 px-3 py-2 text-left hover:border-accent"
                >
                  <span className="text-xl">{p.emoji}</span>
                  <span className="flex-1 text-sm">{p.name}</span>
                  <span className="text-xs text-subtext">+ Add</span>
                </button>
              ))}
            {catalog.filter((p) => !p.added).length === 0 && (
              <p className="text-sm text-subtext">You've already added everything in the catalog.</p>
            )}
          </div>
        )}

        <button
          onClick={() => setShowCustom((v) => !v)}
          className="mt-4 text-sm text-accent"
        >
          {showCustom ? "Hide" : "+ Create a new puzzle"}
        </button>

        {showCustom && (
          <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
            <div className="flex gap-2">
              <input
                className="w-14 rounded-lg border border-border bg-surface2 px-2 py-2 text-center text-lg"
                value={form.emoji}
                maxLength={4}
                onChange={(e) => setForm({ ...form, emoji: e.target.value })}
              />
              <input
                className="flex-1 rounded-lg border border-border bg-surface2 px-3 py-2 text-sm"
                placeholder="Puzzle name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <input
              className="rounded-lg border border-border bg-surface2 px-3 py-2 text-sm"
              placeholder="https://link-to-the-puzzle.com"
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
            />

            <button onClick={() => setShowVerify((v) => !v)} className="self-start text-xs text-subtext underline">
              {showVerify ? "Hide verification options" : "Add day verification (optional, advanced)"}
            </button>

            {showVerify && (
              <div className="flex flex-col gap-2 rounded-lg border border-border bg-surface2 p-3">
                <p className="text-[11px] text-subtext">
                  Regex with named groups, run against the pasted text. Use a <code>num</code>-style group
                  plus an epoch date/number to confirm today's puzzle number, or a date group instead.
                </p>
                <input
                  className="rounded-lg border border-border bg-surface px-2 py-1.5 text-xs font-mono"
                  placeholder="Regex, e.g. Wordle\s+(?<num>[\d,]+)\s+(?<score>[1-6X])/6"
                  value={form.regex}
                  onChange={(e) => setForm({ ...form, regex: e.target.value })}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    className="rounded-lg border border-border bg-surface px-2 py-1.5 text-xs"
                    placeholder="number group name"
                    value={form.numberGroup}
                    onChange={(e) => setForm({ ...form, numberGroup: e.target.value })}
                  />
                  <input
                    className="rounded-lg border border-border bg-surface px-2 py-1.5 text-xs"
                    placeholder="epoch date YYYY-MM-DD"
                    value={form.epochDate}
                    onChange={(e) => setForm({ ...form, epochDate: e.target.value })}
                  />
                  <input
                    className="rounded-lg border border-border bg-surface px-2 py-1.5 text-xs"
                    placeholder="epoch number (usually 1)"
                    value={form.epochNumber}
                    onChange={(e) => setForm({ ...form, epochNumber: e.target.value })}
                  />
                  <input
                    className="rounded-lg border border-border bg-surface px-2 py-1.5 text-xs"
                    placeholder="score group name"
                    value={form.scoreGroup}
                    onChange={(e) => setForm({ ...form, scoreGroup: e.target.value })}
                  />
                  <input
                    className="rounded-lg border border-border bg-surface px-2 py-1.5 text-xs"
                    placeholder="max score (e.g. 6)"
                    value={form.maxScore}
                    onChange={(e) => setForm({ ...form, maxScore: e.target.value })}
                  />
                  <input
                    className="rounded-lg border border-border bg-surface px-2 py-1.5 text-xs"
                    placeholder="fail token (e.g. X)"
                    value={form.failToken}
                    onChange={(e) => setForm({ ...form, failToken: e.target.value })}
                  />
                </div>
              </div>
            )}

            {error && <p className="text-xs text-red-400">{error}</p>}
            <button
              disabled={busy || !form.name || !form.url}
              onClick={createCustom}
              className="self-start rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-white disabled:opacity-40"
            >
              {busy ? "Adding…" : "Add puzzle"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
