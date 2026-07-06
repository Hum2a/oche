import type { CreateSessionInput, Session } from '@oche/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { MiniIntroSplash } from '@/components/motion/MiniIntroSplash';
import { GameGuideCard } from '@/components/GameGuideCard';
import { Button } from '@/components/ui/button';
import { FileField, SelectField, TextField } from '@/components/ui/form-fields';
import { FIELD_TOOLTIPS } from '@/content/field-tooltips';
import {
  GAME_GUIDES,
  GAME_OPTIONS,
  type GameId,
  type Leg501Start,
  resolveGameId,
  startingScoreForGame,
} from '@/content/game-guides';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { uploadMedia } from '@/lib/upload-media';
import { cn } from '@/lib/utils';

const TITLE_HINTS: Record<GameId, string> = {
  '501': 'Friday Night 501 - Lane 3',
  'around-the-clock': 'Birthday Bash - Around the Clock',
  cricket: 'League Night - Cricket',
  killer: 'Walk-in - Bullseye Bonanza',
  general: 'Office League - Quarterfinal',
};

function titleForGuide(gameId: GameId, rawTitle: string, leg501: Leg501Start = 501): string {
  const trimmed = rawTitle.trim();
  const guided = resolveGameId(trimmed) === gameId ? trimmed : `${GAME_GUIDES[gameId].name} - ${trimmed}`;
  if (gameId !== '501' || leg501 === 501) return guided;
  if (guided.toLowerCase().includes('301')) return guided;
  return guided.includes('501') ? guided.replace(/501/g, '301') : `301 - ${guided}`;
}

/** Create a session with players and optional photos. */
export function CreateSession() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { ownerId } = useAuth();
  const [gameId, setGameId] = useState<GameId>('501');
  const [leg501, setLeg501] = useState<Leg501Start>(501);
  const [title, setTitle] = useState('');
  const [names, setNames] = useState(['', '']);
  const [photos, setPhotos] = useState<(File | null)[]>([null, null]);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [touched, setTouched] = useState(false);
  const [showMiniIntro, setShowMiniIntro] = useState(false);
  const [createdSession, setCreatedSession] = useState<Session | null>(null);

  const create = useMutation({
    mutationFn: (body: CreateSessionInput) => api.createSession(body),
    onSuccess: (session) => {
      qc.invalidateQueries({ queryKey: ['sessions'] });
      setCreatedSession(session);
      setShowMiniIntro(true);
    },
    onError: (e: Error) => setError(e.message),
  });

  function setName(i: number, value: string) {
    setTouched(true);
    setNames((prev) => prev.map((n, idx) => (idx === i ? value : n)));
  }

  function setPhoto(i: number, file: File | null) {
    setPhotos((prev) => prev.map((p, idx) => (idx === i ? file : p)));
  }

  function addPlayer() {
    setNames((prev) => [...prev, '']);
    setPhotos((prev) => [...prev, null]);
  }

  function removePlayer(i: number) {
    if (names.length <= 1) return;
    setNames((prev) => prev.filter((_, idx) => idx !== i));
    setPhotos((prev) => prev.filter((_, idx) => idx !== i));
  }

  function finishIntro() {
    if (createdSession && ownerId) {
      qc.setQueryData(['session', ownerId, createdSession.id], createdSession);
    }
    setShowMiniIntro(false);
    navigate('/', { replace: true });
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
    setUploadProgress(0);
    const sessionTitle = titleForGuide(gameId, title.trim(), leg501);
    const openingScore = startingScoreForGame(gameId, sessionTitle);
    try {
      const withPhotos = await Promise.all(
        players.map(async (p, index) => {
          const file = photos[index];
          const base = { name: p.name, score: openingScore, position: p.position };
          if (!file) {
            setUploadProgress(Math.round(((index + 1) / players.length) * 100));
            return base;
          }
          const uploaded = await uploadMedia(file);
          setUploadProgress(Math.round(((index + 1) / players.length) * 100));
          return { ...base, photoUrl: uploaded.key };
        }),
      );

      create.mutate({
        title: sessionTitle,
        status: 'active',
        players: withPhotos,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Photo upload didn’t work - try a smaller image.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  }

  const busy = create.isPending || uploading;

  return (
    <>
      {showMiniIntro ? <MiniIntroSplash onComplete={finishIntro} /> : null}

      <section className="oche-enter-up mx-auto max-w-lg">
        <h1 className="text-2xl font-semibold">New session</h1>
        <p className="mt-1 text-sm text-[var(--color-muted)]">{t('createSession.subtitle')}</p>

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

          {gameId === '501' ? (
            <SelectField
              label="Starting score"
              tooltip="301 is a shorter leg - same rules, faster finish."
              value={String(leg501)}
              onChange={(e) => setLeg501(Number(e.target.value) as Leg501Start)}
            >
              <option value="501">501</option>
              <option value="301">301</option>
            </SelectField>
          ) : null}

          <TextField
            label="Title"
            tooltip={FIELD_TOOLTIPS.sessionTitle}
            type="text"
            value={title}
            onChange={(e) => {
              setTouched(true);
              setTitle(e.target.value);
            }}
            maxLength={160}
            required
            placeholder={TITLE_HINTS[gameId]}
          />

          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">Players</legend>
            {names.map((name, i) => (
              <div
                key={i}
                className="oche-player-pop oche-surface grid gap-2 rounded-md border border-[var(--color-line)] p-3"
                style={{ animationDelay: `${i * 60}ms` }}
              >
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

          {uploading && uploadProgress > 0 ? (
            <div className="oche-upload-liquid" aria-hidden>
              <div className="oche-upload-liquid__fill" style={{ width: `${uploadProgress}%` }} />
            </div>
          ) : null}

          {error ? (
            <p className="oche-shake text-sm text-[var(--color-amber)]" role="alert">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy} className={cn(!touched && !busy && 'oche-cta-pulse')}>
              {uploading ? 'Uploading photos…' : create.isPending ? 'Creating…' : 'Create session'}
            </Button>
            <Button type="button" variant="outline" asChild>
              <Link to="/">Cancel</Link>
            </Button>
          </div>
        </form>
      </section>
    </>
  );
}
