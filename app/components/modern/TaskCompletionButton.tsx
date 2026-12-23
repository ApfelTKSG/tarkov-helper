import type { MouseEventHandler } from 'react';

export default function TaskCompletionButton({
  label,
  title,
  complete = false,
  disabled,
  onClick,
}: {
  label: string;
  title?: string;
  complete?: boolean;
  disabled?: boolean;
  onClick: MouseEventHandler<HTMLButtonElement>;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={title}
      className={`inline-flex min-h-8 w-full items-center justify-center gap-1 rounded-md border px-2 text-xs font-medium whitespace-nowrap transition-colors disabled:border-[var(--ui-line)] disabled:bg-transparent disabled:text-[var(--ui-muted)] disabled:opacity-50 pointer-coarse:min-h-11 ${complete ? 'border-[var(--ui-line)] text-[var(--ui-muted)] enabled:hover:bg-[var(--ui-raised)] enabled:hover:text-[var(--ui-text)]' : 'border-emerald-400/35 bg-emerald-400/10 text-emerald-200 enabled:hover:border-emerald-300/60 enabled:hover:bg-emerald-400/20'}`}
      disabled={disabled}
      onClick={onClick}
    >
      {!complete && <span aria-hidden="true">✓</span>}
      {complete ? '取り消す' : '完了'}
    </button>
  );
}
