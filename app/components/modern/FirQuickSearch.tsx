'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useGame } from '@/app/context/GameContext';
import { firCatalog, firTaskScope, firQuickRows } from '@/src/domain/fir-catalog';
import ApiImage from './ApiImage';

export default function FirQuickSearch() {
  const { profile, snapshot } = useGame();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const catalog = useMemo(
    () => (snapshot ? firCatalog(firTaskScope(snapshot.tasks, profile), profile, snapshot) : []),
    [snapshot, profile],
  );
  if (!snapshot) return null;
  const matching = firQuickRows(catalog, query, profile, snapshot);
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
            <span aria-live="polite">{matching.length}件 · 未確保数（LL）</span>
            <button
              type="button"
              aria-label="FiR簡易検索を閉じる"
              className="ui-control min-h-11 px-3"
              onClick={() => setOpen(false)}
            >
              閉じる
            </button>
          </div>
          <table aria-label="FiRアイテムの必要数" className="w-full table-fixed text-left text-xs">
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
  );
}
