import type { DurableObjectNamespace, Hyperdrive, R2Bucket } from '@cloudflare/workers-types';

export interface Env {
  /** Hyperdrive in staging/production; optional locally. */
  HYPERDRIVE?: Hyperdrive;
  /** Direct Neon URL for local wrangler dev (.dev.vars). */
  DATABASE_URL?: string;
  SESSION_ROOM: DurableObjectNamespace;
  MEDIA: R2Bucket;
  /** HMAC secret for signed media URLs (Wrangler secret in staging/prod). */
  MEDIA_SIGNING_SECRET?: string;
  /** JSON map of api-key → owner uuid (local dev; from .oche-keys.json). */
  OCHE_API_KEYS?: string;
  /** HS256 secret for short-lived JWTs (Wrangler secret in staging/prod). */
  OCHE_JWT_SECRET?: string;
  APP_ORIGIN: string;
  ENVIRONMENT: 'development' | 'staging' | 'production';
}
