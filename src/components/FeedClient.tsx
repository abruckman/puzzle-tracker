"use client";

import { useCallback, useEffect, useState } from "react";
import type { Card } from "./types";
import PuzzleCard from "./PuzzleCard";
import AddPuzzleModal from "./AddPuzzleModal";

export default function FeedClient() {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [reorganizing, setReorganizing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/feed");
    if (!res.ok) return;
    const data = await res.json();
    setCards(data.cards);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function move(index: number, dir: -1 | 1) {
    if (!cards) return;
    const next = [...cards];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setCards(next);
    fetch("/api/user-puzzles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order: next.map((c) => c.userPuzzleId) }),
    });
  }

  async function remove(userPuzzleId: string) {
    if (!cards) return;
    setCards(cards.filter((c) => c.userPuzzleId !== userPuzzleId));
    await fetch(`/api/user-puzzles/${userPuzzleId}`, { method: "DELETE" });
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold">Today</h1>
        <button
          onClick={() => setReorganizing((v) => !v)}
          className={`flex h-8 w-8 items-center justify-center rounded-full border text-sm ${
            reorganizing ? "border-accent bg-accent/20 text-accent" : "border-border text-subtext"
          }`}
          title="Reorganize"
          aria-label="Reorganize"
        >
          ⚙
        </button>
      </div>

      {reorganizing && (
        <p className="mb-3 text-xs text-subtext">
          Reorganizing — use the arrows to reorder, or remove a puzzle from your feed.
        </p>
      )}

      {!cards ? (
        <p className="text-sm text-subtext">Loading…</p>
      ) : cards.length === 0 ? (
        <p className="text-sm text-subtext">No puzzles yet — tap + to add one.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {cards.map((card, i) => (
            <PuzzleCard
              key={card.userPuzzleId}
              card={card}
              reorganizing={reorganizing}
              isFirst={i === 0}
              isLast={i === cards.length - 1}
              onMove={(dir) => move(i, dir)}
              onRemove={() => remove(card.userPuzzleId)}
              onChanged={load}
            />
          ))}
        </div>
      )}

      <button
        onClick={() => setShowAdd(true)}
        className="fixed bottom-6 left-1/2 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full bg-accent text-2xl text-white shadow-lg shadow-black/40 hover:brightness-110"
        aria-label="Add puzzle"
      >
        +
      </button>

      {showAdd && (
        <AddPuzzleModal
          onClose={() => setShowAdd(false)}
          onAdded={() => {
            setShowAdd(false);
            load();
          }}
        />
      )}
    </div>
  );
}
