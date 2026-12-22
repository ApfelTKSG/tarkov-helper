'use client';
import { Fragment, useMemo, useState } from 'react';
import Link from 'next/link';
import type { GameTask } from '@/src/domain/game';
import { useGame } from '@/app/context/GameContext';
import {
  isActionable,
  isTraderTaskAssumedAvailable,
  standingReward,
} from '@/src/domain/trader-dashboard';
import { taskSummary } from '@/src/domain/task-row';
import { taskMapIds } from '@/src/domain/maps';
import { matchesPrestige } from '@/src/domain/prestige';
import {
  lockedGroups,
  taskLock,
  taskConditionLock,
  compareLockRank,
  compareTaskMaps,
} from '@/src/domain/task-groups';
import { traderNameToSlug } from '@/app/lib/traderSlug';
import { taskVariantLabel } from '@/src/domain/task-variant';
import { COLLECTOR_ID } from './CollectorBadge';
import ApiImage from './ApiImage';
import TaskFirPopover from './TaskFirPopover';

const number = (value: number) => value.toLocaleString('ja-JP', { maximumFractionDigits: 3 });
export default function TaskTable({
  tasks,
  reputationTrader,
  onComplete,
  onSaved,
  onOpenTask,
  revealMatches,
  showTrader = false,
  highlightedTaskIds = [],
}: {
  tasks: GameTask[];
  reputationTrader?: string;
  onComplete: (task: GameTask) => void;
  onSaved: (message: string) => void;
  onOpenTask: (task: GameTask, trigger: HTMLButtonElement) => void;
  revealMatches: boolean;
  showTrader?: boolean;
  highlightedTaskIds?: string[];
}) {
  const { profile, snapshot, availability, edit, ready, storageError } = useGame();
  const [openGroups, setOpenGroups] = useState<string[]>(['unknown']);
  const [columnSort, setColumnSort] = useState<{
    key: 'map' | 'reputation';
    direction: 1 | -1;
  } | null>(null);
  const tasksWithSuccessors = useMemo(
    () =>
      new Set(
        snapshot?.tasks
          .filter((task) => matchesPrestige(task, profile.prestige))
          .flatMap((task) => task.taskRequirements.map((requirement) => requirement.task)),
      ),
    [snapshot?.tasks, profile.prestige],
  );
  if (!snapshot) return null;
  const disabled = !ready || !!storageError;
  const toggleSort = (key: 'map' | 'reputation') =>
    setColumnSort((current) =>
      current?.key === key && current.direction === -1
        ? null
        : {
            key,
            direction: current?.key === key && current.direction === 1 ? -1 : 1,
          },
    );
  const compareColumn = (a: GameTask, b: GameTask) =>
    !columnSort
      ? 0
      : columnSort.direction *
        (columnSort.key === 'map'
          ? compareTaskMaps(a, b, snapshot)
          : standingReward(a, reputationTrader ?? a.trader) -
            standingReward(b, reputationTrader ?? b.trader));
  const rows = new Map(
    tasks.map((task) => {
      const result = availability(task);
      const assumed = isTraderTaskAssumedAvailable(task, profile, result);
      const lock = assumed
        ? taskConditionLock(task, profile, result, snapshot)
        : taskLock(task, profile, result, snapshot, { checkCountLoyalty: true });
      // Unclassified locks with a known blocker belong in the red group.
      const group = lock?.group === 'unknown' && !assumed ? 'unmet' : lock?.group;
      return [task.id, { result, assumed, lock, group }];
    }),
  );
  const sections = [
    {
      id: 'available',
      label: '',
      tasks: tasks
        .filter((task) => !rows.get(task.id)!.lock && profile.tasks[task.id] !== 'complete')
        .sort(compareColumn),
    },
    ...lockedGroups.map(([id, label]) => ({
      id,
      label,
      tasks: tasks
        .filter((task) => rows.get(task.id)!.group === id)
        .sort(
          (a, b) =>
            compareLockRank(rows.get(a.id)!.lock!.rank, rows.get(b.id)!.lock!.rank) ||
            a.name.localeCompare(b.name),
        ),
    })),
    {
      id: 'complete',
      label: 'クリア済み',
      tasks: tasks.filter((task) => profile.tasks[task.id] === 'complete'),
    },
  ].filter((section) => section.tasks.length);
  const renderTask = (task: GameTask) => {
    const state = profile.tasks[task.id],
      complete = state === 'complete';
    const { result, assumed, lock, group } = rows.get(task.id)!;
    const actionable = assumed || isActionable(task, profile, result);
    const reward = standingReward(task, reputationTrader ?? task.trader);
    const summary = taskSummary(task);

    const variant = taskVariantLabel(task, snapshot.tasks);
    const mapIds = taskMapIds(task);

    const metadata = [variant, lock?.hint].filter(Boolean).join(' · ');
    return (
      <Fragment key={task.id}>
        <tr
          id={`task-${task.id}`}
          aria-label={`${task.name} 進捗`}
          data-state={
            complete
              ? 'complete'
              : group === 'unknown'
                ? 'unknown'
                : !actionable
                  ? 'locked'
                  : 'available'
          }
          data-highlighted={actionable && highlightedTaskIds.includes(task.id) ? 'true' : undefined}
          className={`ui-task-row align-middle ${task.id === COLLECTOR_ID ? 'ring-1 ring-inset ring-amber-400/40' : ''}`}
        >
          <td className="px-2 py-2 text-center">
            <button
              type="button"
              aria-label={`${task.name} ${complete ? '完了を取り消す' : '完了を記録'}`}
              className={`inline-flex min-h-8 w-full items-center justify-center gap-1 whitespace-nowrap rounded-md border px-2 text-xs font-medium transition-colors disabled:border-[var(--ui-line)] disabled:bg-transparent disabled:text-[var(--ui-muted)] disabled:opacity-50 ${complete ? 'border-[var(--ui-line)] text-[var(--ui-muted)] enabled:hover:bg-[var(--ui-raised)] enabled:hover:text-[var(--ui-text)]' : 'border-emerald-400/35 bg-emerald-400/10 text-emerald-200 enabled:hover:border-emerald-300/60 enabled:hover:bg-emerald-400/20'}`}
              disabled={disabled || (!actionable && !complete)}
              onClick={() => onComplete(task)}
            >
              {!complete && <span aria-hidden="true">✓</span>}
              {complete ? '取り消す' : '完了'}
            </button>
          </td>
          <td className="px-3 py-2.5">
            <div className="flex items-start gap-2">
              {showTrader && (
                <Link
                  href={`/traders/${traderNameToSlug(snapshot.traders.find((t) => t.id === task.trader)?.englishName ?? '')}`}
                  title={snapshot.traders.find((t) => t.id === task.trader)?.name}
                  aria-label={snapshot.traders.find((t) => t.id === task.trader)?.name}
                >
                  <ApiImage
                    src={snapshot.traders.find((t) => t.id === task.trader)?.imageLink}
                    name={snapshot.traders.find((t) => t.id === task.trader)?.name ?? ''}
                    className="h-7 w-7 shrink-0 rounded object-cover"
                  />
                </Link>
              )}
              <button
                type="button"
                aria-label={`${task.name} お気に入り`}
                aria-pressed={profile.favorites.includes(task.id) && !complete}
                disabled={disabled || complete}
                className={`shrink-0 ${profile.favorites.includes(task.id) ? 'text-amber-300' : 'text-slate-500 hover:text-slate-200'} disabled:opacity-20`}
                onClick={() => {
                  if (
                    edit((p) => ({
                      ...p,
                      favorites: p.favorites.includes(task.id)
                        ? p.favorites.filter((id) => id !== task.id)
                        : [...p.favorites, task.id],
                    }))
                  )
                    onSaved('お気に入りを保存しました');
                }}
              >
                {profile.favorites.includes(task.id) && !complete ? '★' : '☆'}
              </button>
              <div className="min-w-0">
                <button
                  type="button"
                  id={`task-name-${task.id}`}
                  aria-label={`${task.name} 詳細を開く`}
                  onClick={(event) => onOpenTask(task, event.currentTarget)}
                  className="text-left font-medium text-[var(--ui-text)] underline-offset-4 hover:text-[var(--ui-accent)] hover:underline"
                >
                  {task.name}
                </button>
                {tasksWithSuccessors.has(task.id) && (
                  <span className="ml-2 inline-block text-[11px] whitespace-nowrap text-[var(--ui-muted)]">
                    後続あり
                  </span>
                )}
                {task.id === COLLECTOR_ID && (
                  <span className="ui-badge ml-2 text-amber-300">Kappa</span>
                )}
                {metadata && (
                  <p className="mt-1 truncate text-xs text-slate-400" title={metadata}>
                    {metadata}
                  </p>
                )}
              </div>
            </div>
          </td>
          <td className="px-3 py-2.5 text-[13px] break-words text-slate-400">
            {mapIds.length === 0
              ? '—'
              : mapIds.map((id, index) => {
                  const map = snapshot.maps.find((entry) => entry.id === id);
                  return (
                    <Fragment key={id}>
                      {index > 0 && ' / '}
                      {map ? (
                        <Link
                          href={`/maps?map=${encodeURIComponent(id)}`}
                          className="underline decoration-slate-500 underline-offset-2 hover:text-[var(--ui-accent)]"
                        >
                          {map.name}
                        </Link>
                      ) : (
                        id
                      )}
                    </Fragment>
                  );
                })}
          </td>
          <td className="px-3 py-2.5">
            <p className="truncate text-[13px] text-slate-400" title={summary}>
              {summary || '概要はWikiで確認'}
            </p>
          </td>
          <td className="px-3 py-2.5">
            <TaskFirPopover task={task} onSaved={onSaved} />
          </td>
          <td
            className={`px-3 py-2.5 text-right text-[13px] tabular-nums ${reward < 0 ? 'text-red-300' : reward === 0 ? 'text-slate-500' : 'text-slate-200'}`}
          >
            {reward > 0 ? '+' : ''}
            {number(reward)}
          </td>
          <td className="px-3 py-2.5 text-right">
            {task.wikiLink && (
              <a
                href={task.wikiLink}
                target="_blank"
                rel="noreferrer"
                className="ui-link text-xs hover:underline"
                aria-label={`${task.name} Wikiを開く`}
              >
                Wiki ↗
              </a>
            )}
          </td>
        </tr>
      </Fragment>
    );
  };
  return (
    <div
      role="region"
      aria-label="タスク行（スクロール）"
      tabIndex={0}
      className="min-h-0 flex-1 overflow-auto overscroll-contain rounded-b-xl [scrollbar-gutter:stable]"
    >
      <table className="w-full min-w-[760px] table-fixed text-left text-sm">
        <colgroup>
          <col className="w-24" />
          <col className="w-[28%]" />
          <col className="w-28" />
          <col />
          <col className="w-28 lg:w-36" />
          <col className="w-20" />
          <col className="w-24 lg:w-32" />
        </colgroup>
        <thead className="sticky top-0 z-10 bg-[var(--ui-raised)] text-xs text-[var(--ui-muted)]">
          <tr>
            <th className="px-3 py-2.5">
              <span className="sr-only">完了</span>
            </th>
            <th className="px-3 py-2.5 font-normal">タスク</th>
            <th
              className="p-0 font-normal"
              aria-sort={
                columnSort?.key === 'map'
                  ? columnSort.direction === 1
                    ? 'ascending'
                    : 'descending'
                  : 'none'
              }
            >
              <button
                type="button"
                className="block h-full w-full px-3 py-2.5 text-left hover:bg-slate-800 hover:text-slate-100"
                title="進行可能なタスクだけを昇順・降順・標準順に切り替え"
                onClick={() => toggleSort('map')}
              >
                Map {columnSort?.key === 'map' ? (columnSort.direction === 1 ? '↑' : '↓') : '↕'}
              </button>
            </th>
            <th className="px-3 py-2.5 font-normal">概要</th>
            <th className="px-3 py-2.5 font-normal">FiR</th>
            <th
              className="p-0 text-right font-normal"
              aria-sort={
                columnSort?.key === 'reputation'
                  ? columnSort.direction === 1
                    ? 'ascending'
                    : 'descending'
                  : 'none'
              }
            >
              <button
                type="button"
                className="block h-full w-full px-3 py-2.5 text-right hover:bg-slate-800 hover:text-slate-100"
                title="進行可能なタスクだけを昇順・降順・標準順に切り替え"
                onClick={() => toggleSort('reputation')}
              >
                信頼度{' '}
                {columnSort?.key === 'reputation' ? (columnSort.direction === 1 ? '↑' : '↓') : '↕'}
              </button>
            </th>
            <th className="px-3 py-2.5 text-right font-normal">Wiki</th>
          </tr>
        </thead>
        {sections.map((section) => {
          const expanded =
            section.id === 'available' || revealMatches || openGroups.includes(section.id);
          return (
            <Fragment key={section.id}>
              <tbody>
                {section.id !== 'available' && (
                  <tr
                    className="ui-task-group"
                    data-state={
                      section.id === 'complete'
                        ? 'complete'
                        : section.id === 'unknown'
                          ? 'unknown'
                          : 'locked'
                    }
                  >
                    <td colSpan={7} className="p-0">
                      {revealMatches ? (
                        <div className="flex items-center gap-2 px-3 py-2.5 text-[13px]">
                          {section.label}
                          <span className="text-xs opacity-70">{section.tasks.length}件</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-[13px] hover:brightness-125"
                          aria-expanded={expanded}
                          aria-controls={`group-${section.id}`}
                          onClick={() =>
                            setOpenGroups((ids) =>
                              ids.includes(section.id)
                                ? ids.filter((id) => id !== section.id)
                                : [...ids, section.id],
                            )
                          }
                        >
                          <span aria-hidden="true">
                            {openGroups.includes(section.id) ? '▾' : '▸'}
                          </span>
                          {section.label}
                          <span className="text-xs opacity-70">{section.tasks.length}件</span>
                        </button>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
              <tbody
                id={`group-${section.id}`}
                hidden={!expanded}
                className="divide-y divide-slate-800"
              >
                {expanded && section.tasks.map(renderTask)}
              </tbody>
            </Fragment>
          );
        })}
        <tbody>
          {!tasks.length && (
            <tr>
              <td colSpan={7} className="p-10 text-center text-sm text-slate-500">
                該当するタスクはありません。
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
