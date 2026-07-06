import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { QueryEmpty, QueryError } from '@/components/QueryFeedback';
import { Button } from '@/components/ui/button';
import { CopyToClipboardButton } from '@/components/ui/copy-to-clipboard-button';
import { TextField } from '@/components/ui/form-fields';
import { FIELD_TOOLTIPS } from '@/content/field-tooltips';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';

export function ApiKeys() {
  const { t } = useTranslation();
  const { ownerId } = useAuth();
  const qc = useQueryClient();
  const [label, setLabel] = useState('');
  const [revealedKey, setRevealedKey] = useState<string | null>(null);

  const keysQuery = useQuery({
    queryKey: ['api-keys', ownerId],
    queryFn: () => api.listApiKeys(),
  });

  const createMutation = useMutation({
    mutationFn: () => api.createApiKey({ label: label.trim() }),
    onSuccess: (data) => {
      setLabel('');
      setRevealedKey(data.key);
      void qc.invalidateQueries({ queryKey: ['api-keys'] });
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (id: string) => api.revokeApiKey(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['api-keys'] }),
  });

  return (
    <div className="oche-enter-up oche-surface rounded-xl border border-[var(--color-line)] p-6">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="score text-2xl">{t('apiKeys.title')}</h1>
          <p className="mt-1 max-w-xl text-sm text-[var(--color-muted)]">{t('apiKeys.subtitle')}</p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link to="/">← Back to live</Link>
        </Button>
      </div>

      <form
        className="mb-8 flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!label.trim()) return;
          createMutation.mutate();
        }}
      >
        <div className="min-w-[14rem] flex-1">
          <TextField
            label="Key label"
            tooltip={FIELD_TOOLTIPS.apiKeyLabel}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            maxLength={80}
            placeholder="Lane 3 tablet"
          />
        </div>
        <Button type="submit" disabled={!label.trim() || createMutation.isPending}>
          Create key
        </Button>
      </form>

      {createMutation.isError ? (
        <p className="mb-4 text-sm text-[var(--color-amber)]" role="alert">
          {createMutation.error.message}
        </p>
      ) : null}

      {revealedKey ? (
        <div
          className="mb-6 rounded-md border border-[var(--color-oche)]/40 bg-[var(--color-oche)]/10 px-4 py-3 text-sm"
          role="status"
        >
          <p className="font-medium text-[var(--color-chalk)]">{t('apiKeys.revealTitle')}</p>
          <code className="mt-2 block break-all font-mono text-xs">{revealedKey}</code>
          <div className="mt-3 flex flex-wrap gap-2">
            <CopyToClipboardButton
              text={revealedKey}
              variant="button"
              label={t('apiKeys.copyKey')}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setRevealedKey(null)}
            >
              Dismiss
            </Button>
          </div>
        </div>
      ) : null}

      {keysQuery.isLoading ? <p className="text-sm text-[var(--color-muted)]">Loading keys…</p> : null}

      {keysQuery.isError ? (
        <QueryError message={t('apiKeys.loadError')} onRetry={() => void keysQuery.refetch()} />
      ) : null}

      {keysQuery.isSuccess && keysQuery.data.data.length === 0 ? (
        <QueryEmpty title="No keys yet" hint={t('apiKeys.emptyHint')} />
      ) : null}

      {keysQuery.data?.data.length ? (
        <ul className="divide-y divide-[var(--color-line)] rounded-md border border-[var(--color-line)]">
          {keysQuery.data.data.map((k) => (
            <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
              <div>
                <p className="font-medium">{k.label}</p>
                <p className="font-mono text-xs text-[var(--color-muted)]">
                  {k.keyPrefix}… · {new Date(k.createdAt).toLocaleDateString()}
                  {k.revokedAt ? ' · revoked' : ''}
                </p>
              </div>
              {!k.revokedAt ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={revokeMutation.isPending}
                  onClick={() => revokeMutation.mutate(k.id)}
                >
                  Revoke
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
