/**
 * Oche — Drizzle schema with Row-Level Security on EVERY table.
 *
 * Security model (take-home):
 *   - A least-privileged app role `oche_app` is used by the Worker. It is NOT a
 *     BYPASSRLS role, so policies always apply.
 *   - Each request opens a transaction and runs `select set_config('app.current_owner', <uuid>, true)`
 *     (transaction-scoped). Policies compare the row's owner to that GUC.
 *   - Tables are additionally FORCE'd (see migrations/zzzz_force_rls.sql) so even the
 *     table owner is subject to RLS.
 *
 * Production upgrade (documented, not wired here):
 *   - Replace the GUC with JWT auth: Neon `authenticatedRole` + `authUid(sessions.ownerId)`
 *     so `auth.user_id()` from the verified JWT drives access. See docs/RLS.md.
 */
import { sql } from 'drizzle-orm';
import { index, integer, pgPolicy, pgRole, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

/** Least-privileged application role. Created in migrations; never BYPASSRLS. */
export const ocheApp = pgRole('oche_app');

/** Transaction GUC holding the current principal (owner) id. */
const currentOwner = sql`current_setting('app.current_owner', true)::uuid`;

export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerId: uuid('owner_id').notNull(),
    status: text('status', { enum: ['active', 'completed'] })
      .notNull()
      .default('active'),
    title: text('title').notNull(),
    videoUrl: text('video_url'),
    videoPoster: text('video_poster'),
    hlsUrl: text('hls_url'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('sessions_owner_idx').on(t.ownerId),
    // RLS: an owner sees and mutates only their own sessions.
    pgPolicy('sessions_select', { for: 'select', to: ocheApp, using: sql`${t.ownerId} = ${currentOwner}` }),
    pgPolicy('sessions_insert', {
      for: 'insert',
      to: ocheApp,
      withCheck: sql`${t.ownerId} = ${currentOwner}`,
    }),
    pgPolicy('sessions_update', {
      for: 'update',
      to: ocheApp,
      using: sql`${t.ownerId} = ${currentOwner}`,
      withCheck: sql`${t.ownerId} = ${currentOwner}`,
    }),
    pgPolicy('sessions_delete', { for: 'delete', to: ocheApp, using: sql`${t.ownerId} = ${currentOwner}` }),
  ],
).enableRLS();

export const players = pgTable(
  'players',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => sessions.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    score: integer('score').notNull().default(0),
    photoUrl: text('photo_url'),
    position: integer('position').notNull().default(0),
  },
  (t) => {
    // Ownership flows through the parent session.
    const ownsParent = sql`exists (select 1 from sessions s where s.id = ${t.sessionId} and s.owner_id = ${currentOwner})`;
    return [
      index('players_session_idx').on(t.sessionId),
      pgPolicy('players_select', { for: 'select', to: ocheApp, using: ownsParent }),
      pgPolicy('players_insert', { for: 'insert', to: ocheApp, withCheck: ownsParent }),
      pgPolicy('players_update', { for: 'update', to: ocheApp, using: ownsParent, withCheck: ownsParent }),
      pgPolicy('players_delete', { for: 'delete', to: ocheApp, using: ownsParent }),
    ];
  },
).enableRLS();

export const scoreEvents = pgTable(
  'score_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    playerId: uuid('player_id')
      .notNull()
      .references(() => players.id, { onDelete: 'cascade' }),
    delta: integer('delta').notNull(),
    newScore: integer('new_score').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => {
    const ownsParent = sql`exists (
      select 1 from players p join sessions s on s.id = p.session_id
      where p.id = ${t.playerId} and s.owner_id = ${currentOwner})`;
    return [
      index('score_events_player_idx').on(t.playerId),
      pgPolicy('score_events_select', { for: 'select', to: ocheApp, using: ownsParent }),
      pgPolicy('score_events_insert', { for: 'insert', to: ocheApp, withCheck: ownsParent }),
      // No update/delete policy => score history is append-only by design.
    ];
  },
).enableRLS();

/** Hashed venue API keys — lookup via `app.api_key_hash` GUC (see resolveApiKeyOwner). */
export const apiKeys = pgTable(
  'api_keys',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerId: uuid('owner_id').notNull(),
    label: text('label').notNull(),
    keyHash: text('key_hash').notNull().unique(),
    keyPrefix: text('key_prefix').notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('api_keys_owner_idx').on(t.ownerId),
    pgPolicy('api_keys_select', {
      for: 'select',
      to: ocheApp,
      using: sql`${t.ownerId} = ${currentOwner} OR (${t.keyHash} = current_setting('app.api_key_hash', true) AND ${t.revokedAt} IS NULL)`,
    }),
    pgPolicy('api_keys_insert', {
      for: 'insert',
      to: ocheApp,
      withCheck: sql`${t.ownerId} = ${currentOwner}`,
    }),
    pgPolicy('api_keys_update', {
      for: 'update',
      to: ocheApp,
      using: sql`${t.ownerId} = ${currentOwner}`,
      withCheck: sql`${t.ownerId} = ${currentOwner}`,
    }),
    pgPolicy('api_keys_delete', { for: 'delete', to: ocheApp, using: sql`${t.ownerId} = ${currentOwner}` }),
  ],
).enableRLS();

export const schema = { sessions, players, scoreEvents, apiKeys };
