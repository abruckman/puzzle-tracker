import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession, sessionCookieOptions, SESSION_COOKIE } from "@/lib/auth";
import { randomCode } from "@/lib/slug";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const username = String(body?.username ?? "").trim().toLowerCase();
  const displayName = String(body?.displayName ?? "").trim();
  const password = String(body?.password ?? "");

  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    return NextResponse.json(
      { error: "Username must be 3-20 characters: letters, numbers, underscore." },
      { status: 400 }
    );
  }
  if (!displayName) {
    return NextResponse.json({ error: "Display name is required." }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters." },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    return NextResponse.json({ error: "That username is taken." }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  let inviteCode = randomCode();
  for (let i = 0; i < 5; i++) {
    const clash = await prisma.user.findUnique({ where: { inviteCode } });
    if (!clash) break;
    inviteCode = randomCode();
  }

  const user = await prisma.user.create({
    data: { username, displayName, passwordHash, inviteCode },
  });

  const { token, expiresAt } = await createSession(user.id);
  const res = NextResponse.json({
    user: { id: user.id, username: user.username, displayName: user.displayName },
  });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(expiresAt));
  return res;
}
