<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Cursor Cloud specific instructions

Zoe (LifeOS) is a single **Next.js 16** web app that depends on **Supabase** (Auth +
Postgres) for all data and login. There is no separate backend service. Standard
commands live in `package.json` (`dev`, `build`, `start`, `lint`) and `README.md`.

The update script only refreshes npm dependencies. **Docker + the Supabase CLI are
already installed in the VM image**, but nothing is auto-started on boot (there is no
systemd). Before running or testing the app you must start these services yourself:

1. **Start the Docker daemon** (required by Supabase; not managed by systemd):
   - `sudo dockerd > /tmp/dockerd.log 2>&1 &` then `sudo chmod 666 /var/run/docker.sock`
   - The daemon is configured for `fuse-overlayfs` with `containerd-snapshotter=false`
     in `/etc/docker/daemon.json` (required for Docker 29 in this VM) and iptables is
     set to legacy. Do not change these or the daemon will fail to start.
2. **Start the local Supabase stack** from the repo root: `supabase start`
   (use `supabase db reset` to re-apply migrations + seed). The API is at
   `http://127.0.0.1:54321`, Studio at `http://127.0.0.1:54323`, and the email
   testbox (Mailpit) at `http://127.0.0.1:54324`.
3. **Create `.env.local`** (gitignored) so Next.js can reach local Supabase. The local
   dev keys are deterministic:
   ```
   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0
   ```
   If `supabase start` prints different keys, use the `ANON_KEY` it reports.
4. **Run the dev server**: `npm run dev` (http://localhost:3000). Email confirmations
   are disabled locally, so sign-up on `/signup` immediately creates a session and a
   `public.users` profile (via the `on_auth_user_created` trigger) and redirects to the
   dashboard.

Non-obvious gotchas discovered during setup:
- **Local grants**: `supabase/migrations/001_initial_schema.sql` is written for the
  hosted Supabase SQL Editor and never `GRANT`s table access to the `anon` /
  `authenticated` roles (hosted relies on default privileges). On a fresh local stack
  this makes every PostgREST call fail with `permission denied for table ...`.
  `supabase/seed.sql` adds those grants for local dev only (RLS still governs rows).
  If you add new tables, extend `seed.sql` or re-run `supabase db reset`.
- **Turbopack fails globally**: any single compile error (e.g. a bad import) makes
  *every* route return HTTP 500, not just the offending page. Check `npm run dev` logs.
- `lint` (`eslint`) runs but the repo has pre-existing lint errors/warnings unrelated
  to setup.
- The `.nvmrc` pins Node 20, but the app runs fine on the image's default Node 22
  (Next 16 supports Node >= 20.9).
