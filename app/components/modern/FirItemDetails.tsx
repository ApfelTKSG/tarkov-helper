import Link from 'next/link';
import { useGame } from '@/app/context/GameContext';
import { traderNameToSlug } from '@/app/lib/traderSlug';
import { firTaskLoyalty, type FirEntry } from '@/src/domain/fir-catalog';
import { COLLECTOR_ID } from './CollectorBadge';
import DetailDrawer from './DetailDrawer';
import ItemCounter from './ItemCounter';
import TaskFavoriteButton from './TaskFavoriteButton';

export default function FirItemDetails({
  entry,
  onClose,
  onCountChange,
}: {
  entry: FirEntry;
  onClose: () => void;
  onCountChange: (count: number) => void;
}) {
  const { snapshot, profile, ready, storageError } = useGame();
  if (!snapshot) return null;
  const alternatives = entry.items.length > 1;
  const taskCounts = new Map<string, { name: string; required: number; secured: number }>();
  for (const demand of entry.demands) {
    const task = taskCounts.get(demand.taskId) ?? {
      name: demand.taskName,
      required: 0,
      secured: 0,
    };
    task.required += demand.count;
    task.secured += Math.min(
      profile.objectiveCounts[`${demand.taskId}:${demand.objectiveId}`] ?? 0,
      demand.count,
    );
    taskCounts.set(demand.taskId, task);
  }
  const counts = [...taskCounts.values()].map((task) => task.required);

  return (
    <DetailDrawer name={entry.title} title="アイテム詳細" onClose={onClose}>
      <section className="ui-card space-y-4 p-4">
        <h3 className="text-lg font-semibold break-words">
          {alternatives ? '候補アイテム' : entry.title}
        </h3>
        {alternatives && (
          <ul className="flex flex-wrap gap-1.5 text-xs text-[var(--ui-muted)]">
            {entry.items.map((id) => (
              <li key={id} className="rounded-md bg-[var(--ui-raised)] px-2 py-1">
                {snapshot.items[id]?.name ?? id}
              </li>
            ))}
          </ul>
        )}
        <ItemCounter
          compact
          items={entry.items}
          label={alternatives ? `${entry.demands[0].taskName}の候補アイテム` : entry.title}
          value={entry.value}
          maximum={entry.maximum}
          disabled={!ready || !!storageError}
          onChange={onCountChange}
        />
        {alternatives && (
          <p className="text-xs text-[var(--ui-muted)]">候補のいずれかで合計 {entry.maximum} 個</p>
        )}
      </section>
      <section className="ui-card mt-3 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold">必要タスク</h3>
          {counts.length > 1 && (
            <p className="text-xs text-[var(--ui-muted)] tabular-nums">
              必要数 {counts.join(' + ')} = {entry.maximum} 個
            </p>
          )}
        </div>
        <ul className="mt-2 divide-y divide-[var(--ui-line)]">
          {[...taskCounts].map(([taskId, count]) => {
            const task = snapshot.tasks.find((item) => item.id === taskId);
            const trader = snapshot.traders.find((item) => item.id === task?.trader);
            const level = task ? firTaskLoyalty(task, snapshot.tasks) : 0;
            const taskLabel =
              taskId === COLLECTOR_ID ? 'Collector' : level ? `LL${level}` : 'LL要確認';
            return (
              <li key={taskId} className="flex items-start gap-2 py-2 text-sm">
                <TaskFavoriteButton taskId={taskId} taskName={count.name} />
                <div className="min-w-0 flex-1 break-words">
                  {trader ? (
                    <Link
                      className="ui-link hover:underline"
                      href={`/traders/${traderNameToSlug(trader.englishName)}#task-${taskId}`}
                    >
                      {count.name} ↗
                    </Link>
                  ) : (
                    count.name
                  )}
                  <span className="block text-xs text-[var(--ui-muted)]">{taskLabel}</span>
                </div>
                <span className="shrink-0 text-xs text-[var(--ui-muted)] tabular-nums">
                  確保 {count.secured} / {count.required} 個
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </DetailDrawer>
  );
}
