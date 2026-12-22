'use client';

import { useEffect, useMemo, useState } from 'react';
import { useGame } from '@/app/context/GameContext';
import type { GameTask } from '@/src/domain/game';
import { connectedTaskIds, interactingTaskIds, matchesTask } from '@/src/domain/task-view';
import { matchesPrestige, newBeginningStage, prestigeCoverage } from '@/src/domain/prestige';
import TaskDialog from './TaskDialog';
import TaskGraph from './TaskGraph';
import TaskSearchToolbar from './TaskSearchToolbar';
import HideoutView from './HideoutView';
import FirDashboard from './FirDashboard';
import CollectorBadge, { COLLECTOR_ID } from './CollectorBadge';
import { taskVariantLabel } from '@/src/domain/task-variant';
import TraderDashboard from './TraderDashboard';
import MapTasks from './MapTasks';
import MapOverview from './MapOverview';
import ProfileControls from './ProfileControls';
import LanguageSettings from './LanguageSettings';
import AccessSettings from './AccessSettings';
import StoryWorkspace from './StoryWorkspace';
import { useTaskDialogNavigation } from './useTaskDialogNavigation';

import WorkspaceHeader, { type WorkspaceSection } from './WorkspaceHeader';
export type { WorkspaceSection } from './WorkspaceHeader';
const control = 'ui-control';
export default function GameWorkspace({
  trader,
  section = 'tasks',
}: {
  trader?: string;
  section?: WorkspaceSection;
}) {
  const { snapshot, profile, ready, loading, error, availability, refresh, edit, storageError } =
    useGame();
  const [query, setQuery] = useState('');
  const filter = profile.taskFilter ?? 'all';
  const [view, setView] = useState('graph');
  const [selected, setSelected] = useState<GameTask | null>(null);
  const dialogNavigation = useTaskDialogNavigation();
  const { openTask } = dialogNavigation;
  const [limit, setLimit] = useState(40);
  const crossTraderGraph = !trader && section === 'tasks' && view === 'graph';
  const interactingIds = useMemo(
    () => (crossTraderGraph ? interactingTaskIds(snapshot?.tasks ?? []) : null),
    [crossTraderGraph, snapshot?.tasks],
  );
  useEffect(() => {
    let frame = 0;
    const openLinkedTask = () => {
      const task = snapshot?.tasks.find((task) => `#task-${task.id}` === window.location.hash);
      if (task)
        frame = requestAnimationFrame(() => (trader ? setSelected(task) : openTask(task.id)));
    };
    openLinkedTask();
    window.addEventListener('hashchange', openLinkedTask);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', openLinkedTask);
    };
  }, [snapshot, trader, openTask]);
  const title =
    section === 'story'
      ? 'ストーリータスク'
      : section === 'settings'
        ? '設定'
        : section.startsWith('hideout')
          ? 'ハイドアウト'
          : section === 'collector'
            ? 'Collectorのアイテム'
            : section === 'items'
              ? 'FiRアイテム管理'
              : (trader ?? (crossTraderGraph ? 'トレーダー間のタスクライン' : 'タスク一覧'));
  const traderDefinition = snapshot?.traders.find((t) => t.englishName === trader);
  const scoped =
    snapshot?.tasks.filter(
      (task) =>
        matchesPrestige(task, profile.prestige) &&
        (!(section === 'items' || section === 'collector') ||
          profile.prestige !== undefined ||
          newBeginningStage(task) === undefined) &&
        (!trader || task.trader === traderDefinition?.id) &&
        (!interactingIds || interactingIds.has(task.id)) &&
        (!(section === 'items' || section === 'collector') ||
          task.objectives.some((o) => o.type === 'giveItem' && o.foundInRaid)),
    ) ?? [];
  const matched = scoped.filter((task) => matchesTask(task, query, snapshot!));
  const graphSearchIds =
    crossTraderGraph && query.trim()
      ? connectedTaskIds(
          scoped,
          matched.map((task) => task.id),
        )
      : null;
  const matchesFilter = (task: GameTask, value: 'all' | 'active' | 'favorites') =>
    value === 'all' ||
    (value === 'favorites' &&
      profile.tasks[task.id] !== 'complete' &&
      profile.favorites.includes(task.id)) ||
    (value === 'active' &&
      !['complete', 'failed'].includes(profile.tasks[task.id] ?? 'unstarted') &&
      (profile.tasks[task.id] === 'active' || availability(task).state === 'eligible'));
  const tasks = (
    graphSearchIds ? scoped.filter((task) => graphSearchIds.has(task.id)) : matched
  ).filter((task) => matchesFilter(task, filter));
  const currentSelected = snapshot?.tasks.find(
    (task) => task.id === (trader ? selected?.id : dialogNavigation.view?.taskId),
  );
  const traderDashboard = section === 'tasks' && !!traderDefinition;
  const graphView = section === 'tasks' && !trader && view === 'graph';
  const inventoryPage = section === 'items' || section === 'collector';
  const tablePage = (section === 'tasks' && !!trader) || section === 'maps' || inventoryPage;
  const fixedWorkspace = graphView || tablePage;
  return (
    <div
      className={`workspace bg-slate-900 text-slate-100 ${fixedWorkspace ? 'flex h-dvh min-h-0 flex-col overflow-hidden' : 'min-h-dvh'}`}
    >
      <WorkspaceHeader trader={trader} section={section} />
      <main
        className={
          traderDashboard
            ? 'flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-3 py-3 sm:px-5 lg:overflow-hidden'
            : tablePage
              ? 'flex min-h-0 flex-1 flex-col gap-3 overflow-hidden px-3 py-3 sm:px-5'
              : graphView
                ? 'flex min-h-0 flex-1 flex-col gap-3 px-3 py-3 sm:px-5'
                : 'mx-auto max-w-7xl space-y-5 px-4 py-6'
        }
      >
        {!tablePage && section !== 'home' && section !== 'tasks' && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-bold">{title}</h1>
          </div>
        )}
        {error && (
          <div role="alert" className="rounded border border-red-800 bg-red-950 p-4">
            {error} {snapshot && '最後に読み込めたデータを表示しています。'}
            <button className={`${control} ml-3`} onClick={refresh}>
              再試行
            </button>
          </div>
        )}
        {(!ready || loading) && !error && <p role="status">ゲームデータと進捗を読み込み中…</p>}
        {snapshot &&
          (section === 'home' ? (
            <MapOverview />
          ) : section === 'story' ? (
            <StoryWorkspace />
          ) : section === 'settings' ? (
            <>
              <LanguageSettings />
              <AccessSettings />
              <ProfileControls hidePlayerLevel expanded />
            </>
          ) : section.startsWith('hideout') ? (
            <HideoutView firOnly={section === 'hideout-fir'} />
          ) : section === 'maps' ? (
            <MapTasks key={profile.id} />
          ) : inventoryPage ? (
            <FirDashboard
              key={`${profile.id}:${section}:${trader ?? ''}`}
              tasks={scoped}
              initialScope={section === 'collector' ? 'collector' : 'all'}
            />
          ) : traderDashboard ? (
            <>
              <TraderDashboard
                key={`${profile.id}:${traderDefinition.id}`}
                trader={traderDefinition}
                tasks={scoped}
                linkedTask={currentSelected}
                onClearLinked={() => setSelected(null)}
              />
            </>
          ) : (
            <section
              aria-label="タスクライン"
              className="ui-card flex min-h-0 min-w-0 flex-1 flex-col"
            >
              <h1 className="sr-only">{title}</h1>
              <TaskSearchToolbar
                query={query}
                onQueryChange={setQuery}
                placeholder="タスク名・アイテム名・IDを日英で検索"
                filters={(
                  [
                    ['all', 'すべて'],
                    ['active', '受注中'],
                    ['favorites', 'お気に入り'],
                  ] as const
                ).map(([value, label]) => ({
                  value,
                  label,
                  count: scoped.filter((task) => matchesFilter(task, value)).length,
                }))}
                activeFilter={filter}
                disabled={!ready || !!storageError}
                onFilterChange={(value) => edit((p) => ({ ...p, taskFilter: value }))}
              >
                <button
                  className={control}
                  onClick={() => setView((v) => (v === 'graph' ? 'list' : 'graph'))}
                >
                  {view === 'graph' ? '一覧に切り替え' : 'グラフに切り替え'}
                </button>
              </TaskSearchToolbar>
              <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 sm:p-4">
                {crossTraderGraph && !!tasks.length && (
                  <>
                    <TaskGraph
                      tasks={tasks}
                      layout="depth"
                      interaction="select"
                      revealMatches={!!query.trim()}
                      selectedId={currentSelected?.id}
                      onSelect={(task) => openTask(task.id)}
                    />
                    <p className="text-xs text-slate-400">
                      クリック：タスク詳細　／　ドラッグ：移動　／　ホイール：拡大縮小
                    </p>
                    <details className="text-sm text-slate-400">
                      <summary className="cursor-pointer">表示の説明</summary>
                      {profile.prestige === undefined ? (
                        <p className="text-sm text-amber-300">
                          現在のプレステージを入力すると、その段階のNew
                          Beginningを表示します。FiR必要数には入力後に反映します。
                        </p>
                      ) : (
                        !prestigeCoverage(snapshot, profile.prestige) && (
                          <p className="text-sm text-amber-300">
                            このモードのプレステージ {profile.prestige + 1} 向けNew
                            Beginningはデータ未収録です。FiR必要数には含めていません。
                          </p>
                        )
                      )}

                      <p className="mt-2">
                        他トレーダーと前提・後続でつながるラインを表示します。検索時は一致したタスクにつながるグラフ全体を残します。表示対象の絞り込みは引き続き適用されます。タスクをクリックすると詳細を表示します。条件予測とゲーム内の記録は別に保持し、同名タスクもIDで区別します。
                      </p>
                      <p className="mt-2">
                        灰色半透明：受けられない · 黄色縁半透明：条件未確認 · 灰色：受注中 ·
                        緑色：完了 ·
                        赤色：失敗。受注条件を満たしたタスクは受注中として表示します。★と金色の枠はお気に入りです。
                      </p>
                      <p className="mt-2">
                        前提なしが深さ1、前提の最大深さ＋1が次の列です。複数トレーダーの前提も含めて計算し、同じ深さのタスクを縦に並べます。検索・絞り込みでも元の深さを保持します。右下はLL、左上は必要レベル、右上は報酬です。
                      </p>
                    </details>
                  </>
                )}
                {currentSelected && (
                  <TaskDialog
                    task={currentSelected}
                    navigation={dialogNavigation}
                    onClose={dialogNavigation.closeTask}
                  />
                )}
                {section === 'tasks' && view === 'list' && (
                  <div className="space-y-3">
                    {tasks.slice(0, limit).map((task) => (
                      <div
                        key={task.id}
                        className={`flex items-center gap-3 rounded border bg-slate-800 p-3 ${task.id === COLLECTOR_ID || (profile.tasks[task.id] !== 'complete' && profile.favorites.includes(task.id)) ? 'border-amber-400/70 ring-1 ring-amber-400/30' : 'border-slate-700'}`}
                      >
                        <button
                          className={`flex-1 text-left ${profile.tasks[task.id] === 'complete' ? 'text-emerald-300' : ''}`}
                          disabled={!ready || !!storageError}
                          onClick={() => openTask(task.id)}
                        >
                          {profile.tasks[task.id] === 'complete' ? '✓ ' : ''}
                          {profile.tasks[task.id] !== 'complete' &&
                            profile.favorites.includes(task.id) && (
                              <span className="mr-1 text-amber-300">★</span>
                            )}
                          {task.name}
                          {taskVariantLabel(task, snapshot.tasks) && (
                            <span className="ml-2 text-xs font-normal text-sky-200">
                              {taskVariantLabel(task, snapshot.tasks)}
                            </span>
                          )}
                          {task.id === COLLECTOR_ID && (
                            <span className="ml-2">
                              <CollectorBadge />
                            </span>
                          )}
                        </button>
                        <button className={control} onClick={() => openTask(task.id)}>
                          詳細
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                {section === 'tasks' && view === 'list' && tasks.length > limit && (
                  <button className={control} onClick={() => setLimit((value) => value + 40)}>
                    さらに40件表示 ({tasks.length - limit}件)
                  </button>
                )}
                {!tasks.length && (
                  <p className="text-slate-400">
                    このモード・絞り込みに該当するタスクはありません。
                  </p>
                )}
              </div>
            </section>
          ))}
      </main>
    </div>
  );
}
