'use client';

import Link from 'next/link';
import { useGame } from '@/app/context/GameContext';
import { visibleMap } from '@/src/domain/maps';
import { matchesPrestige } from '@/src/domain/prestige';
import { visibleTrader } from '@/src/domain/traders';
import { mapTaskCounts } from '@/src/domain/map-task-counts';
import ApiImage from './ApiImage';
import { storyMapRows } from '@/src/domain/story';

// Existing in-game location banners, kept at a fixed revision for this design prototype.
const photoRoot =
  'https://raw.githubusercontent.com/RatScanner/RatScannerData/1bfbdafd70400bb7ead707e55ff75d7689399b4b/banner';
const photoMaps = new Set([
  '55f2d3fd4bdc2d5f408b4567',
  '56f40101d2720b2a4d8b45d6',
  '5704e3c2d2720bac5b8b4567',
  '5704e4dad2720bb55b8b4567',
  '5704e554d2720bac5b8b456e',
  '5704e5fad2720bc05b8b4567',
  '5714dbc024597771384a510d',
  '5714dc692459777137212e12',
  '5b0fc42d86f7744a585f9105',
  '653e6760052c01c1c805532f',
]);

export default function MapOverview() {
  const { snapshot, profile, availability } = useGame();
  if (!snapshot) return null;
  const tasks = snapshot.tasks.filter(
    (task) =>
      matchesPrestige(task, profile.prestige) &&
      snapshot.traders.some((trader) => trader.id === task.trader && visibleTrader(trader)),
  );
  const counts = mapTaskCounts(tasks, profile, availability);
  for (const task of storyMapRows(profile, snapshot))
    for (const map of task.objectives[0].maps ?? []) counts.set(map, (counts.get(map) ?? 0) + 1);
  const maps = snapshot.maps.filter(visibleMap);
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">どこへ行きますか？</h1>
        <p className="text-sm text-[var(--ui-muted)]">
          マップを選んで、今回のレイドで進めるタスクを確認。
        </p>
      </div>
      <ul
        aria-label="出撃先のマップ"
        className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-3 xl:grid-cols-4 sm:gap-x-5"
      >
        {maps.map((map) => {
          const count = counts.get(map.id) ?? 0;
          return (
            <li key={map.id} className="min-w-0">
              <Link
                href={`/maps?map=${encodeURIComponent(map.id)}`}
                className="group block h-full overflow-hidden rounded border border-[var(--ui-line)] bg-[var(--ui-surface)] transition-colors hover:border-[var(--ui-accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--ui-accent)]"
                aria-label={`${map.name}：進行可能なタスク ${count}件を確認`}
              >
                <div className="relative aspect-[16/9] overflow-hidden border-b border-[var(--ui-line)] bg-[var(--ui-canvas)]">
                  {photoMaps.has(map.id) ? (
                    <ApiImage
                      src={`${photoRoot}/${map.id}.png`}
                      name={`${map.name} の風景`}
                      className="h-full w-full object-cover opacity-90 transition-opacity group-hover:opacity-100"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-[var(--ui-muted)]">
                      写真準備中
                    </div>
                  )}
                </div>
                <div className="space-y-3 px-3 py-3 sm:px-4">
                  <div className="flex min-h-12 items-start justify-between gap-2 sm:min-h-7">
                    <h2 className="text-base leading-6 font-semibold break-words">{map.name}</h2>
                    <span
                      aria-hidden="true"
                      className="text-[var(--ui-muted)] group-hover:text-[var(--ui-accent)]"
                    >
                      →
                    </span>
                  </div>
                  <p className="flex items-baseline justify-between gap-2 text-xs text-[var(--ui-muted)] sm:text-sm">
                    <span>進行可能なタスク</span>
                    <span className="text-base text-[var(--ui-text)] tabular-nums">
                      {count}
                      <span className="ml-1 text-xs text-[var(--ui-muted)]">件</span>
                    </span>
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="space-y-2 border-t border-[var(--ui-line)] pt-4 text-xs text-[var(--ui-muted)]">
        <p>
          条件を満たしたタスクは自動的に進行可能として表示します。完了・失敗したタスクは件数に含みません。
        </p>
        <p>
          写真 © Battlestate Games ·{' '}
          <a
            className="underline"
            href="https://github.com/RatScanner/RatScannerData/blob/1bfbdafd70400bb7ead707e55ff75d7689399b4b/THIRD_PARTY_NOTICES.md"
            target="_blank"
            rel="noreferrer"
          >
            素材の出典
          </a>
        </p>
      </div>
    </div>
  );
}
