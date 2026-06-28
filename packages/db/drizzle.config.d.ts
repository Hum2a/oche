/**
 * DATABASE_URL is a DIRECT Neon connection string (not Hyperdrive) used only for
 * migrations and seeding. Swap it per environment:
 *   db:migrate            -> DATABASE_URL
 *   db:migrate:staging    -> DATABASE_URL_STAGING
 *   db:migrate:prod       -> DATABASE_URL_PROD
 */
declare const _default: import("drizzle-kit").Config;
export default _default;
//# sourceMappingURL=drizzle.config.d.ts.map