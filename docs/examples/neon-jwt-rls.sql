-- Example: Neon JWT RLS policies (NOT applied in take-home — reference for interview).
-- Requires Neon RLS enabled and JWT forwarded on the connection.
-- See docs/AUTH.md and docs/RLS.md.

-- Drizzle equivalent (packages/db/src/schema.ts):
--
-- import { crudPolicy, authenticatedRole, authUid } from 'drizzle-orm/neon';
-- crudPolicy({
--   role: authenticatedRole,
--   read: authUid(t.ownerId),
--   modify: authUid(t.ownerId),
-- });

-- Sessions: owner_id must match JWT subject
-- CREATE POLICY sessions_jwt_select ON sessions
--   FOR SELECT TO authenticated
--   USING (owner_id = auth.user_id()::uuid);

-- Players / score_events: ownership via parent session (same pattern as GUC policies)
