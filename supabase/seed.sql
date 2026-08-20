-- ============================================
-- Local development seed
-- ============================================
-- The schema migration (001_initial_schema.sql) is written to be executed in
-- the hosted Supabase SQL Editor, where Supabase automatically applies default
-- privileges that GRANT table access to the `anon`, `authenticated`, and
-- `service_role` roles used by PostgREST/Supabase Auth.
--
-- On a fresh local `supabase start`, migrations run as the `postgres` role, so
-- those default-privilege grants are NOT applied and every PostgREST request
-- fails with "permission denied for table ...". Row Level Security policies are
-- still defined in the migration and remain the source of truth for row access;
-- these GRANTs only expose the tables to the API roles (RLS then filters rows).
--
-- This file runs ONLY for local development (Supabase CLI seed on reset/start)
-- and is never executed against a hosted project.

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON FUNCTIONS TO anon, authenticated, service_role;
