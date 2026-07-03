import { apiKeys, generateApiKeyPlaintext, hashApiKey, withPrincipal, type Db } from '@oche/db';
import { eq, desc } from 'drizzle-orm';
import type { CreateApiKeyInput } from '@oche/shared';

export async function listApiKeys(db: Db, ownerId: string) {
  return withPrincipal(db, ownerId, async (tx) =>
    tx
      .select({
        id: apiKeys.id,
        label: apiKeys.label,
        keyPrefix: apiKeys.keyPrefix,
        createdAt: apiKeys.createdAt,
        revokedAt: apiKeys.revokedAt,
      })
      .from(apiKeys)
      .orderBy(desc(apiKeys.createdAt)),
  );
}

export async function createApiKey(db: Db, ownerId: string, input: CreateApiKeyInput) {
  const plaintext = generateApiKeyPlaintext();
  const keyHash = await hashApiKey(plaintext);
  const keyPrefix = plaintext.slice(0, 12);

  const [row] = await withPrincipal(db, ownerId, async (tx) =>
    tx.insert(apiKeys).values({ ownerId, label: input.label, keyHash, keyPrefix }).returning({
      id: apiKeys.id,
      label: apiKeys.label,
      keyPrefix: apiKeys.keyPrefix,
      createdAt: apiKeys.createdAt,
    }),
  );

  return { ...row!, key: plaintext };
}

export async function revokeApiKey(db: Db, ownerId: string, keyId: string): Promise<boolean> {
  const updated = await withPrincipal(db, ownerId, async (tx) =>
    tx
      .update(apiKeys)
      .set({ revokedAt: new Date() })
      .where(eq(apiKeys.id, keyId))
      .returning({ id: apiKeys.id }),
  );
  return updated.length > 0;
}
