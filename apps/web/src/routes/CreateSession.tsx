import type { CreateSessionInput } from '@oche/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { uploadMedia } from '@/lib/upload-media';

/** Create a session + players (POST /sessions), with optional player photo uploads. */
export function CreateSession() {
  const navigate = useNavigate();
  const qc = useQueryClient();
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
        title: title.trim(),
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
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">Title</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={160}
            required
            className="oche-interactive rounded-md border border-[var(--color-line)] bg-[var(--color-surface)] px-3 py-2 focus:border-[var(--color-oche)]/50"
            placeholder="Friday Night 501 — Lane 3"
          />
        </label>

        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium">Players</legend>
          {names.map((name, i) => (
            <div key={i} className="oche-surface grid gap-2 rounded-md border border-[var(--color-line)] p-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(i, e.target.value)}
                  maxLength={80}
                  className="oche-interactive min-w-0 flex-1 rounded-md border border-[var(--color-line)] bg-[var(--color-surface)] px-3 py-2 text-sm focus:border-[var(--color-oche)]/50"
                  placeholder={`Player ${i + 1}`}
                  aria-label={`Player ${i + 1} name`}
                />
                {names.length > 1 ? (
                  <Button type="button" variant="outline" size="sm" onClick={() => removePlayer(i)}>
                    Remove
                  </Button>
                ) : null}
              </div>
              <label className="text-xs text-[var(--color-muted)]">
                Photo (optional)
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="mt-1 block w-full text-xs"
                  onChange={(e) => setPhoto(i, e.target.files?.[0] ?? null)}
                />
              </label>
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
