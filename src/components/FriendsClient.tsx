"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Friend = { id: string; username: string; displayName: string };

export default function FriendsClient() {
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [friends, setFriends] = useState<Friend[] | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const res = await fetch("/api/friends");
    const data = await res.json();
    setInviteCode(data.inviteCode);
    setFriends(data.friends);
  }

  useEffect(() => {
    load();
  }, []);

  async function addFriend() {
    setError(null);
    setNotice(null);
    setBusy(true);
    const res = await fetch("/api/friends", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Couldn't add that friend.");
      return;
    }
    setCode("");
    setNotice(`You're now friends with ${data.friend.displayName}.`);
    load();
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-card border border-border bg-surface p-4">
        <h2 className="mb-1 text-sm font-semibold">Your invite code</h2>
        <p className="mb-3 text-xs text-subtext">Share this with a friend so they can add you.</p>
        <p className="w-fit rounded-lg bg-surface2 px-3 py-2 font-mono text-lg tracking-widest">
          {inviteCode ?? "…"}
        </p>
      </section>

      <section className="rounded-card border border-border bg-surface p-4">
        <h2 className="mb-2 text-sm font-semibold">Add a friend</h2>
        <div className="flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Enter their code"
            className="flex-1 rounded-lg border border-border bg-surface2 px-3 py-2 text-sm font-mono tracking-widest outline-none focus:border-accent"
          />
          <button
            disabled={busy || !code.trim()}
            onClick={addFriend}
            className="rounded-lg bg-accent px-3 py-2 text-sm font-medium text-white disabled:opacity-40"
          >
            Add
          </button>
        </div>
        {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
        {notice && <p className="mt-2 text-xs text-good">{notice}</p>}
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Your friends</h2>
        {!friends ? (
          <p className="text-sm text-subtext">Loading…</p>
        ) : friends.length === 0 ? (
          <p className="text-sm text-subtext">No friends yet — add one above.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {friends.map((f) => (
              <Link
                key={f.id}
                href={`/profile/${f.username}`}
                className="rounded-xl border border-border bg-surface2 px-3 py-2 text-sm hover:border-accent"
              >
                {f.displayName}{" "}
                <span className="text-xs text-subtext">@{f.username}</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
