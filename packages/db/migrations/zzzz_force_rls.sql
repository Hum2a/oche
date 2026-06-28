-- Run AFTER drizzle-kit migrate. Enforces FORCE ROW LEVEL SECURITY and least-privilege grants.
-- (drizzle-kit emits ENABLE RLS via the policies; FORCE must be applied explicitly.)

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'oche_app') THEN
    CREATE ROLE oche_app NOBYPASSRLS NOLOGIN;
  END IF;
END$$;

ALTER TABLE sessions     FORCE ROW LEVEL SECURITY;
ALTER TABLE players      FORCE ROW LEVEL SECURITY;
ALTER TABLE score_events FORCE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO oche_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO oche_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO oche_app;

-- The app role must never bypass RLS (attribute is set at CREATE; re-assert after drizzle role sync):
ALTER ROLE oche_app NOBYPASSRLS;
