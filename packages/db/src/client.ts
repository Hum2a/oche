/**
 * Oche - DB client + principal-scoped transaction helper.
 *
 * At runtime in the Worker, pass the Hyperdrive connection string.
 * For migrations/seed, pass a direct Neon URL.
 */
import { drizzle } from 'drizzle-orm/postgres-js';
import { sql } from 'drizzle-orm';
import postgres from 'postgres';
import { schema } from './schema.js';

export type Db = ReturnType<typeof createDb>;

export function createDb(connectionString: string) {
  // prepare:false is recommended behind transaction-pooling proxies (Hyperdrive/pgbouncer).
  const client = postgres(connectionString, { prepare: false, max: 5 });
  return drizzle(client, { schema });
}

/**
 * Run `fn` inside a transaction whose `app.current_owner` GUC is set to `ownerId`.
 * RLS policies key off this GUC, so even a query that forgets `where owner_id = …`
 * cannot read or mutate another principal's rows. This is the defence-in-depth backstop.
 */
export async function withPrincipal<T>(
  db: Db,
  ownerId: string,
  fn: (tx: Parameters<Parameters<Db['transaction']>[0]>[0]) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    // Assume the least-privileged app role so RLS policies (TO oche_app) apply.
    await tx.execute(sql`set local role oche_app`);
    // set_config(name, value, is_local=true) === SET LOCAL, but parameterised (safe).
    await tx.execute(sql`select set_config('app.current_owner', ${ownerId}, true)`);
    return fn(tx);
  });
}
