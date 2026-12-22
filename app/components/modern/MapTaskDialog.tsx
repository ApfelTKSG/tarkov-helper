'use client';

import Link from 'next/link';
import type { GameSnapshot, GameTask } from '@/src/domain/game';
import { taskRewardLabels } from '@/src/domain/task-presentation';
import TaskDetailDrawer from './TaskDetailDrawer';
import TaskCompletionButton from './TaskCompletionButton';

export default function MapTaskDialog({
  task,
  snapshot,
  mapId,
  onClose,
  onComplete,
  completionDisabled,
}: {
  task: GameTask;
  snapshot: GameSnapshot;
  mapId: string;
  onClose: () => void;
  onComplete: () => void;
  completionDisabled: boolean;
}) {
  const trader = snapshot.traders.find((entry) => entry.id === task.trader);
  const jpWiki = task.story
    ? `https://wikiwiki.jp/eft/ストーリータスク/${encodeURIComponent(task.name)}`
    : trader &&
      `https://wikiwiki.jp/eft/${encodeURIComponent(trader.englishName)}/${encodeURIComponent(task.englishName.replace(/\s*\[PVP ZONE\]$/i, '').trim())}`;
  const name = (id: string) =>
    snapshot.items[id]?.name ?? snapshot.questItems?.[id]?.name ?? `名称不明（${id}）`;
  const keys = [
    ...new Set(
      (task.neededKeys ?? []).filter((entry) => entry.map === mapId).flatMap((entry) => entry.keys),
    ),
  ];
  return (
    <TaskDetailDrawer taskName={task.name} onClose={onClose}>
      <article className="ui-card p-4">
        <header className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-lg font-semibold break-words">{task.name}</h3>
            <p className="text-xs text-[var(--ui-muted)]">
              {task.story
                ? `ストーリー · タスク ${task.story.taskIndex}`
                : [trader?.name, taskRewardLabels(task).experience].filter(Boolean).join(' · ')}
            </p>
          </div>
          <div className="w-20 shrink-0">
            <TaskCompletionButton
              label={task.story ? 'この目標を完了として記録' : 'タスク全体を完了として記録'}
              title={task.story ? 'この目標を完了として記録' : 'タスク全体を完了として記録'}
              disabled={completionDisabled}
              onClick={onComplete}
            />
          </div>
        </header>
        {task.story && (
          <Link
            className="ui-link mb-3 block text-sm underline"
            href={`/story?chapter=${task.story.chapterId}`}
          >
            ストーリー全体の進捗を見る
          </Link>
        )}
        <nav aria-label="タスクのWiki" className="mb-3 flex flex-wrap gap-4 text-sm">
          {task.wikiLink && (
            <a
              className="ui-link inline-flex min-h-11 items-center underline"
              href={task.wikiLink}
              target="_blank"
              rel="noreferrer"
            >
              英語Wiki ↗
            </a>
          )}
          {jpWiki && (
            <a
              className="ui-link inline-flex min-h-11 items-center underline"
              href={jpWiki}
              target="_blank"
              rel="noreferrer"
            >
              日本語Wiki ↗
            </a>
          )}
        </nav>
        {!!keys.length && (
          <p className="mb-3 text-xs text-[var(--ui-muted)]">
            このマップでのタスク全体の鍵候補（目標との対応は未確認）：{keys.map(name).join(' / ')}
          </p>
        )}
        <h4 className="mb-2 text-sm font-semibold">目標</h4>
        <ol
          aria-label={`${task.name} の目標`}
          className="divide-y divide-[var(--ui-line)] border-y border-[var(--ui-line)] text-sm"
        >
          {task.objectives.map((objective) => {
            const maps = objective.maps?.length ? objective.maps : task.map ? [task.map] : [];
            const onMap = maps.includes(mapId);
            const items = objective.questItem
              ? [objective.questItem]
              : objective.items?.length
                ? objective.items
                : objective.item
                  ? [objective.item]
                  : [];
            const planting = ['plantItem', 'plantQuestItem'].includes(objective.type);
            return (
              <li key={objective.id} className="space-y-2 py-3 break-words">
                <p className="text-xs text-[var(--ui-muted)]">
                  {maps
                    .map(
                      (id) =>
                        snapshot.maps.find((map) => map.id === id)?.name ?? '名称不明のマップ',
                    )
                    .join(' / ') || 'マップ指定なし'}
                  {onMap && ' · このマップ'}
                  {objective.optional && ' · 任意'}
                </p>
                <p>
                  {objective.description}
                  {objective.count != null &&
                    objective.count > 1 &&
                    `（必要数：${objective.count}）`}
                </p>
                {!!objective.targetNames?.length && (
                  <p className="text-xs">対象：{[...new Set(objective.targetNames)].join(' / ')}</p>
                )}
                {!!items.length && (
                  <p className="text-xs">
                    {planting ? '持込品' : '対象アイテム'}：{items.map(name).join(' / ')}
                    {objective.count != null && ` × ${objective.count}`}
                  </p>
                )}
                {objective.markerItem && (
                  <p className="text-xs">
                    持込品：{name(objective.markerItem)}
                    {objective.count != null && ` × ${objective.count}`}
                  </p>
                )}
                {objective.foundInRaid && <p className="text-xs">FiR必須</p>}
                {!!objective.requiredKeys?.length && (
                  <p className="text-xs">
                    この目標の鍵：
                    {objective.requiredKeys
                      .filter((group) => group.length)
                      .map((group) => `［${group.map(name).join(' / ')}］`)
                      .join('、')}
                  </p>
                )}
                {objective.originalDescription &&
                  objective.originalDescription !== objective.description && (
                    <details className="text-xs text-[var(--ui-muted)]">
                      <summary className="cursor-pointer py-1">元の目標文</summary>
                      <p>{objective.originalDescription}</p>
                    </details>
                  )}
              </li>
            );
          })}
        </ol>
      </article>
    </TaskDetailDrawer>
  );
}
