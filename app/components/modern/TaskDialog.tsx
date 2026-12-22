'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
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
  sidePanel?: boolean;
  onAccepted?: (task: GameTask) => void;
  onClose: () => void;
}

export default function TaskDialog(props: TaskDialogProps) {
  return <TaskDialogContent key={props.task.id} {...props} />;
}

function TaskDialogContent({
  task,
  navigation,
  sidePanel = false,
  onAccepted,
  onClose,
}: TaskDialogProps) {
  const { snapshot, profile } = useGame();
  const detailId = navigation.view?.detailId ?? task.id;
  const graphRootId = navigation.view?.graphRootId ?? task.id;
  const graphOpen = !!navigation.view?.graphRootId;
  const [mobileView, setMobileView] = useState<'details' | 'graph'>('graph');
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
    const ids = relatedTaskIds(scopedTasks, graphRootId);
    return scopedTasks.filter((entry) => ids.has(entry.id));
  }, [scopedTasks, graphRootId]);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label={`${currentTask.name} 詳細${graphOpen ? 'とタスクのつながり' : ''}`}
      className={
        graphOpen
          ? 'fixed inset-0 m-0 flex h-dvh max-h-none w-screen max-w-none flex-col overflow-hidden border border-[var(--ui-line)] bg-[var(--ui-canvas)] p-3 text-[var(--ui-text)] shadow-2xl backdrop:bg-black/60 sm:p-4'
          : sidePanel
            ? 'fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[min(100vw,38rem)] max-w-none overflow-y-auto overscroll-contain border-l border-[var(--ui-line)] bg-[var(--ui-canvas)] px-4 pb-4 text-[var(--ui-text)] shadow-2xl backdrop:bg-black/60 sm:px-6'
            : 'fixed inset-0 m-auto max-h-[85dvh] w-[min(900px,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-slate-600 bg-slate-900 p-4 text-slate-100 shadow-2xl backdrop:bg-black/70'
      }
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
      <div
        className={`mb-3 flex shrink-0 items-center justify-between gap-3 ${sidePanel ? 'sticky top-0 z-10 border-b border-[var(--ui-line)] bg-[var(--ui-canvas)] py-3' : ''}`}
      >
        <h2 className="shrink-0 font-semibold">タスク詳細</h2>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            aria-expanded={graphOpen}
            disabled={!graphOpen && !hasConnections}
            title={!graphOpen && !hasConnections ? '前提・後続タスクはありません' : undefined}
            className="ui-control text-sm disabled:cursor-not-allowed disabled:opacity-40"
            onClick={() => {
              if (!graphOpen) {
                setMobileView('graph');
                navigation.openGraph(currentTask.id);
              } else {
                navigation.closeGraph();
              }
            }}
          >
            {graphOpen ? 'グラフを閉じる' : 'タスクのつながりを見る'}
          </button>
          <button
            autoFocus
            className="rounded border border-slate-600 bg-slate-800 px-3 py-2"
            onClick={onClose}
          >
            閉じる（Esc）
          </button>
        </div>
      </div>
      {graphOpen && (
        <div
          role="group"
          aria-label="詳細とグラフの表示切り替え"
          className="mb-3 flex shrink-0 gap-2 lg:hidden"
        >
          {(['details', 'graph'] as const).map((view) => (
            <button
              key={view}
              type="button"
              aria-pressed={mobileView === view}
              className="ui-control flex-1 aria-pressed:border-sky-400 aria-pressed:text-sky-300"
              onClick={() => setMobileView(view)}
            >
              {view === 'details' ? '詳細' : 'つながり'}
            </button>
          ))}
        </div>
      )}
      <div className={graphOpen ? 'flex min-h-0 flex-1 gap-4' : ''}>
        <section
          aria-label="タスク詳細の内容"
          className={
            graphOpen
              ? `min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain lg:w-80 lg:flex-none xl:w-96 ${mobileView === 'graph' ? 'hidden lg:block' : ''}`
              : ''
          }
        >
          <TaskPanel
            key={currentTask.id}
            task={currentTask}
            onAccepted={graphOpen ? undefined : () => onAccepted?.(currentTask)}
            assumeUnknownAvailable={sidePanel}
          />
        </section>
        {graphOpen && (
          <section
            aria-label="タスクのつながり"
            className={`min-h-0 min-w-0 flex-1 flex-col gap-3 ${mobileView === 'details' ? 'hidden lg:flex' : 'flex'}`}
          >
            <p className="shrink-0 text-xs text-[var(--ui-muted)]">
              {graphTasks.length === 1
                ? 'このタスクに登録された前提・後続タスクはありません。'
                : '左が前提、右が後続です。ドラッグで移動・ホイールで拡大縮小。ノードを選ぶと詳細が切り替わります。'}
            </p>
            <TaskGraph
              tasks={graphTasks}
              layout="depth"
              interaction="select"
              initialFocusId={graphRootId}
              selectedId={currentTask.id}
              onSelect={(selected) => {
                navigation.selectTask(selected.id);
                setMobileView('details');
              }}
            />
          </section>
        )}
      </div>
    </dialog>
  );
}
