import type { DurableObjectNamespace, Hyperdrive, R2Bucket } from '@cloudflare/workers-types';

export interface Env {
  HYPERDRIVE: Hyperdrive;
  SESSION_ROOM: DurableObjectNamespace;
  MEDIA: R2Bucket;
  APP_ORIGIN: string;
  ENVIRONMENT: 'staging' | 'production';
}
