import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import Nav from "@/components/Nav";
import FeedClient from "@/components/FeedClient";

export default async function FeedPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div>
      <Nav username={user.username} />
      <main className="mx-auto max-w-lg px-4 pb-32 pt-4">
        <FeedClient />
      </main>
    </div>
  );
}
