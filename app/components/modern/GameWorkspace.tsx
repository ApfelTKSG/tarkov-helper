'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useGame } from '@/app/context/GameContext';
import type { GameTask } from '@/src/domain/game';
import { connectedTaskIds, interactingTaskIds, matchesTask } from '@/src/domain/task-view';
import { matchesPrestige, newBeginningStage } from '@/src/domain/prestige';
import TaskDialog from './TaskDialog';
import TaskGraph from './TaskGraph';
import TaskSearchToolbar from './TaskSearchToolbar';
import HideoutView from './HideoutView';
import FirDashboard from './FirDashboard';
import TraderDashboard from './TraderDashboard';
import MapTasks from './MapTasks';
import MapOverview from './MapOverview';
import ProfileControls from './ProfileControls';
import LanguageSettings from './LanguageSettings';
import AccessSettings from './AccessSettings';
import CharacterSettings from './CharacterSettings';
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
  const { snapshot, profile, ready, loading, error, refresh } = useGame();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<GameTask | null>(null);
  const dialogNavigation = useTaskDialogNavigation();
  const { openTask } = dialogNavigation;
  const crossTraderGraph = !trader && section === 'tasks';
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
  const tasks = graphSearchIds ? scoped.filter((task) => graphSearchIds.has(task.id)) : matched;
  const currentSelected = snapshot?.tasks.find(
    (task) => task.id === (trader ? selected?.id : dialogNavigation.view?.taskId),
  );
  const traderDashboard = section === 'tasks' && !!traderDefinition;
  const inventoryPage = section === 'items' || section === 'collector';
  const tablePage = (section === 'tasks' && !!trader) || section === 'maps' || inventoryPage;
  const fixedWorkspace = crossTraderGraph || tablePage;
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
              : crossTraderGraph
                ? 'flex min-h-0 flex-1 flex-col gap-3 px-3 py-3 sm:px-5'
                : 'mx-auto max-w-7xl space-y-5 px-4 py-6'
        }
      >
        {!tablePage && section !== 'home' && section !== 'tasks' && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-bold">{title}</h1>
            {section === 'settings' && (
              <Link href="/setup" className="ui-control rounded-lg">
                初期設定を開く
              </Link>
            )}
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
        {section === 'settings' && ready && (
          <>
            <AccessSettings />
            <CharacterSettings />
            <LanguageSettings />
            <ProfileControls />
          </>
        )}
        {snapshot &&
          section !== 'settings' &&
          (section === 'home' ? (
            <MapOverview />
          ) : section === 'story' ? (
            <StoryWorkspace />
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
              />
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
                  </>
                )}
                {currentSelected && (
                  <TaskDialog
                    task={currentSelected}
                    navigation={dialogNavigation}
                    onClose={dialogNavigation.closeTask}
                  />
                )}
                {!tasks.length && <p className="text-slate-400">該当するタスクはありません。</p>}
              </div>
            </section>
          ))}
        {section === 'settings' && (
          <section
            aria-label="素材の出典"
            className="space-y-2 rounded border border-[var(--ui-line)] p-4"
          >
            <h2 className="font-semibold">素材の出典</h2>
            <p className="text-sm text-[var(--ui-muted)]">
              マップ選択ページの写真 © Battlestate Games ·{' '}
              <a
                className="ui-link underline"
                href="https://github.com/RatScanner/RatScannerData/blob/1bfbdafd70400bb7ead707e55ff75d7689399b4b/THIRD_PARTY_NOTICES.md"
                target="_blank"
                rel="noreferrer"
              >
                RatScannerData の素材クレジット ↗
              </a>
            </p>
          </section>
        )}
      </main>
    </div>
  );
}
