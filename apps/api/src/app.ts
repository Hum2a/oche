import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { Env } from './env.js';
import { resolveCorsOrigin } from './lib/cors.js';
import { logError } from './lib/logger.js';
import { bodySizeLimit, healthHandler, rateLimit, securityHeaders, traceMiddleware } from './middleware.js';
import { openApiDocument } from './openapi/spec.js';
import { auth } from './routes/auth.js';
import { media } from './routes/media.js';
import { sessions } from './routes/sessions.js';

export type AppVariables = { traceId: string };

export function createApp() {
  const app = new Hono<{ Bindings: Env; Variables: AppVariables }>();

  app.use('*', traceMiddleware);
  app.use('*', securityHeaders);
  app.use('*', rateLimit());
  app.use('*', (c, next) =>
    cors({
      origin: (origin) => resolveCorsOrigin(origin, c.env),
      credentials: true,
    })(c, next),
  );

  app.get('/health', healthHandler);
  app.get('/openapi.json', (c) => c.json(openApiDocument));

  app.route('/auth', auth);
  app.route('/media', media);
  app.use('/sessions/*', bodySizeLimit());
  app.route('/sessions', sessions);

  app.onError((err, c) => {
    logError(c, err);
    return c.json({ error: 'Internal error', traceId: c.get('traceId') }, 500);
  });

  return app;
}

export default createApp();
