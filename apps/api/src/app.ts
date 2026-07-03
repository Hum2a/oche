import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { Env } from './env.js';
import { bodySizeLimit, rateLimit, securityHeaders } from './middleware.js';
import { openApiDocument } from './openapi/spec.js';
import { auth } from './routes/auth.js';
import { media } from './routes/media.js';
import { sessions } from './routes/sessions.js';

export function createApp() {
  const app = new Hono<{ Bindings: Env }>();

  app.use('*', securityHeaders);
  app.use('*', rateLimit());
  app.use('*', (c, next) => cors({ origin: c.env.APP_ORIGIN, credentials: true })(c, next));

  app.get('/health', (c) => c.json({ ok: true, env: c.env.ENVIRONMENT }));
  app.get('/openapi.json', (c) => c.json(openApiDocument));

  app.route('/auth', auth);
  app.route('/media', media);
  app.use('/sessions/*', bodySizeLimit());
  app.route('/sessions', sessions);

  app.onError((err, c) => {
    console.error(err);
    return c.json({ error: 'Internal error' }, 500);
  });

  return app;
}

export default createApp();
