import Link from "next/link";
import LogoutButton from "./LogoutButton";

export default function Nav({ username }: { username: string }) {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-bg/90 backdrop-blur">
      <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
        <Link href="/feed" className="font-semibold">
          Daily Board
        </Link>
        <nav className="flex items-center gap-4 text-sm text-subtext">
          <Link href="/friends" className="hover:text-text">
            Friends
          </Link>
          <Link href={`/profile/${username}`} className="hover:text-text">
            Profile
          </Link>
          <LogoutButton />
        </nav>
      </div>
    </header>
  );
}
