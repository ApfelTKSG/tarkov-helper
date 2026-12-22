'use client';

import { useId, useMemo } from 'react';
import type { GameTask } from '@/src/domain/game';
import { useGame } from '@/app/context/GameContext';
import { relatedTaskIds } from '@/src/domain/task-view';
import { matchesPrestige } from '@/src/domain/prestige';
import TaskPanel from './TaskPanel';
import TaskGraph from './TaskGraph';
import TaskDetailDrawer from './TaskDetailDrawer';
import type { TaskDialogNavigation } from './useTaskDialogNavigation';

interface TaskDialogProps {
  task: GameTask;
  navigation: TaskDialogNavigation;
  onAccepted?: (task: GameTask) => void;
  onClose: () => void;
}

export default function TaskDialog(props: TaskDialogProps) {
  return <TaskDialogContent key={props.task.id} {...props} />;
}

function TaskDialogContent({ task, navigation, onAccepted, onClose }: TaskDialogProps) {
  const { snapshot, profile } = useGame();
  const detailId = navigation.view?.detailId ?? task.id;
  const graphRootId = navigation.view?.graphRootId ?? task.id;
  const graphOpen = !!navigation.view?.graphRootId;
  const graphRegionId = useId();
  const currentTask = snapshot?.tasks.find((entry) => entry.id === detailId) ?? task;
  const scopedTasks = useMemo(
    () => snapshot?.tasks.filter((entry) => matchesPrestige(entry, profile.prestige)) ?? [],
    [snapshot?.tasks, profile.prestige],
  );
  const hasConnections = useMemo(
    () => relatedTaskIds(scopedTasks, detailId).size > 1,
    [scopedTasks, detailId],
  );
  const graphTasks = useMemo(() => {
    if (!graphOpen) return [];
    const ids = relatedTaskIds(scopedTasks, graphRootId);
    return scopedTasks.filter((entry) => ids.has(entry.id));
  }, [scopedTasks, graphOpen, graphRootId]);
  return (
    <TaskDetailDrawer taskName={currentTask.name} onClose={onClose}>
      <section aria-label="タスク詳細の内容">
        <TaskPanel
          key={currentTask.id}
          task={currentTask}
          onAccepted={graphOpen ? undefined : () => onAccepted?.(currentTask)}
          assumeUnknownAvailable
        />
      </section>
      {(graphOpen || hasConnections) && (
        <section className="ui-card mt-3 overflow-hidden">
          <h3>
            <button
              type="button"
              aria-controls={graphRegionId}
              aria-expanded={graphOpen}
              className="flex min-h-11 w-full items-center gap-2 px-4 py-2 text-left text-sm font-medium hover:bg-[var(--ui-raised)] focus-visible:outline-offset-[-3px]"
              onClick={() => {
                if (graphOpen) navigation.closeGraph();
                else navigation.openGraph(currentTask.id);
              }}
            >
              <span aria-hidden="true" className="text-[var(--ui-accent)]">
                {graphOpen ? '▾' : '▸'}
              </span>
              タスクのつながり
            </button>
          </h3>
          <div id={graphRegionId} hidden={!graphOpen}>
            {graphOpen && (
              <div className="flex h-[clamp(22rem,55dvh,27rem)] min-w-0 flex-col border-t border-[var(--ui-line)] p-2">
                <TaskGraph
                  tasks={graphTasks}
                  layout="depth"
                  interaction="select"
                  embedded
                  initialFocusId={graphRootId}
                  selectedId={currentTask.id}
                  onSelect={(selected) => navigation.selectTask(selected.id)}
                />
              </div>
            )}
          </div>
        </section>
      )}
    </TaskDetailDrawer>
  );
}
