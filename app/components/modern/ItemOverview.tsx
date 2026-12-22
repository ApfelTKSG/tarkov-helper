'use client';

import { useCallback, useState } from 'react';
import { useGame } from '@/app/context/GameContext';
import type { GameTask } from '@/src/domain/game';
import { setFirGroupCount } from '@/src/domain/items';
import ApiImage from './ApiImage';
import FirItemDetails from './FirItemDetails';
import Toast from './Toast';
import { COLLECTOR_ID } from './CollectorBadge';
import { firTaskPriority, firItemPriority } from '@/src/domain/fir-priority';
import {
  firCatalog,
  firLoyaltyGroups,
  matchesFirEntry,
  matchingFirItems,
  type FirEntry,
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
  const [saved, setSaved] = useState<number | null>(null);
  const [detailKey, setDetailKey] = useState('');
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
  const detail = entries.find((entry) => entry.key === detailKey);
  const disabled = !ready || !!storageError;
  const saveCount = (entry: FirEntry, total: number) => {
    if (edit((current) => setFirGroupCount(current, entry.demands, total)))
      setSaved((previous) => (previous ?? 0) + 1);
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
              <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-2 px-3 pt-2 sm:px-4">
                {grouped.map((entry) => {
                  const label = firEntryTitle(entry, query, snapshot);
                  const alternatives = entry.items.length > 1;
                  const matches = matchingFirItems(entry, query, snapshot);
                  const iconIds = [...new Set([...matches, ...entry.items])].slice(0, 3);
                  const complete = entry.value >= entry.maximum;
                  const openDetails = () => setDetailKey(entry.key);
                  return (
                    <article
                      key={entry.key}
                      aria-label={`${label} 確保状況`}
                      className={`flex min-h-14 min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--ui-line)] px-2 py-1.5 ${complete ? 'bg-emerald-950/25' : 'bg-[var(--ui-canvas)]/40'}`}
                    >
                      <div className="flex flex-wrap items-center gap-0.5">
                        {iconIds.map((id) => {
                          const item = snapshot.items[id];
                          const name = item?.name ?? id;
                          return (
                            <span key={id} title={name}>
                              <button
                                type="button"
                                disabled={!alternatives && disabled}
                                aria-label={
                                  alternatives
                                    ? `${name} 候補の詳細`
                                    : `${name} ${entry.maximum === 1 ? '確保・取り消し' : '1個追加'}`
                                }
                                aria-haspopup={alternatives ? 'dialog' : undefined}
                                className="grid shrink-0 place-items-center rounded-md p-0.5 enabled:hover:bg-[var(--ui-raised)] disabled:opacity-50"
                                onClick={() => {
                                  if (alternatives) openDetails();
                                  else
                                    saveCount(
                                      entry,
                                      entry.maximum === 1 && complete
                                        ? 0
                                        : Math.min(entry.value + 1, entry.maximum),
                                    );
                                }}
                              >
                                <ApiImage
                                  src={item?.iconLink}
                                  name={name}
                                  className={`object-contain ${alternatives ? 'size-6' : 'size-9'}`}
                                />
                              </button>
                            </span>
                          );
                        })}
                        {entry.items.length > iconIds.length && (
                          <span className="text-xs text-[var(--ui-muted)] tabular-nums">
                            +{entry.items.length - iconIds.length}
                          </span>
                        )}
                      </div>
                      <div className="ml-auto flex items-center gap-2">
                        <div className="flex items-baseline gap-1 text-sm whitespace-nowrap tabular-nums">
                          <input
                            aria-label={`${label} 確保数`}
                            className="ui-item-count w-10 rounded-md border border-[var(--ui-line)] bg-[var(--ui-surface)] py-1 text-center text-base font-semibold disabled:opacity-50"
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={entry.maximum}
                            value={entry.value}
                            disabled={disabled}
                            onChange={(event) => {
                              const total = Number(event.target.value);
                              if (Number.isInteger(total) && total >= 0 && total <= entry.maximum)
                                saveCount(entry, total);
                            }}
                          />
                          <span
                            className={complete ? 'text-emerald-300' : 'text-[var(--ui-muted)]'}
                          >
                            / {entry.maximum}
                          </span>
                        </div>
                        <button
                          type="button"
                          aria-haspopup="dialog"
                          aria-label={`${label} 詳細を開く`}
                          className="ui-link rounded-md px-1.5 py-1 text-xs hover:bg-[var(--ui-raised)]"
                          onClick={openDetails}
                        >
                          詳細
                        </button>
                      </div>
                    </article>
                  );
                })}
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
      {detail && (
        <FirItemDetails
          key={detail.key}
          entry={detail}
          onClose={() => setDetailKey('')}
          onCountChange={(total) => saveCount(detail, total)}
        />
      )}
      {saved !== null && <Toast key={saved} message="確保数を保存しました" onClose={closeToast} />}
    </>
  );
}
