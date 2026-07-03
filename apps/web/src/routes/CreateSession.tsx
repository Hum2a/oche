import type { CreateSessionInput } from '@oche/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GameGuideCard } from '@/components/GameGuideCard';
import { Button } from '@/components/ui/button';
import { FileField, SelectField, TextField } from '@/components/ui/form-fields';
import { FIELD_TOOLTIPS } from '@/content/field-tooltips';
import { GAME_GUIDES, GAME_OPTIONS, type GameId, resolveGameId } from '@/content/game-guides';
import { api } from '@/lib/api';
import { uploadMedia } from '@/lib/upload-media';

const TITLE_HINTS: Record<GameId, string> = {
  '501': 'Friday Night 501 — Lane 3',
  'around-the-clock': 'Birthday Bash — Around the Clock',
  cricket: 'League Night — Cricket',
  killer: 'Walk-in — Bullseye Bonanza',
  general: 'Office League — Quarterfinal',
};

function titleForGuide(gameId: GameId, rawTitle: string): string {
  const trimmed = rawTitle.trim();
  if (resolveGameId(trimmed) === gameId) return trimmed;
  return `${GAME_GUIDES[gameId].name} — ${trimmed}`;
}

/** Create a session + players (POST /sessions), with optional player photo uploads. */
export function CreateSession() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [gameId, setGameId] = useState<GameId>('501');
  const [title, setTitle] = useState('');
  const [names, setNames] = useState(['', '']);
  const [photos, setPhotos] = useState<(File | null)[]>([null, null]);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const create = useMutation({
    mutationFn: (body: CreateSessionInput) => api.createSession(body),
    onSuccess: (session) => {
      qc.invalidateQueries({ queryKey: ['sessions'] });
      navigate('/', { replace: true });
      qc.setQueryData(['session', session.id], session);
    },
    onError: (e: Error) => setError(e.message),
  });

  function setName(i: number, value: string) {
    setNames((prev) => prev.map((n, idx) => (idx === i ? value : n)));
  }

  function setPhoto(i: number, file: File | null) {
    setPhotos((prev) => prev.map((p, idx) => (idx === i ? file : p)));
  }

  function addPlayer() {
    if (names.length < 12) {
      setNames((prev) => [...prev, '']);
      setPhotos((prev) => [...prev, null]);
    }
  }

  function removePlayer(i: number) {
    if (names.length <= 1) return;
    setNames((prev) => prev.filter((_, idx) => idx !== i));
    setPhotos((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = names.map((name) => name.trim());
    const players = trimmed.map((name, position) => ({ name, position })).filter((p) => p.name);
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    if (players.length === 0) {
      setError('Add at least one player.');
      return;
    }

    setUploading(true);
    try {
      const withPhotos = await Promise.all(
        players.map(async (p, index) => {
          const file = photos[index];
          if (!file) {
            return { name: p.name, score: 0, position: p.position };
          }
          const uploaded = await uploadMedia(file);
          return { name: p.name, score: 0, position: p.position, photoUrl: uploaded.key };
        }),
      );

      create.mutate({
        title: titleForGuide(gameId, title.trim()),
        status: 'active',
        players: withPhotos,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploading(false);
    }
  }

  const busy = create.isPending || uploading;

  return (
    <section className="oche-enter-up mx-auto max-w-lg">
      <h1 className="text-2xl font-semibold">New session</h1>
      <p className="mt-1 text-sm text-[var(--color-muted)]">
        Creates a session via <code className="text-xs">POST /sessions</code>. Optional player photos upload
        to R2 first.
      </p>

      <form onSubmit={(e) => void submit(e)} className="mt-6 grid gap-4">
        <SelectField
          label="Game mode"
          tooltip={FIELD_TOOLTIPS.gameMode}
          value={gameId}
          onChange={(e) => {
            const next = e.target.value as GameId;
            setGameId(next);
            if (!title.trim()) setTitle(TITLE_HINTS[next]);
          }}
        >
          {GAME_OPTIONS.map((g) => (
            <option key={g.id} value={g.id}>
              {g.label}
            </option>
          ))}
        </SelectField>

        <GameGuideCard gameId={gameId} defaultOpen className="mb-1" />

        <TextField
          label="Title"
          tooltip={FIELD_TOOLTIPS.sessionTitle}
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={160}
          required
          placeholder={TITLE_HINTS[gameId]}
        />

        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium">Players</legend>
          {names.map((name, i) => (
            <div key={i} className="oche-surface grid gap-2 rounded-md border border-[var(--color-line)] p-3">
              <div className="flex gap-2">
                <div className="min-w-0 flex-1">
                  <TextField
                    label={`Player ${i + 1}`}
                    tooltip={FIELD_TOOLTIPS.playerName}
                    type="text"
                    value={name}
                    onChange={(e) => setName(i, e.target.value)}
                    maxLength={80}
                    placeholder={`Player ${i + 1}`}
                    className="text-sm"
                  />
                </div>
                {names.length > 1 ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="self-end"
                    onClick={() => removePlayer(i)}
                  >
                    Remove
                  </Button>
                ) : null}
              </div>
              <FileField
                label="Photo (optional)"
                tooltip={FIELD_TOOLTIPS.playerPhoto}
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={(e) => setPhoto(i, e.target.files?.[0] ?? null)}
              />
            </div>
          ))}
          {names.length < 12 ? (
            <Button type="button" variant="outline" size="sm" onClick={addPlayer}>
              Add player
            </Button>
          ) : null}
        </fieldset>

        {error ? (
          <p className="text-sm text-[var(--color-amber)]" role="alert">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy}>
            {uploading ? 'Uploading photos…' : create.isPending ? 'Creating…' : 'Create session'}
          </Button>
          <Button type="button" variant="outline" asChild>
            <Link to="/">Cancel</Link>
          </Button>
        </div>
      </form>
    </section>
  );
}
