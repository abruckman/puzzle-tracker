import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getProfileData } from "@/lib/profile";
import Nav from "@/components/Nav";

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const me = await getCurrentUser();
  if (!me) redirect("/login");
  const { username } = await params;

  const data = await getProfileData(me.id, username);

  return (
    <div>
      <Nav username={me.username} />
      <main className="mx-auto max-w-lg px-4 pb-16 pt-4">
        {"error" in data ? (
          <p className="text-sm text-subtext">{data.error}</p>
        ) : (
          <>
            <h1 className="mb-1 text-lg font-semibold">
              {data.user.isSelf ? "Your games" : `${data.user.displayName}'s games`}
            </h1>
            <p className="mb-5 text-xs text-subtext">@{data.user.username}</p>

            {data.games.length === 0 ? (
              <p className="text-sm text-subtext">No results logged yet.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {data.games.map((g) => (
                  <div
                    key={g.puzzle.id}
                    className="flex items-center gap-3 rounded-card border border-border bg-surface px-4 py-3"
                  >
                    <span className="text-2xl">{g.puzzle.emoji}</span>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{g.puzzle.name}</p>
                      <p className="text-xs text-subtext">
                        Completed {g.completions} time{g.completions === 1 ? "" : "s"}
                      </p>
                    </div>
                    {g.best && (
                      <div className="text-right">
                        <p className="whitespace-pre-wrap font-mono text-sm text-good">
                          {g.best.display}
                        </p>
                        <p className="text-[11px] text-subtext">
                          {g.best.ranked ? "best" : "latest"}
                          {g.best.ranked && g.best.times > 1 ? ` · x${g.best.times}` : ""}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
