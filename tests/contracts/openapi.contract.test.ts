import { CreateSessionInput, PatchSessionInput } from '@oche/shared';
import { describe, expect, it } from 'vitest';
import { openApiDocument } from '../../apps/api/src/openapi/spec.js';

const HOMEWORK_ROUTES: Array<[string, string]> = [
  ['get', '/health'],
  ['get', '/sessions'],
  ['post', '/sessions'],
  ['get', '/sessions/{id}'],
  ['patch', '/sessions/{id}'],
  ['get', '/sessions/{id}/live'],
  ['post', '/media/upload'],
];

describe('OpenAPI contract', () => {
  it('declares required homework REST paths', () => {
    for (const [method, path] of HOMEWORK_ROUTES) {
      const pathItem = openApiDocument.paths[path as keyof typeof openApiDocument.paths] as
        Record<string, unknown> | undefined;
      expect(pathItem?.[method], `${method.toUpperCase()} ${path}`).toBeDefined();
    }
  });

  it('CreateSessionInput aligns with OpenAPI schema', () => {
    const schema = openApiDocument.components.schemas.CreateSessionInput;
    expect(schema.required).toEqual(expect.arrayContaining(['title', 'players']));
    expect(schema.additionalProperties).toBe(false);

    const parsed = CreateSessionInput.safeParse({
      title: 'Lane 3',
      players: [{ name: 'Alice' }],
    });
    expect(parsed.success).toBe(true);
  });

  it('PatchSessionInput rejects unknown keys like OpenAPI additionalProperties false', () => {
    const schema = openApiDocument.components.schemas.PatchSessionInput;
    expect(schema.additionalProperties).toBe(false);

    const parsed = PatchSessionInput.safeParse({ status: 'completed', extra: true });
    expect(parsed.success).toBe(false);
  });

  it('documents auth token exchange', () => {
    expect(openApiDocument.paths['/auth/token']?.post).toBeDefined();
  });
});
