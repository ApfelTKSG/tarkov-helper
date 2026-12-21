'use client';

import Link from 'next/link';
import { useGame } from '@/app/context/GameContext';
import { isTraderTaskAssumedAvailable } from '@/src/domain/trader-dashboard';
import type { GameTask } from '@/src/domain/game';
import { taskFirEntries } from '@/src/domain/task-row';
import ItemCounter from './ItemCounter';
import type { TaskState } from '@/src/domain/progression';
import { traderNameToSlug } from '@/app/lib/traderSlug';
import { changeTaskState } from '@/src/domain/task-reputation';
import CollectorBadge, { COLLECTOR_ID } from './CollectorBadge';
import { taskVariantLabel } from '@/src/domain/task-variant';
import { taskGraphStatus, taskRewardLabels } from '@/src/domain/task-presentation';
import { setTaskAvailability, type TaskAvailabilityChoice } from '@/src/domain/task-availability';

export const stateNames: Record<TaskState, string> = {
  unstarted: '未受注',
  active: '受注中',
  complete: '完了',
  failed: '失敗',
};
const availabilityNames = {
  eligible: '条件を満たす',
  blocked: '条件未達',
  unknown: '要確認',
};
const control = 'rounded border border-slate-600 bg-slate-900 px-2 py-1';

