import { useId } from 'react';
import { cn } from '@/lib/utils';

const inputClass =
  'oche-interactive w-full rounded-md border border-[var(--color-line)] bg-[var(--color-surface)] px-3 py-2 focus:border-[var(--color-oche)]/50';

/** Info control — hover/focus reveals tooltip bubble; links to `tipId` for aria-describedby. */
export function FieldTooltipIcon({ tipId, text }: { tipId: string; text: string }) {
  return (
    <span className="field-tooltip group/icon relative inline-flex">
      <button
        type="button"
        tabIndex={0}
        className="oche-press flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--color-line)] bg-[var(--color-canvas)] text-[10px] font-bold text-[var(--color-muted)] hover:border-[var(--color-oche)]/50 hover:text-[var(--color-chalk)]"
        aria-label={`Help: ${text}`}
        aria-describedby={tipId}
      >
        ?
      </button>
      <span
        role="tooltip"
        id={tipId}
        className="pointer-events-none absolute left-1/2 top-full z-20 mt-2 w-56 -translate-x-1/2 rounded-md border border-[var(--color-line)] bg-[var(--color-surface)] px-3 py-2 text-xs leading-snug text-[var(--color-chalk)] opacity-0 shadow-lg transition-opacity duration-[var(--duration-fast)] group-hover/icon:opacity-100 group-focus-within/icon:opacity-100 [.field-root:focus-within_&]:opacity-100"
      >
        {text}
      </span>
    </span>
  );
}

type LabelRowProps = {
  label: string;
  tooltip: string;
  htmlFor?: string;
  tipId: string;
};

function FieldLabelRow({ label, tooltip, htmlFor, tipId }: LabelRowProps) {
  return (
    <span className="flex items-center gap-1.5">
      <label htmlFor={htmlFor} className="font-medium">
        {label}
      </label>
      <FieldTooltipIcon tipId={tipId} text={tooltip} />
    </span>
  );
}

export type TextFieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'title'> & {
  label: string;
  /** Required helper text — shown as tooltip and aria-describedby. */
  tooltip: string;
};

export function TextField({ label, tooltip, id, className, ...props }: TextFieldProps) {
  const uid = useId();
  const inputId = id ?? uid;
  const tipId = `${inputId}-tip`;

  return (
    <div className="field-root grid gap-1.5 text-sm">
      <FieldLabelRow label={label} tooltip={tooltip} htmlFor={inputId} tipId={tipId} />
      <input
        id={inputId}
        title={tooltip}
        aria-describedby={tipId}
        className={cn(inputClass, className)}
        {...props}
      />
    </div>
  );
}

export type SelectFieldProps = Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'title'> & {
  label: string;
  tooltip: string;
  children: React.ReactNode;
  /** Hide visible label (keep tooltip + aria). */
  hideLabel?: boolean;
};

export function SelectField({
  label,
  tooltip,
  id,
  className,
  children,
  hideLabel,
  ...props
}: SelectFieldProps) {
  const uid = useId();
  const selectId = id ?? uid;
  const tipId = `${selectId}-tip`;

  return (
    <div className="field-root grid gap-1.5 text-sm">
      {hideLabel ? (
        <span className="sr-only">
          <FieldLabelRow label={label} tooltip={tooltip} htmlFor={selectId} tipId={tipId} />
        </span>
      ) : (
        <FieldLabelRow label={label} tooltip={tooltip} htmlFor={selectId} tipId={tipId} />
      )}
      <select
        id={selectId}
        title={tooltip}
        aria-label={hideLabel ? label : undefined}
        aria-describedby={tipId}
        className={cn(inputClass, className)}
        {...props}
      >
        {children}
      </select>
    </div>
  );
}

export type FileFieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'title' | 'type'> & {
  label: string;
  tooltip: string;
};

export function FileField({ label, tooltip, id, className, ...props }: FileFieldProps) {
  const uid = useId();
  const inputId = id ?? uid;
  const tipId = `${inputId}-tip`;

  return (
    <div className="field-root grid gap-1.5 text-xs text-[var(--color-muted)]">
      <FieldLabelRow label={label} tooltip={tooltip} htmlFor={inputId} tipId={tipId} />
      <input
        id={inputId}
        type="file"
        title={tooltip}
        aria-describedby={tipId}
        className={cn('block w-full text-xs', className)}
        {...props}
      />
    </div>
  );
}
