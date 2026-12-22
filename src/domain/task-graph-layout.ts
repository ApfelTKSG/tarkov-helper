import type { GameTask } from './game';
import { taskDepths, traderTaskLines } from './task-view.ts';
import { layeredTaskRows } from './task-layout.ts';
import { loyaltyColumns, taskLoyaltyPlacement } from './task-columns.ts';

export type TaskGraphLayout = 'loyalty' | 'depth' | 'split';

/** Calculate graph geometry independently of React Flow and player progress. */
export function taskGraphLayout(tasks: GameTask[], allTasks: GameTask[], layout: TaskGraphLayout) {
  const placements = new Map(tasks.map((task) => [task.id, taskLoyaltyPlacement(task, allTasks)]));
  const depths = layout === 'depth' ? taskDepths(allTasks) : new Map<string, number>();
  const lines = layout === 'split' ? traderTaskLines(allTasks, tasks[0]?.trader ?? '') : null;
  const columnByTask = new Map(
    tasks.map((task) => [
      task.id,
      layout === 'depth'
        ? (depths.get(task.id) ?? 0)
        : lines?.connected.has(task.id)
          ? -(lines.depths.get(task.id) ?? 0) - 1
          : placements.get(task.id)!.level,
    ]),
  );
  const columns =
    layout === 'depth'
      ? [...new Set(columnByTask.values())]
          .sort((a, b) => a - b)
          .map((key) => ({ key, label: `深さ${key + 1}` }))
      : layout === 'split'
        ? [
            ...[...new Set([...columnByTask.values()].filter((key) => key < 0))]
              .sort((a, b) => b - a)
              .map((key) => ({ key, label: `ライン · 深さ${-key}` })),
            ...loyaltyColumns.map((column) => ({ ...column, label: `単独 · ${column.label}` })),
          ]
        : loyaltyColumns;
  const lineTasks =
    layout === 'depth' ? tasks : tasks.filter((task) => lines?.connected.has(task.id));
  const rows = layeredTaskRows(
    lineTasks,
    new Map(
      lineTasks.map((task) => [
        task.id,
        columns.findIndex((column) => column.key === columnByTask.get(task.id)),
      ]),
    ),
  );
  return { columns, columnByTask, rows, placements };
}
