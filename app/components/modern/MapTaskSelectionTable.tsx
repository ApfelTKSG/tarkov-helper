'use client';

import type { GameSnapshot, GameTask } from '@/src/domain/game';
import { objectiveSummary, objectiveTargetNote } from '@/src/domain/objective-summary';

export default function MapTaskSelectionTable({
  tasks,
  snapshot,
  mapId,
  selectedIds,
  onToggle,
  onDetails,
  onComplete,
  completionDisabled,
  highlightedTask,
  onHover,
  onFocusTask,
}: {
  tasks: GameTask[];
  snapshot: GameSnapshot;
  mapId: string;
  selectedIds: string[];
  onToggle: (id: string) => void;
  onDetails: (id: string) => void;
  onComplete: (task: GameTask) => void;
  completionDisabled: boolean;
  highlightedTask: string;
  onHover: (id: string) => void;
  onFocusTask: (id: string) => void;
}) {
  return (
    <div className="border-y border-[var(--ui-line)]">
      <table
        aria-label="今回のレイドで進めるタスク"
        className="w-full table-fixed border-collapse text-left text-sm"
      >
        <thead className="sticky top-0 z-10 bg-[var(--ui-surface)] text-xs text-[var(--ui-muted)]">
          <tr>
            <th scope="col" className="w-11 py-2 text-center font-normal">
              選択
            </th>
            <th scope="col" className="w-[32%] px-2 py-2 font-normal">
              タスク
            </th>
            <th scope="col" className="px-2 py-2 font-normal">
              今回の目標
            </th>
            <th scope="col" className="w-24 py-2 font-normal">
              <span className="sr-only">操作</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--ui-line)]">
          {tasks.map((task) => {
            const id = `map-task-${task.id}`;
            const rowLabel = task.story
              ? `${task.name}: ${task.objectives[0]?.description}`
              : task.name;
            const objectives = task.objectives.filter(
              (objective) =>
                !objective.optional &&
                (objective.maps?.length ? objective.maps.includes(mapId) : task.map === mapId),
            );
            const targetNotes = [...new Set(objectives.map(objectiveTargetNote).filter(Boolean))];
            const summary = objectives
              .map((objective) => {
                const action = ['findItem', 'findQuestItem'].includes(objective.type)
                  ? '回収'
                  : ['plantItem', 'plantQuestItem'].includes(objective.type)
                    ? '設置'
                    : '';
                return `${action ? `${action}：` : ''}${objectiveSummary(objective, snapshot)}`;
              })
              .join(' / ');
            return (
              <tr
                key={task.id}
                data-task-row={task.id}
                data-task-highlighted={highlightedTask === task.id}
                onPointerEnter={(event) => {
                  if (event.pointerType !== 'touch') onHover(task.id);
                }}
                onPointerLeave={(event) => {
                  if (event.pointerType !== 'touch') onHover('');
                }}
                onFocusCapture={(event) => {
                  if (event.target.matches(':focus-visible')) onFocusTask(task.id);
                }}
                onBlurCapture={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) onFocusTask('');
                }}
                onClick={() => onToggle(task.id)}
                className={`cursor-pointer data-[task-highlighted=true]:outline data-[task-highlighted=true]:outline-1 data-[task-highlighted=true]:-outline-offset-1 data-[task-highlighted=true]:outline-white/60 ${
                  selectedIds.includes(task.id)
                    ? 'bg-[var(--ui-raised)]'
                    : 'hover:bg-[var(--ui-surface)]'
                }`}
              >
                <td className="align-top">
                  <label
                    className="grid min-h-11 w-11 cursor-pointer place-items-center"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <input
                      id={id}
                      type="checkbox"
                      aria-label={`${rowLabel} を今回のレイドで進める`}
                      checked={selectedIds.includes(task.id)}
                      onChange={() => onToggle(task.id)}
                      className="size-4 accent-[var(--ui-accent)]"
                    />
                  </label>
                </td>
                <td className="px-2 py-3 align-top break-words">
                  <span className="block font-medium">{task.name}</span>
                  <span className="text-xs text-[var(--ui-muted)]">
                    {task.story
                      ? `ストーリー · タスク ${task.story.taskIndex}`
                      : snapshot.traders.find((trader) => trader.id === task.trader)?.name}
                  </span>
                </td>
                <td className="px-2 py-3 align-top text-xs leading-5 break-words text-[var(--ui-muted)]">
                  <p className="line-clamp-3" title={summary}>
                    {summary || '目標は詳細で確認'}
                  </p>
                  {targetNotes.map((note) => (
                    <p key={note} title={note} className="mt-1 line-clamp-2 text-[var(--ui-text)]">
                      {note}
                    </p>
                  ))}
                </td>
                <td className="px-1 py-2 align-middle">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      aria-label={`${rowLabel} の詳細`}
                      aria-haspopup="dialog"
                      className="ui-control min-h-11 w-11 shrink-0 px-1 text-xs"
                      onClick={(event) => {
                        event.stopPropagation();
                        onDetails(task.id);
                      }}
                    >
                      詳細
                    </button>
                    <button
                      type="button"
                      aria-label={`${rowLabel} を完了として記録`}
                      title={
                        task.story ? 'この目標だけを完了として記録' : 'タスク全体を完了として記録'
                      }
                      disabled={completionDisabled}
                      className="ui-control min-h-11 w-11 shrink-0 px-1 text-xs text-emerald-300"
                      onClick={(event) => {
                        event.stopPropagation();
                        onComplete(task);
                      }}
                    >
                      完了
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
          {!tasks.length && (
            <tr>
              <td colSpan={4} className="px-3 py-6 text-sm text-[var(--ui-muted)]">
                該当する進行可能なタスクはありません。
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
