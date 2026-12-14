"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const url = mode === "login" ? "/api/auth/login" : "/api/auth/signup";
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, displayName, password }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Something went wrong.");
      return;
    }
    router.push("/feed");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-card border border-border bg-surface p-6">
        <h1 className="mb-1 text-xl font-semibold">Daily Board</h1>
        <p className="mb-6 text-sm text-subtext">
          Track your daily puzzles. Compare with friends.
        </p>

        <div className="mb-5 flex gap-1 rounded-lg bg-surface2 p-1 text-sm">
          <button
            className={`flex-1 rounded-md py-1.5 transition ${
              mode === "login" ? "bg-accent text-white" : "text-subtext"
            }`}
            onClick={() => setMode("login")}
            type="button"
          >
            Log in
          </button>
          <button
            className={`flex-1 rounded-md py-1.5 transition ${
              mode === "signup" ? "bg-accent text-white" : "text-subtext"
            }`}
            onClick={() => setMode("signup")}
            type="button"
          >
            Sign up
          </button>
        </div>

        <form onSubmit={submit} className="flex flex-col gap-3">
          <input
            className="rounded-lg border border-border bg-surface2 px-3 py-2 text-sm outline-none focus:border-accent"
            placeholder="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
          />
          {mode === "signup" && (
            <input
              className="rounded-lg border border-border bg-surface2 px-3 py-2 text-sm outline-none focus:border-accent"
              placeholder="display name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />
          )}
          <input
            className="rounded-lg border border-border bg-surface2 px-3 py-2 text-sm outline-none focus:border-accent"
            placeholder="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
          />

          {error && <p className="text-sm text-red-400">{error}</p>}

          <button
            disabled={busy}
            className="mt-1 rounded-lg bg-accent py-2 text-sm font-medium text-white transition hover:brightness-110 disabled:opacity-50"
          >
            {busy ? "Working…" : mode === "login" ? "Log in" : "Create account"}
          </button>
        </form>
      </div>
    </div>
  );
}