export default function TaskPanel({
  task,
  onTaskLink,
  assumeUnknownAvailable = false,
}: {
  task: GameTask;
  assumeUnknownAvailable?: boolean;
  onTaskLink?: (task: GameTask) => boolean;
}) {
  const { profile, snapshot, edit, availability, ready, storageError } = useGame();
  const result = availability(task);
  const assumed = assumeUnknownAvailable && isTraderTaskAssumedAvailable(task, profile, result);
  const needsManualConfirmation =
    result.conditions.some((condition) => condition.state === 'unknown') &&
    !result.conditions.some((condition) => condition.state === 'unmet');
  const favorite = profile.tasks[task.id] !== 'complete' && profile.favorites.includes(task.id);
  const taskState = profile.tasks[task.id] ?? 'unstarted';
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
  const resolveName = (reference?: string) =>
    snapshot?.tasks.find((t) => t.id === reference)?.name ??
    snapshot?.traders.find((t) => t.id === reference)?.name ??
    '';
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
          <h3 className="text-lg font-semibold">
            {task.name} {task.id === COLLECTOR_ID && <CollectorBadge />}
          </h3>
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
      {(assumed || (taskState === 'unstarted' && result.state !== 'eligible')) && (
        <p
          className={`text-xs ${assumed || result.state === 'unknown' ? 'text-amber-200' : 'text-red-300'}`}
        >
          {assumed ? '条件不明 · 進行可能として扱います' : availabilityNames[result.state]}
        </p>
      )}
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
      <details>
        <summary className="cursor-pointer text-sm text-[var(--ui-muted)] hover:text-[var(--ui-text)]">
          解放条件・状態
        </summary>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          {(taskState !== 'unstarted' || result.state === 'eligible' || assumed) && (
            <label className="flex items-center gap-2">
              タスク状態
              <select
                aria-label={`${task.name} 状態`}
                className={control}
                value={taskState === 'unstarted' ? 'active' : taskState}
                disabled={!ready || !!storageError}
                onChange={(event) =>
                  edit((current) => changeTaskState(current, task, event.target.value as TaskState))
                }
              >
                {Object.entries(stateNames)
                  .filter(([state]) => state !== 'unstarted')
                  .map(([state, name]) => (
                    <option key={state} value={state}>
                      {name}
                    </option>
                  ))}
              </select>
            </label>
          )}
          {!assumed && (
            <label className="flex flex-wrap items-center gap-2">
              {needsManualConfirmation ? 'ゲーム内の表示' : '受注条件'}
              <select
                aria-label={`${task.name} ${needsManualConfirmation ? 'ゲーム内の表示' : '受注条件'}`}
                className={control}
                value={
                  profile.taskAvailabilityOverrides?.[task.id] === 'available'
                    ? 'available'
                    : 'automatic'
                }
                disabled={!ready || !!storageError}
                onChange={(event) =>
                  edit((current) =>
                    setTaskAvailability(
                      current,
                      task,
                      event.target.value as TaskAvailabilityChoice,
                    ),
                  )
                }
              >
                <option value="automatic">
                  {needsManualConfirmation ? '出ていない' : '自動判定'}
                </option>
                <option value="available">
                  {needsManualConfirmation ? '出ている' : '条件を無視'}
                </option>
              </select>
            </label>
          )}
        </div>
        {!assumed && (
          <p className="mt-2 text-xs text-[var(--ui-muted)]">
            受注条件を切り替えると、現在の完了・失敗・受注記録が解除されます。
          </p>
        )}
        <ul className="my-2 space-y-2 text-sm">
          {result.conditions.map((condition, index) => {
            const referenced = snapshot?.tasks.find((t) => t.id === condition.reference);
            const trader = referenced && snapshot?.traders.find((t) => t.id === referenced.trader);
            const opaque = ['globalVariable', 'dialogue'].includes(condition.kind);
            return (
              <li
                key={index}
                className={
                  condition.state === 'met'
                    ? 'text-emerald-300'
                    : condition.state === 'unmet'
                      ? 'text-red-300'
                      : 'text-amber-300'
                }
              >
                {condition.state === 'met' ? '✓' : condition.state === 'unmet' ? '×' : '?'}{' '}
                {resolveName(condition.reference)} {condition.message}
                {referenced && trader && (
                  <Link
                    className="ml-2 text-sky-300 underline"
                    href={`/traders/${traderNameToSlug(trader.englishName)}#task-${referenced.id}`}
                    onNavigate={(event) => {
                      if (onTaskLink?.(referenced)) event.preventDefault();
                    }}
                  >
                    前提を見る
                  </Link>
                )}
                {opaque && condition.reference && (
                  <select
                    aria-label={`${task.name} ${condition.kind} 確認`}
                    className={`${control} ml-2 text-white`}
                    value={
                      profile.confirmedRequirements?.[condition.reference] === undefined
                        ? ''
                        : String(profile.confirmedRequirements[condition.reference])
                    }
                    disabled={!!storageError}
                    onChange={(e) =>
                      edit((p) => ({
                        ...p,
                        confirmedRequirements: {
                          ...p.confirmedRequirements,
                          [condition.reference!]:
                            e.target.value === '' ? undefined : e.target.value === 'true',
                        } as Record<string, boolean>,
                      }))
                    }
                  >
                    <option value="">
                      {condition.counter?.derived ? '自動判定を使用' : '未確認'}
                    </option>
                    <option value="true">ゲーム内で達成を確認</option>
                    <option value="false">未達を確認</option>
                  </select>
                )}
                {condition.counter && (
                  <details className="mt-2 text-slate-300">
                    <summary className="cursor-pointer">
                      カウント対象 {condition.counter.taskIds.length}件
                      {condition.counter.derived &&
                        condition.state === 'unmet' &&
                        ` · あと${Math.max(0, condition.counter.required - condition.counter.completed)}件`}
                      {' · '}
                      {condition.counter.derived ? '補足データから計算' : '候補・自動判定対象外'}
                    </summary>
                    <p className="mt-1 text-xs text-slate-400">
                      コミュニティの検証データに基づく計算です。ゲーム内の結果が異なる場合は上の手動確認を使用してください。
                    </p>
                    <ul className="my-2 space-y-1">
                      {condition.counter.taskIds.map((id) => {
                        const candidate = snapshot?.tasks.find((t) => t.id === id);
                        const giver = snapshot?.traders.find((t) => t.id === candidate?.trader);
                        return (
                          <li key={id}>
                            {profile.tasks[id] === 'complete' ? '✓ ' : '○ '}
                            {candidate && giver ? (
                              <Link
                                className="text-sky-300 underline"
                                href={`/traders/${traderNameToSlug(giver.englishName)}#task-${id}`}
                                onNavigate={(event) => {
                                  if (onTaskLink?.(candidate)) event.preventDefault();
                                }}
                              >
                                {candidate.name}
                              </Link>
                            ) : (
                              id
                            )}
                          </li>
                        );
                      })}
                    </ul>
                    {condition.counter.proof.map((url) => (
                      <a
                        key={url}
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="mr-2 text-xs text-sky-300 underline"
                      >
                        補足データの検証資料 ↗
                      </a>
                    ))}
                  </details>
                )}
              </li>
            );
          })}
        </ul>
        {(task.availableDelaySecondsMax ?? task.availableDelaySecondsMin ?? 0) > 0 && (
          <div className="flex flex-wrap gap-2 text-sm">
            <button
              className={control}
              disabled={!!storageError}
              onClick={() =>
                edit((p) => ({
                  ...p,
                  delayStartedAt: { ...p.delayStartedAt, [task.id]: Date.now() },
                }))
              }
            >
              待機の起点を今の時刻で記録
            </button>
            <button
              className={control}
              disabled={!!storageError}
              onClick={() =>
                edit((p) => {
                  const delayStartedAt = { ...p.delayStartedAt };
                  delete delayStartedAt[task.id];
                  return { ...p, delayStartedAt };
                })
              }
            >
              起点を取り消す
            </button>
            {profile.delayStartedAt?.[task.id] && (
              <span>{new Date(profile.delayStartedAt[task.id]).toLocaleString('ja-JP')}</span>
            )}
          </div>
        )}
      </details>
    </article>
  );
}
