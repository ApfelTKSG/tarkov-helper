'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { GameTask, GameTrader } from '@/src/domain/game';
import { useGame } from '@/app/context/GameContext';
import {
  isActionable,
  countCohortLabel,
  loyaltyGoal,
  standingReward,
  taskUnlockImpact,
  unlockMilestones,
} from '@/src/domain/trader-dashboard';
import { matchesTask } from '@/src/domain/task-view';
import { visibleMap } from '@/src/domain/maps';
import { toggleTaskCompletion } from '@/src/domain/task-reputation';
import { traderNameToSlug } from '@/app/lib/traderSlug';
import { matchesPrestige } from '@/src/domain/prestige';
import Toast from './Toast';
import TaskTable from './TaskTable';
import TaskDialog from './TaskDialog';
import ApiImage from './ApiImage';

const taskFilters = [
  ['all', 'すべて'],
  ['available', '進行可能'],
  ['favorite', 'お気に入り'],
  ['complete', '完了'],
] as const;
type TaskFilter = (typeof taskFilters)[number][0];

const control = 'ui-control';
const number = (value: number) => value.toLocaleString('ja-JP', { maximumFractionDigits: 3 });

export default function TraderDashboard({
  trader,
  tasks,
  linkedTask,
  onClearLinked,
}: {
  trader: GameTrader;
  tasks: GameTask[];
  linkedTask?: GameTask;
  onClearLinked: () => void;
}) {
  const { profile, snapshot, availability, edit, ready, storageError } = useGame();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [detailId, setDetailId] = useState('');
  const detailTrigger = useRef<HTMLButtonElement>(null);
  const [highlight, setHighlight] = useState<{
    key: string;
    taskIds: string[];
    label: string;
  } | null>(null);
  useEffect(() => {
    if (!highlight) return;
    const timer = setTimeout(() => setHighlight(null), 10_000);
    return () => clearTimeout(timer);
  }, [highlight]);
  const [toast, setToast] = useState<{ id: number; message: string; undoTask?: GameTask } | null>(
    null,
  );
  const toastId = useRef(0);
  const reputationChanged = useRef(false);
  const closeToast = useCallback(() => setToast(null), []);
  if (!snapshot) return null;
  const notify = (message: string, undoTask?: GameTask) =>
    setToast({ id: ++toastId.current, message, undoTask });
  const disabled = !ready || !!storageError;
  const results = new Map(snapshot.tasks.map((task) => [task.id, availability(task)]));
  const evaluate = (task: GameTask) => results.get(task.id)!;
  const available = tasks.filter((task) => isActionable(task, profile, evaluate(task)));
  const completed = tasks.filter((task) => profile.tasks[task.id] === 'complete');
  const favorites = tasks.filter(
    (task) => profile.tasks[task.id] !== 'complete' && profile.favorites.includes(task.id),
  );
  const byFilter = { all: tasks, available, favorite: favorites, complete: completed };
  const detailTask = snapshot.tasks.find((task) => task.id === detailId);
  const goal = loyaltyGoal(trader, profile, available);
  const milestones = unlockMilestones(tasks, profile, evaluate);
  const hasAvailable = (ids: string[]) =>
    snapshot.tasks.some(
      (task) =>
        ids.includes(task.id) &&
        matchesPrestige(task, profile.prestige) &&
        isActionable(task, profile, evaluate(task)),
    );
  const nextUnlock =
    milestones.find((milestone) => hasAvailable(milestone.taskIds)) ?? milestones[0];
  const focusIds = linkedTask ? [linkedTask.id] : null;
  const cohortLabel = nextUnlock ? countCohortLabel(nextUnlock.taskIds, snapshot.tasks) : '';
  const needle = query.normalize('NFKC').trim().toLocaleLowerCase();
  const visibleTasks = (
    focusIds
      ? snapshot.tasks.filter(
          (task) => focusIds.includes(task.id) && matchesPrestige(task, profile.prestige),
        )
      : byFilter[filter]
  )
    .filter(
      (task) =>
        matchesTask(task, query, snapshot) ||
        (!!needle &&
          snapshot.maps
            .filter(visibleMap)
            .some(
              (map) =>
                `${map.name} ${map.englishName}`
                  .normalize('NFKC')
                  .toLocaleLowerCase()
                  .includes(needle) &&
                (task.map === map.id ||
                  task.objectives.some((objective) => objective.maps?.includes(map.id))),
            )),
    )
    .sort((a, b) => {
      const order =
        Number(isActionable(b, profile, evaluate(b))) -
        Number(isActionable(a, profile, evaluate(a)));
      if (order) return order;
      const first = taskUnlockImpact(a.id, milestones),
        second = taskUnlockImpact(b.id, milestones);
      return (
        (first.nearest ?? Infinity) - (second.nearest ?? Infinity) ||
        second.count - first.count ||
        standingReward(b, trader.id) - standingReward(a, trader.id) ||
        a.name.localeCompare(b.name)
      );
    });
  const showCandidates = (key: string, ids: string[], label: string) => {
    onClearLinked();
    setFilter('all');
    setQuery('');
    const taskIds = available.filter((task) => ids.includes(task.id)).map((task) => task.id);
    setHighlight((current) =>
      current?.key === key || !taskIds.length ? null : { key, taskIds, label },
    );
  };
  const markComplete = (task: GameTask) => {
    const wasComplete = profile.tasks[task.id] === 'complete';
    if (edit((p) => toggleTaskCompletion(p, task)))
      notify(
        `${task.name}：${wasComplete ? '完了を取り消しました' : '完了を記録しました'}`,
        wasComplete ? undefined : task,
      );
  };

  return (
    <div className="flex flex-1 flex-col gap-4 lg:min-h-0">
      <section
        aria-label="トレーダーの進捗"
        className="grid shrink-0 items-stretch gap-3 md:grid-cols-2 xl:grid-cols-[minmax(19rem,1.15fr)_minmax(0,1fr)_minmax(0,1fr)]"
      >
        <div className="ui-card flex flex-wrap items-center gap-3 px-3 py-3 sm:px-4">
          <ApiImage
            src={trader.imageLink}
            name=""
            className="size-12 shrink-0 rounded-lg border border-[var(--ui-line)] bg-[var(--ui-canvas)] object-cover sm:size-14"
          />
          <div className="min-w-0 flex-1">
            <h1 className="text-xl leading-tight font-semibold tracking-tight sm:text-2xl">
              {trader.name}
            </h1>
            <span className="ui-badge mt-1 text-[var(--ui-accent)]">
              {goal.current.level === undefined
                ? 'LL 未確定'
                : goal.current.level === 0
                  ? '未解放'
                  : `LL ${goal.current.level}`}
            </span>
          </div>
          <label className="grid gap-1 text-xs text-[var(--ui-muted)]">
            信頼度
            <input
              aria-label={`${trader.name} 現在の信頼度`}
              type="number"
              step="0.01"
              placeholder="未入力"
              className={`${control} w-20 text-slate-100`}
              value={goal.current.reputation ?? ''}
              disabled={disabled}
              onChange={(event) => {
                const reputation =
                  event.target.value === '' ? undefined : Number(event.target.value);
                if (reputation === undefined || Number.isFinite(reputation)) {
                  if (
                    edit((p) => ({
                      ...p,
                      traders: {
                        ...p.traders,
                        [trader.id]: { ...p.traders[trader.id], reputation },
                      },
                    }))
                  )
                    reputationChanged.current = true;
                }
              }}
              onBlur={() => {
                if (reputationChanged.current) {
                  notify('信頼度を保存しました');
                  reputationChanged.current = false;
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.currentTarget.blur();
              }}
            />
          </label>
          <Link
            href={`/traders/${traderNameToSlug(trader.englishName)}/fir`}
            className="ui-link shrink-0 text-xs hover:underline"
          >
            FiR一覧 ↗
          </Link>
        </div>
        {goal.target && (
          <button
            type="button"
            className="ui-card flex min-h-20 flex-col items-start justify-center gap-1 px-4 py-3 text-left enabled:hover:border-[var(--ui-accent)] aria-pressed:border-[var(--ui-accent)]"
            disabled={!goal.minimumTasks}
            aria-pressed={highlight?.key === 'reputation'}
            title={
              goal.minimumTasks
                ? `押すと今できる候補を10秒間強調します。その中から${goal.minimumTasks}件で不足分の信頼度を稼げます。PMCレベルなどは別条件です。`
                : goal.reputationGap === undefined
                  ? '現在の信頼度を入力すると候補を表示します。'
                  : goal.reputationGap === 0
                    ? '必要な信頼度は達成済みです。'
                    : '今できるタスクだけでは不足分の信頼度を満たせません。'
            }
            onClick={() =>
              showCandidates(
                'reputation',
                goal.choices.map((task) => task.id),
                `強調した候補${goal.choices.length}件から${goal.minimumTasks}件で必要な信頼度を確保`,
              )
            }
          >
            <span className="text-xs text-[var(--ui-muted)]">LL {goal.target.level}まで</span>
            <strong className="text-base font-semibold text-[var(--ui-accent)] tabular-nums">
              {goal.reputationGap === undefined
                ? '信頼度を入力'
                : goal.reputationGap === 0
                  ? '信頼度達成'
                  : `信頼度 あと${number(goal.reputationGap)}`}
            </strong>
            {goal.playerLevelGap !== undefined && goal.playerLevelGap > 0 && (
              <span className="text-xs text-[var(--ui-muted)]">
                PMC あと{goal.playerLevelGap}レベル
              </span>
            )}
            {goal.playerLevelGap === undefined && (
              <span className="text-amber-200">PMCレベル未入力</span>
            )}
            {goal.minimumTasks !== undefined && goal.minimumTasks > 0 && (
              <span className="text-xs text-slate-400">
                信頼度を稼ぐ候補から {goal.minimumTasks}件
              </span>
            )}
          </button>
        )}
        {nextUnlock && (
          <button
            type="button"
            className="ui-card flex min-h-20 flex-col items-start justify-center gap-1 px-4 py-3 text-left enabled:hover:border-[var(--ui-accent)] aria-pressed:border-[var(--ui-accent)]"
            disabled={!hasAvailable(nextUnlock.taskIds)}
            aria-pressed={highlight?.key === nextUnlock.key}
            title={`${nextUnlock.targets.map(({ task }) => task.name).join(' / ')} の完了数条件。押すとカウント対象の未完了タスクを10秒間強調します。他の解放条件が残る場合があります。`}
            onClick={() =>
              showCandidates(
                nextUnlock.key,
                nextUnlock.taskIds.filter((id) => profile.tasks[id] !== 'complete'),
                `${cohortLabel}の完了数にカウント`,
              )
            }
          >
            <span className="text-xs text-[var(--ui-muted)]">次のタスク解放まで</span>
            <strong className="text-base font-semibold text-[var(--ui-accent)] tabular-nums">
              あと{nextUnlock.remaining}件
            </strong>
            <span className="text-xs text-[var(--ui-muted)]">{cohortLabel}</span>
          </button>
        )}
      </section>
      <section
        aria-labelledby="trader-tasks-title"
        className="ui-card flex min-w-0 flex-1 flex-col lg:min-h-0"
      >
        <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-[var(--ui-line)] p-3 sm:px-4">
          <h2 id="trader-tasks-title" className="mr-auto text-base font-semibold">
            タスク
          </h2>
          <span role="status" className="text-xs text-[var(--ui-muted)] tabular-nums">
            {visibleTasks.length}件表示
          </span>
          <div className="flex min-w-0 flex-[1_1_100%] flex-wrap items-center gap-2">
            <input
              type="search"
              aria-label="タスク・アイテム検索"
              className={`${control} min-h-10 min-w-0 flex-[1_1_14rem] rounded-lg`}
              placeholder="タスク・アイテム・マップを検索"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <div
              role="group"
              aria-label="タスクの表示範囲"
              className="flex max-w-full flex-wrap gap-1 rounded-lg bg-[var(--ui-canvas)] p-1"
            >
              {taskFilters.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={!focusIds && filter === id}
                  className="flex min-h-8 items-center gap-1.5 rounded-md px-2 text-xs text-[var(--ui-muted)] hover:text-[var(--ui-text)] aria-pressed:bg-[var(--ui-raised)] aria-pressed:text-[var(--ui-accent)] sm:px-3"
                  onClick={() => {
                    onClearLinked();
                    setFilter(id);
                    setHighlight(null);
                  }}
                >
                  {label}
                  <span className="tabular-nums">{byFilter[id].length}</span>
                </button>
              ))}
            </div>
          </div>
          {focusIds && (
            <button
              type="button"
              className="text-xs text-sky-300 hover:underline"
              onClick={() => {
                onClearLinked();
              }}
            >
              絞り込み解除 ×
            </button>
          )}
          <span role="status" className="sr-only">
            {highlight && `${highlight.label} · 10秒間強調`}
          </span>
          {highlight && (
            <button type="button" className="ui-link text-xs" onClick={() => setHighlight(null)}>
              強調を解除 ×
            </button>
          )}
        </div>
        <TaskTable
          tasks={visibleTasks}
          reputationTrader={trader.id}
          highlightedTaskIds={highlight?.taskIds}
          revealMatches={!!needle || !!focusIds || filter === 'favorite' || filter === 'complete'}
          onOpenTask={(task, trigger) => {
            detailTrigger.current = trigger;
            setDetailId(task.id);
          }}
          onComplete={markComplete}
          onSaved={notify}
        />
      </section>
      {detailTask && (
        <TaskDialog
          key={detailTask.id}
          task={detailTask}
          sidePanel
          onTaskLink={(task) => {
            if (task.trader !== trader.id) return false;
            setDetailId(task.id);
            return true;
          }}
          onClose={() => {
            setDetailId('');
            requestAnimationFrame(() => detailTrigger.current?.focus());
          }}
        />
      )}
      {toast && (
        <Toast
          key={toast.id}
          message={toast.message}
          onClose={closeToast}
          action={
            toast.undoTask && profile.tasks[toast.undoTask.id] === 'complete'
              ? {
                  label: '取り消す',
                  onClick: () => {
                    const task = toast.undoTask!;
                    if (
                      edit((p) =>
                        p.tasks[task.id] === 'complete' ? toggleTaskCompletion(p, task) : p,
                      )
                    )
                      notify('完了の記録を取り消しました');
                  },
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
