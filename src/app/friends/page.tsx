import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import Nav from "@/components/Nav";
import FriendsClient from "@/components/FriendsClient";

export default async function FriendsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div>
      <Nav username={user.username} />
      <main className="mx-auto max-w-lg px-4 pb-16 pt-4">
        <FriendsClient />
      </main>
    </div>
  );
}
