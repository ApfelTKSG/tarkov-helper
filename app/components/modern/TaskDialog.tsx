'use client';

import { useEffect, useId, useMemo, useRef } from 'react';
import type { GameTask } from '@/src/domain/game';
import { useGame } from '@/app/context/GameContext';
import { relatedTaskIds } from '@/src/domain/task-view';
import { matchesPrestige } from '@/src/domain/prestige';
import TaskPanel from './TaskPanel';
import TaskGraph from './TaskGraph';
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
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label={`${currentTask.name} 詳細`}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[min(100vw,38rem)] max-w-none overflow-y-auto overscroll-contain border-l border-[var(--ui-line)] bg-[var(--ui-canvas)] px-4 pb-4 text-[var(--ui-text)] shadow-2xl backdrop:bg-black/60 sm:px-6"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          const bounds = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom
          )
            onClose();
        }
      }}
    >
      <div className="sticky top-0 z-10 mb-3 flex shrink-0 items-center justify-between gap-3 border-b border-[var(--ui-line)] bg-[var(--ui-canvas)] py-3">
        <h2 className="shrink-0 font-semibold">タスク詳細</h2>
        <button
          type="button"
          autoFocus
          className="rounded border border-slate-600 bg-slate-800 px-3 py-2"
          onClick={onClose}
        >
          閉じる（Esc）
        </button>
      </div>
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
    </dialog>
  );
}
