# Puzzle Tracker

A tracker for daily puzzles and games (Wordle, Krillion, MapTap, etc.): link out to
each day's puzzle, log your result, and compare with friends via emoji reactions
and comments.

- **Stack:** Next.js (App Router) + TypeScript + Tailwind, Prisma over Postgres,
  cookie-session auth (bcrypt + random tokens — no third-party auth provider).
- **Live site:** https://puzzle-tracker-lilac.vercel.app (deploys automatically
  from `main`, backed by a Neon Postgres branch).

## Running fully locally

This uses a native Postgres install on your own machine, so local dev never
touches the shared Neon database — no internet connection or Neon account
required.

### 1. Install PostgreSQL and create a database

Install PostgreSQL 17 (e.g. via [winget](https://winget.run/) on Windows:
`winget install --id PostgreSQL.PostgreSQL.17`, or your OS's package manager
elsewhere). Note the superuser password you set during install (the Windows
installer defaults it to `postgres` if run unattended via winget).

Then create a database for this project:

```powershell
psql -h localhost -U postgres -c "CREATE DATABASE puzzletracker;"
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and point both variables at your local server
(no connection pooling needed locally, so they're identical):

```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/puzzletracker"
DIRECT_URL="postgresql://postgres:postgres@localhost:5432/puzzletracker"
```

Adjust the username/password/port to match your install if different.

### 3. Install dependencies and set up the database

```powershell
npm install
npm run db:push
npm run db:seed
```

`db:push` creates the schema; `db:seed` loads the puzzle catalog (Wordle,
Connections, Krillion, MapTap, Pinpoint SF, Tradle, etc.) so there's something
to add to your feed.

### 4. Run the dev server

```powershell
npm run dev
```

Open http://localhost:3000, sign up for an account, and start adding puzzles.
There are no seeded user accounts — sign up fresh each time you reset the
database.

### Resetting local data

To wipe everything and start over:

```powershell
psql -h localhost -U postgres -c "DROP DATABASE puzzletracker;"
```

Then repeat steps 1 (just the `CREATE DATABASE` part) and 3 above.

## Other scripts

- `npm run build` / `npm run start` — production build and run.
- `npm run lint` — ESLint.
- `npx prisma studio` — browse/edit the database contents in a GUI (point your
  `.env` at whichever database you want to inspect first).

## Notes

- The Prisma schema targets Postgres only (no SQLite fallback). `DIRECT_URL` is
  only needed as a separate value when connecting through a pooler (e.g. Neon
  in production) — for local Postgres, pointing it at the same URL as
  `DATABASE_URL` is correct.
- `.env` is gitignored; never commit real connection strings or secrets.
