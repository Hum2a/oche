import { useId, useRef, useState } from 'react';
import { FieldTooltipIcon } from '@/components/ui/form-fields';
import { Button } from '@/components/ui/button';
import { uploadMedia, type UploadProgress } from '@/lib/upload-media';

type MediaUploadProps = {
  accept: string;
  label: string;
  /** Required tooltip for the file field (native title + accessible description). */
  tooltip: string;
  hint?: string;
  disabled?: boolean;
  onUploaded: (result: { key: string; kind: 'photo' | 'video' }) => void | Promise<void>;
};

/** File picker with upload progress bar and cancel (XHR abort). */
export function MediaUpload({ accept, label, tooltip, hint, disabled, onUploaded }: MediaUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const tipId = useId();

  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    setBusy(true);
    setProgress({ loaded: 0, total: file.size, percent: 0 });

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await uploadMedia(file, {
        signal: controller.signal,
        onProgress: setProgress,
      });
      await onUploaded(result);
      setProgress(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed';
      if (msg !== 'Upload cancelled') setError(msg);
      setProgress(null);
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  }

  function cancel() {
    abortRef.current?.abort();
  }

  return (
    <div className="field-root oche-surface oche-enter-up grid gap-2 rounded-lg border border-dashed border-[var(--color-line)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-medium">
            {label}
            <FieldTooltipIcon tipId={tipId} text={tooltip} />
          </p>
          {hint ? <p className="text-xs text-[var(--color-muted)]">{hint}</p> : null}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || busy}
          title={tooltip}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? 'Uploading…' : 'Choose file'}
        </Button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        title={tooltip}
        aria-describedby={tipId}
        aria-label={label}
        className="sr-only"
        disabled={disabled || busy}
        onChange={(e) => void onFileChange(e)}
      />

      {progress ? (
        <div className="grid gap-1">
          <div
            className="h-2 overflow-hidden rounded-full bg-[var(--color-line)]"
            role="progressbar"
            aria-valuenow={progress.percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full bg-[var(--color-oche)] transition-[width] duration-[var(--duration-normal)] ease-[var(--ease-oche)]"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-[var(--color-muted)]">
            <span>{progress.percent}%</span>
            <Button type="button" variant="ghost" size="sm" onClick={cancel}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      {error ? (
        <p className="text-xs text-[var(--color-amber)]" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
