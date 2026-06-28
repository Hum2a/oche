/**
 * Proves the RLS backstop: as the least-privileged `oche_app` role, owner A's principal
 * cannot see owner B's rows — even with a deliberately unscoped query.
 * Requires DATABASE_URL pointing at a migrated + seeded test branch, connected as oche_app.
 * Run via `npm run test:rls`.
 */
import { sessions } from '@oche/db';
import { sql } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';
import { createDb, withPrincipal } from '@oche/db';

const OWNER_A = '11111111-1111-1111-1111-111111111111';
const OWNER_B = '22222222-2222-2222-2222-222222222222';

const url = process.env.DATABASE_URL_APP_ROLE ?? process.env.DATABASE_URL!;
const db = createDb(url);

describe('RLS isolation', () => {
  it('A sees only A-owned sessions', async () => {
    const rows = await withPrincipal(db, OWNER_A, (tx) => tx.select().from(sessions));
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.ownerId === OWNER_A)).toBe(true);
  });

  it('A cannot read B-owned rows even with an unscoped select', async () => {
    const rows = await withPrincipal(db, OWNER_A, (tx) =>
      tx.execute(sql`select * from sessions where owner_id = ${OWNER_B}`),
    );
    expect(rows.length).toBe(0); // RLS filters them out regardless of the WHERE
  });

  it('A cannot update B-owned rows', async () => {
    const res = await withPrincipal(db, OWNER_A, (tx) =>
      tx.execute(sql`update sessions set title = 'hacked' where owner_id = ${OWNER_B}`),
    );
    expect(res.count ?? 0).toBe(0);
  });
});

afterAll(async () => {
  /* postgres-js pool closes with the process */
});
