'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useGame } from '@/app/context/GameContext';
import { firCatalog, firTaskScope, matchesFirEntry, firEntryTitle } from '@/src/domain/fir-catalog';
import { isActionable } from '@/src/domain/trader-dashboard';

export default function FirQuickSearch() {
  const { profile, snapshot, availability } = useGame();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const catalog = useMemo(
    () => (snapshot ? firCatalog(firTaskScope(snapshot.tasks, profile), profile, snapshot) : []),
    [snapshot, profile],
  );
  if (!snapshot) return null;
  const matching = query.trim()
    ? catalog
        .filter((entry) => matchesFirEntry(entry, query, snapshot))
        .sort((a, b) => a.loyalty.rank - b.loyalty.rank || a.title.localeCompare(b.title, 'ja'))
    : [];
  return (
    <div
      className="relative shrink-0"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          setOpen(false);
        }
      }}
    >
      <label className="flex items-center gap-2 text-xs text-[var(--ui-muted)]">
        <span className="shrink-0">FiR確認</span>
        <input
          aria-label="FiRアイテム簡易検索"
          aria-controls={open && query.trim() ? 'fir-quick-results' : undefined}
          className="ui-control min-h-11 min-w-0 flex-1"
          placeholder="拾ったアイテムの用途を検索"
          value={query}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
        />
      </label>
      {open && !!query.trim() && (
        <div
          id="fir-quick-results"
          role="region"
          aria-label="FiR簡易検索結果"
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-[45dvh] overflow-y-auto overscroll-contain rounded border border-[var(--ui-line)] bg-[var(--ui-surface)] p-3 shadow-xl"
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span aria-live="polite">{matching.length}種類 · 必要なLLの目安</span>
            <button
              type="button"
              aria-label="FiR簡易検索を閉じる"
              className="ui-control min-h-11 px-3"
              onClick={() => setOpen(false)}
            >
              閉じる
            </button>
          </div>
          <ul className="divide-y divide-[var(--ui-line)]">
            {matching.slice(0, 8).map((entry) => {
              const current = entry.demands.some((demand) => {
                if (
                  (profile.objectiveCounts[`${demand.taskId}:${demand.objectiveId}`] ?? 0) >=
                  demand.count
                )
                  return false;
                const task = snapshot.tasks.find((task) => task.id === demand.taskId);
                return task && isActionable(task, profile, availability(task));
              });
              return (
                <li key={entry.key} className="space-y-1 py-3 text-xs">
                  <p className="line-clamp-2 text-sm font-medium">
                    {firEntryTitle(entry, query, snapshot)}
                  </p>
                  <p>
                    用途の目安：<strong>{entry.loyalty.uses}</strong> ·{' '}
                    {entry.maximum - entry.value > 0
                      ? `未確保 ${entry.maximum - entry.value}個`
                      : '確保済み'}
                  </p>
                  {entry.items.length > 1 && (
                    <p className="text-[var(--ui-muted)]">候補のいずれかを合計 {entry.maximum}個</p>
                  )}
                  {current && <p className="text-[var(--ui-accent)]">今進められるタスクで必要</p>}
                  <p
                    className="line-clamp-2 text-[var(--ui-muted)]"
                    title={entry.demands.map((demand) => demand.taskName).join(' / ')}
                  >
                    {[...new Set(entry.demands.map((demand) => demand.taskName))].join(' / ')}
                  </p>
                </li>
              );
            })}
          </ul>
          {!matching.length && (
            <p className="py-3 text-sm">未完了タスクのFiR納品要求は見つかりませんでした。</p>
          )}
          <p className="text-xs text-[var(--ui-muted)]">
            現在の設定・収録データにあるタスク納品が対象です。LLは前提条件などで前後します。
          </p>
          <Link
            href={`/fir?query=${encodeURIComponent(query)}`}
            className="ui-link mt-2 inline-flex min-h-11 items-center text-sm underline"
          >
            {matching.length > 8
              ? `残り${matching.length - 8}件もFiRページで確認`
              : 'FiRページで詳しく確認'}{' '}
            ↗
          </Link>
        </div>
      )}
    </div>
  );
}
