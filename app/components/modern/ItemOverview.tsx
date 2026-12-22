'use client';

import Link from 'next/link';
import { useCallback, useState } from 'react';
import { useGame } from '@/app/context/GameContext';
import type { GameTask } from '@/src/domain/game';
import { setFirGroupCount } from '@/src/domain/items';
import ItemCounter from './ItemCounter';
import Toast from './Toast';
import { COLLECTOR_ID } from './CollectorBadge';
import { traderNameToSlug } from '@/app/lib/traderSlug';
import { firTaskPriority, firItemPriority } from '@/src/domain/fir-priority';
import {
  firCatalog,
  firLoyaltyGroups,
  matchesFirEntry,
  firTaskLoyalty,
  firEntryTitle,
} from '@/src/domain/fir-catalog';
import { compareLockRank } from '@/src/domain/task-groups';

export default function ItemOverview({
  tasks,
  query = '',
  remainingOnly = false,
}: {
  tasks: GameTask[];
  query?: string;
  remainingOnly?: boolean;
}) {
  const { snapshot, profile, availability, edit, storageError, ready } = useGame();
  const [saved, setSaved] = useState<{ key: number; message: string } | null>(null);
  const closeToast = useCallback(() => setSaved(null), []);
  if (!snapshot) return null;
  // Retain secured objectives for checking and undoing; preserve existing task allocation keys.
  const priorities = new Map(
    tasks.map((task) => [task.id, firTaskPriority(task, profile, snapshot, availability(task))]),
  );
  const entries = firCatalog(tasks, profile, snapshot).map((entry) => ({
    ...entry,
    priority: firItemPriority(
      entry.demands,
      priorities,
      profile,
      entry.value >= entry.maximum,
      COLLECTOR_ID,
      entry.loyalty.rank,
    ),
  }));
  const visible = entries
    .filter(
      (entry) =>
        (!remainingOnly || entry.value < entry.maximum) && matchesFirEntry(entry, query, snapshot),
    )
    .sort(
      (a, b) =>
        a.loyalty.rank - b.loyalty.rank ||
        compareLockRank(a.priority.rank, b.priority.rank) ||
        a.title.localeCompare(b.title, 'ja'),
    );
  const taskLink = (id: string) => {
    const task = snapshot.tasks.find((task) => task.id === id);
    const trader = snapshot.traders.find((trader) => trader.id === task?.trader);
    return trader ? `/traders/${traderNameToSlug(trader.englishName)}#task-${id}` : '/';
  };
  return (
    <>
      <div className="flex shrink-0 items-center justify-between gap-3 px-3 py-2 text-xs text-slate-400 sm:px-4">
        <span>{visible.length}種類</span>
        <span>
          確保済み{' '}
          <span className="tabular-nums text-slate-200">
            {entries.filter((entry) => entry.value >= entry.maximum).length} / {entries.length}
          </span>{' '}
          種類
        </span>
      </div>
      <div
        role="region"
        aria-label="FiRアイテム（スクロール）"
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-b-xl [scrollbar-gutter:stable]"
      >
        {firLoyaltyGroups.map((group) => {
          const grouped = visible.filter((entry) => entry.loyalty.group === group.id);
          if (!grouped.length) return null;
          return (
            <section key={group.id} aria-label={`${group.label}のFiRアイテム`} className="mb-4">
              <h2 className="sticky top-0 z-10 border-y border-[var(--ui-line)] bg-[var(--ui-surface)] px-3 py-2 text-sm font-semibold sm:px-4">
                {group.label}
                <span className="ml-2 text-xs font-normal text-[var(--ui-muted)]">
                  {grouped.length}種類
                </span>
              </h2>
              <div className="grid items-start gap-x-5 px-3 sm:grid-cols-2 sm:px-4 xl:grid-cols-3 2xl:grid-cols-4">
                {grouped.map((entry) => (
                  <article
                    key={entry.key}
                    aria-label={`${firEntryTitle(entry, query, snapshot)} 確保状況`}
                    className={`min-w-0 border-b border-slate-700 py-3 ${entry.value >= entry.maximum ? 'bg-emerald-950/20' : ''}`}
                  >
                    <ItemCounter
                      compact
                      choicesPopover
                      items={entry.items}
                      label={
                        entry.items.length > 1
                          ? `${entry.demands[0].taskName} ${entry.demands[0].objectiveId}`
                          : entry.title
                      }
                      value={entry.value}
                      maximum={entry.maximum}
                      disabled={!ready || !!storageError}
                      onChange={(total) => {
                        if (edit((p) => setFirGroupCount(p, entry.demands, total)))
                          setSaved({ key: Date.now(), message: '確保数を保存しました' });
                      }}
                      heading={
                        <h3
                          className="truncate text-sm font-medium"
                          title={firEntryTitle(entry, query, snapshot)}
                        >
                          {entry.priority.favorite && (
                            <span className="mr-1 text-amber-300" title="★を付けたタスクで必要">
                              ★
                            </span>
                          )}
                          {firEntryTitle(entry, query, snapshot)}
                        </h3>
                      }
                    />
                    {entry.items.length > 1 && query.trim() && (
                      <p className="mt-1 text-xs text-[var(--ui-muted)]">
                        候補のいずれか合計 {entry.maximum}個
                      </p>
                    )}
                    <p className="mt-2 text-xs text-[var(--ui-muted)]">
                      用途の目安：{entry.loyalty.uses}
                    </p>
                    {entry.demands.some(
                      (demand) =>
                        (profile.objectiveCounts[`${demand.taskId}:${demand.objectiveId}`] ?? 0) <
                          demand.count && priorities.get(demand.taskId)?.rank[0] === 0,
                    ) && (
                      <p className="mt-1 text-xs text-[var(--ui-accent)]">
                        今進められるタスクで必要
                      </p>
                    )}
                    <details className="mt-2 text-xs">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-slate-400 hover:text-slate-100">
                        <span>
                          必要タスク {new Set(entry.demands.map((demand) => demand.taskId)).size}件
                          ▾
                        </span>
                        {entry.demands.some((demand) => demand.taskId === COLLECTOR_ID) && (
                          <span className="text-[11px] text-amber-200/80">Collector</span>
                        )}
                      </summary>
                      <ul className="mt-2 space-y-2">
                        {entry.demands.map((demand) => (
                          <li
                            key={`${demand.taskId}:${demand.objectiveId}`}
                            className="flex justify-between gap-2"
                          >
                            <button
                              type="button"
                              aria-label={`${demand.taskName} お気に入り`}
                              aria-pressed={profile.favorites.includes(demand.taskId)}
                              disabled={
                                !ready ||
                                !!storageError ||
                                profile.tasks[demand.taskId] === 'complete'
                              }
                              className={`shrink-0 ${profile.favorites.includes(demand.taskId) ? 'text-amber-300' : 'text-slate-500 hover:text-slate-200'} disabled:opacity-40`}
                              onClick={() => {
                                if (
                                  edit((p) => ({
                                    ...p,
                                    favorites: p.favorites.includes(demand.taskId)
                                      ? p.favorites.filter((id) => id !== demand.taskId)
                                      : [...p.favorites, demand.taskId],
                                  }))
                                )
                                  setSaved({
                                    key: Date.now(),
                                    message: 'タスクのお気に入りを保存しました',
                                  });
                              }}
                            >
                              {profile.favorites.includes(demand.taskId) ? '★' : '☆'}
                            </button>
                            <Link
                              className="ui-link min-w-0 flex-1 truncate hover:underline"
                              href={taskLink(demand.taskId)}
                            >
                              {demand.taskName} ↗{' '}
                              <span className="text-[var(--ui-muted)]">
                                {demand.taskId === COLLECTOR_ID
                                  ? 'Collector'
                                  : (() => {
                                      const task = snapshot.tasks.find(
                                        (task) => task.id === demand.taskId,
                                      );
                                      const level = task ? firTaskLoyalty(task, snapshot.tasks) : 0;
                                      return level ? `LL${level}` : 'LL要確認';
                                    })()}
                              </span>
                            </Link>
                            <span className="shrink-0 tabular-nums text-slate-400">
                              ×{demand.count}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
        {!visible.length && (
          <p className="py-12 text-center text-sm text-slate-400">
            {entries.length
              ? '条件に合うアイテムはありません。'
              : '必要なFiRアイテムはありません。'}
          </p>
        )}
      </div>
      {saved && <Toast key={saved.key} message={saved.message} onClose={closeToast} />}
    </>
  );
}
