import type { Context } from 'hono';
import type { ZodError } from 'zod';

export function validationError(c: Context, error: ZodError) {
  return c.json(
    {
      error: 'Invalid body',
      issues: error.issues.map((i) => ({ path: i.path.join('.') || '(root)', message: i.message })),
    },
    422,
  );
}

export async function readJsonBody(c: Context): Promise<unknown> {
  const ct = c.req.header('content-type') ?? '';
  if (!ct.includes('application/json')) return null;
  return c.req.json().catch(() => null);
}
