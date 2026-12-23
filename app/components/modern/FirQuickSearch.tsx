'use client';
import Link from 'next/link';
import { useId, useMemo, useRef, useState } from 'react';
import { useGame } from '@/app/context/GameContext';
import { firCatalog, firTaskScope, firQuickRows } from '@/src/domain/fir-catalog';
import ApiImage from './ApiImage';

export default function FirQuickSearch() {
  const { profile, snapshot } = useGame();
  const [query, setQuery] = useState('');
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const catalog = useMemo(
    () => (snapshot ? firCatalog(firTaskScope(snapshot.tasks, profile), profile, snapshot) : []),
    [snapshot, profile],
  );
  if (!snapshot) return null;
  const matching = firQuickRows(catalog, query, profile, snapshot);
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-haspopup="dialog"
        className="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 min-h-12 rounded-full border border-[var(--ui-accent)] bg-[var(--ui-accent)] px-5 text-sm font-semibold text-[var(--ui-canvas)] shadow-lg hover:brightness-110"
      >
        FiR確認
      </button>
      <div
        id={id}
        popover="auto"
        role="dialog"
        aria-label="FiR確認"
        className="fixed inset-auto right-[max(1rem,env(safe-area-inset-right))] bottom-[calc(max(1rem,env(safe-area-inset-bottom))+3.5rem)] m-0 max-h-[min(30rem,calc(100dvh-6rem-env(safe-area-inset-bottom)))] w-[min(24rem,calc(100vw-2rem-env(safe-area-inset-right)))] overflow-y-auto overscroll-contain rounded-xl border border-[var(--ui-line)] bg-[var(--ui-surface)] p-4 text-[var(--ui-text)] shadow-xl"
        onToggle={(event) => {
          if (event.newState === 'open') input.current?.focus({ preventScroll: true });
        }}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">FiR確認</h2>
          <button
            type="button"
            aria-label="FiR簡易検索を閉じる"
            popoverTarget={id}
            popoverTargetAction="hide"
            className="ui-control min-h-11"
          >
            閉じる
          </button>
        </div>
        <input
          ref={input}
          aria-label="FiRアイテム簡易検索"
          className="ui-control min-h-11 w-full"
          placeholder="拾ったアイテムの用途を検索"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {!!query.trim() && (
          <div role="region" aria-label="FiR簡易検索結果" className="mt-3">
            <p aria-live="polite" className="mb-1 text-xs text-[var(--ui-muted)]">
              {matching.length}件 · 未確保数（LL）
            </p>
            <table
              aria-label="FiRアイテムの必要数"
              className="w-full table-fixed text-left text-xs"
            >
              <colgroup>
                <col className="w-12" />
                <col />
                <col className="w-24" />
              </colgroup>
              <thead className="sr-only">
                <tr>
                  <th>アイテム</th>
                  <th>未確保数とLL</th>
                  <th>用途・代替候補</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ui-line)]">
                {matching.slice(0, 8).map((row) => (
                  <tr key={row.key}>
                    <td className="py-2 align-middle" title={row.name}>
                      <ApiImage
                        src={snapshot.items[row.itemId]?.iconLink}
                        name={row.name}
                        className="h-9 w-11 object-contain"
                      />
                    </td>
                    <td className="px-2 py-2 align-middle text-sm">
                      {row.quantities.map((quantity, index) => (
                        <span key={quantity} className="inline-block whitespace-nowrap">
                          {index > 0 && <span className="mx-1">＋</span>}
                          {quantity}
                        </span>
                      ))}
                    </td>
                    <td className="py-2 text-right align-middle text-[var(--ui-muted)]">
                      {row.collector && <span className="block text-amber-200/80">コレクター</span>}
                      {row.alternatives && (
                        <span title="この必要数は同じ目標の候補アイテムで共通です">
                          他のアイテムも可
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!matching.length && <p className="py-3 text-sm">該当するFiRアイテムはありません。</p>}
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
    </>
  );
}
