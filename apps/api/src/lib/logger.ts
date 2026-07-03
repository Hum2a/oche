import type { Context } from 'hono';

type LogLevel = 'info' | 'warn' | 'error';

type LogFields = Record<string, unknown>;

function baseFields(c: Context): LogFields {
  return {
    traceId: c.get('traceId'),
    cfRay: c.req.header('cf-ray') ?? undefined,
    method: c.req.method,
    path: c.req.path,
    env: (c.env as { ENVIRONMENT?: string }).ENVIRONMENT,
  };
}

function write(level: LogLevel, message: string, fields: LogFields): void {
  const line = JSON.stringify({ level, message, ts: new Date().toISOString(), ...fields });
  if (level === 'error') console.error(line);
  else console.warn(line);
}

export function logInfo(c: Context, message: string, extra?: LogFields): void {
  write('info', message, { ...baseFields(c), ...extra });
}

export function logWarn(c: Context, message: string, extra?: LogFields): void {
  write('warn', message, { ...baseFields(c), ...extra });
}

export function logError(c: Context, err: unknown, extra?: LogFields): void {
  write('error', err instanceof Error ? err.message : 'Unknown error', {
    ...baseFields(c),
    ...extra,
    name: err instanceof Error ? err.name : undefined,
    stack: err instanceof Error ? err.stack : undefined,
  });
}
