import { useGame } from '@/app/context/GameContext';

export default function TaskFavoriteButton({
  taskId,
  taskName,
  onSaved,
}: {
  taskId: string;
  taskName: string;
  onSaved?: () => void;
}) {
  const { profile, edit, ready, storageError } = useGame();
  const complete = profile.tasks[taskId] === 'complete';
  const favorite = !complete && profile.favorites.includes(taskId);
  return (
    <button
      type="button"
      aria-label={`${taskName} お気に入り`}
      aria-pressed={favorite}
      title={favorite ? 'お気に入りから外す' : 'お気に入りに追加'}
      disabled={!ready || !!storageError || complete}
      className="inline-grid size-7 shrink-0 place-items-center rounded-md text-[var(--ui-muted)] enabled:hover:bg-[var(--ui-raised)] enabled:hover:text-[var(--ui-text)] aria-pressed:bg-[var(--ui-accent)]/10 aria-pressed:text-[var(--ui-accent)] aria-pressed:hover:text-[var(--ui-accent)] disabled:opacity-40"
      onClick={(event) => {
        event.stopPropagation();
        if (
          edit((current) => {
            if (current.tasks[taskId] === 'complete') return current;
            return {
              ...current,
              favorites: current.favorites.includes(taskId)
                ? current.favorites.filter((id) => id !== taskId)
                : [...current.favorites, taskId],
            };
          })
        )
          onSaved?.();
      }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-4"
        fill={favorite ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        <path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9L12 3Z" />
      </svg>
    </button>
  );
}
