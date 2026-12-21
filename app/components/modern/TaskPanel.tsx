'use client';

import Link from 'next/link';
import { useGame } from '@/app/context/GameContext';
import { isActionable, isTraderTaskAssumedAvailable } from '@/src/domain/trader-dashboard';
import type { GameTask } from '@/src/domain/game';
import { taskFirEntries } from '@/src/domain/task-row';
import ItemCounter from './ItemCounter';
import type { TaskState } from '@/src/domain/progression';
import { traderNameToSlug } from '@/app/lib/traderSlug';
import CollectorBadge, { COLLECTOR_ID } from './CollectorBadge';
import { taskVariantLabel } from '@/src/domain/task-variant';
import { taskGraphStatus, taskRewardLabels } from '@/src/domain/task-presentation';
import { setTaskAvailability } from '@/src/domain/task-availability';

export const stateNames: Record<TaskState, string> = {
  unstarted: '未受注',
  active: '受注中',
  complete: '完了',
  failed: '失敗',
};
const control = 'rounded border border-slate-600 bg-slate-900 px-2 py-1';

export default function TaskPanel({
  task,
  onAccepted,
  assumeUnknownAvailable = false,
}: {
  task: GameTask;
  assumeUnknownAvailable?: boolean;
  onAccepted?: () => void;
}) {
  const { profile, snapshot, edit, availability, ready, storageError } = useGame();
  const result = availability(task);
  const assumed = assumeUnknownAvailable && isTraderTaskAssumedAvailable(task, profile, result);
  const favorite = profile.tasks[task.id] !== 'complete' && profile.favorites.includes(task.id);
  const taskState = profile.tasks[task.id] ?? 'unstarted';
  const canAccept = taskState === 'unstarted' && !assumed && !isActionable(task, profile, result);
  const closedTask = taskState === 'complete' || taskState === 'failed';
  const presentation = taskGraphStatus(taskState, result.state);
  const variant = taskVariantLabel(task, snapshot?.tasks ?? []);
  const firEntries = new Map(
    taskFirEntries(task, profile.objectiveCounts).map((entry) => [entry.id, entry]),
  );
  const trader = snapshot?.traders.find((entry) => entry.id === task.trader);
  const firPath =
    task.id === COLLECTOR_ID
      ? '/fir/collector'
      : trader
        ? `/traders/${traderNameToSlug(trader.englishName)}/fir`
        : '/fir';
  return (
    <article
      id={`task-${task.id}`}
      className={`space-y-4 rounded-xl border border-[var(--ui-line)] bg-[var(--ui-surface)] p-4 ${task.id === COLLECTOR_ID ? 'ring-1 ring-amber-400/60' : ''}`}
      style={
        assumeUnknownAvailable
          ? undefined
          : { background: presentation.background, borderColor: presentation.borderColor }
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <h3 className="text-lg font-semibold">
              {task.name} {task.id === COLLECTOR_ID && <CollectorBadge />}
            </h3>
            {canAccept && (
              <button
                type="button"
                disabled={!ready || !!storageError}
                className="shrink-0 text-xs text-[var(--ui-accent)] underline-offset-2 hover:underline disabled:opacity-50"
                onClick={() => {
                  if (edit((current) => setTaskAvailability(current, task, 'available'))) {
                    onAccepted?.();
                  }
                }}
              >
                受注済みにする
              </button>
            )}
          </div>
          <p className="text-xs text-[var(--ui-muted)] tabular-nums">
            {taskRewardLabels(task).experience}
          </p>
          {variant && <p className="text-xs text-[var(--ui-muted)]">{variant}</p>}
        </div>
        <div className="flex items-center gap-2">
          <button
            aria-label={`${task.name} お気に入り`}
            aria-pressed={favorite}
            className={`${control} ${favorite ? 'text-amber-300' : ''}`}
            disabled={!!storageError || taskState === 'complete'}
            onClick={() =>
              edit((p) => ({
                ...p,
                favorites: p.favorites.includes(task.id)
                  ? p.favorites.filter((id) => id !== task.id)
                  : [...p.favorites, task.id],
              }))
            }
          >
            {favorite ? '★' : '☆'}
          </button>
          {task.wikiLink && (
            <a
              className="ui-link text-sm hover:underline"
              href={task.wikiLink}
              target="_blank"
              rel="noreferrer"
            >
              Wiki ↗
            </a>
          )}
        </div>
      </div>
      {!!task.objectives.length && (
        <section aria-label="目標">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold">目標</h4>
            {!closedTask && firEntries.size > 0 && (
              <Link
                href={`${firPath}?query=${encodeURIComponent(task.englishName || task.name)}`}
                className="ui-link text-xs hover:underline"
              >
                FiR管理で開く →
              </Link>
            )}
          </div>
          <ul className="mt-2 divide-y divide-[var(--ui-line)] border-y border-[var(--ui-line)] text-sm">
            {task.objectives.map((objective) => {
              const fir = firEntries.get(objective.id);
              return (
                <li key={objective.id} className="space-y-2 py-3">
                  <p>
                    {objective.description}
                    {objective.optional && (
                      <span className="ml-1 text-xs text-[var(--ui-muted)]">（任意）</span>
                    )}
                  </p>
                  {fir &&
                    (fir.maximum !== undefined && fir.items.length ? (
                      <ItemCounter
                        compact
                        choicesPopover
                        items={fir.items}
                        label={`${task.name} ${fir.description}`}
                        value={fir.value}
                        maximum={fir.maximum}
                        disabled={!ready || !!storageError || closedTask}
                        onChange={(value) =>
                          edit((current) => ({
                            ...current,
                            objectiveCounts: { ...current.objectiveCounts, [fir.key]: value },
                          }))
                        }
                        heading={
                          <span className="text-xs text-[var(--ui-muted)]">
                            FiR ·{' '}
                            {fir.items.length === 1
                              ? (snapshot?.items[fir.items[0]]?.name ?? fir.items[0])
                              : 'いずれかの候補'}
                          </span>
                        }
                      />
                    ) : (
                      <p className="text-xs text-[var(--ui-muted)]">FiRの数量・候補はWikiで確認</p>
                    ))}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </article>
  );
}
