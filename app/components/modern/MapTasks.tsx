'use client';

import { useCallback, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useGame } from '@/app/context/GameContext';
import { visibleMap } from '@/src/domain/maps';
import { matchesPrestige } from '@/src/domain/prestige';
import { visibleTrader } from '@/src/domain/traders';
import { actionableMapTasks } from '@/src/domain/map-task-counts';
import { matchesTask } from '@/src/domain/task-view';
import TaskLocationMap from './TaskLocationMap';
import MapOverview from './MapOverview';
import Toast from './Toast';
import { changeTaskState, toggleTaskCompletion } from '@/src/domain/task-reputation';
import { storyMapRows, setStoryObjectiveComplete, storyObjectiveKey } from '@/src/domain/story';
import type { GameTask } from '@/src/domain/game';
import type { MapPinSize } from '@/src/domain/map-viewport';

export default function MapTasks() {
  const searchParams = useSearchParams();
  const { snapshot, profile, availability, edit, storageError } = useGame();
  const [completion, setCompletion] = useState<{
    id: number;
    profileId: string;
    mapId: string;
    task: GameTask;
    beforeIds: string[];
    wasFavorite: boolean;
  } | null>(null);
  const toastId = useRef(0);
  const closeToast = useCallback(() => setCompletion(null), []);
  const [pinSize, setPinSize] = useState<MapPinSize>(24);
  const [query, setQuery] = useState('');
  const [mapSelections, setMapSelections] = useState<Record<string, string[]>>({});
  if (!snapshot) return null;
  const choices = snapshot.maps.filter(visibleMap);
  const map = searchParams.get('map') ?? '';
  const definition = choices.find((entry) => entry.id === map);
  if (!definition)
    return (
      <div className="min-h-0 flex-1 overflow-y-auto">
        <MapOverview />
      </div>
    );
  const scoped = snapshot.tasks.filter(
    (task) =>
      matchesPrestige(task, profile.prestige) &&
      snapshot.traders.some((trader) => trader.id === task.trader && visibleTrader(trader)),
  );
  const mapTasks = [
    ...actionableMapTasks(scoped, profile, availability, map).sort((a, b) =>
      a.name.localeCompare(b.name),
    ),
    ...storyMapRows(profile, snapshot).filter((task) => task.objectives[0].maps?.includes(map)),
  ];
  const favoriteIds = new Set(profile.favorites);
  const tasks = mapTasks
    .filter((task) => matchesTask(task, query, snapshot))
    .sort((a, b) => Number(favoriteIds.has(b.id)) - Number(favoriteIds.has(a.id)));
  const selectionKey = `${profile.id}:${map}`;
  const selectedIds = (mapSelections[selectionKey] ?? []).filter((id) =>
    mapTasks.some((task) => task.id === id),
  );
  const markComplete = (task: GameTask) => {
    if (!mapTasks.some((entry) => entry.id === task.id) || storageError) return false;
    let wasFavorite = false;
    if (
      !edit((current) => {
        if (task.story)
          return setStoryObjectiveComplete(
            current,
            task.story.chapterId,
            task.story.objectiveId,
            true,
          );
        wasFavorite = current.favorites.includes(task.id);
        return changeTaskState(current, task, 'complete');
      })
    )
      return false;
    setCompletion({
      id: ++toastId.current,
      profileId: profile.id,
      mapId: map,
      task,
      beforeIds: mapTasks.map((entry) => entry.id),
      wasFavorite,
    });
    return true;
  };
  const notice =
    completion?.profileId === profile.id && completion.mapId === map ? completion : null;
  const unlocked = notice ? mapTasks.filter((task) => !notice.beforeIds.includes(task.id)) : [];
  const hiddenUnlocked = unlocked.some((task) => !matchesTask(task, query, snapshot));
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link href="/" className="ui-link inline-flex min-h-11 items-center text-sm">
            ← マップ一覧
          </Link>
          <h1 className="text-lg font-semibold">{definition.name}</h1>
          <span className="text-sm text-[var(--ui-muted)]">進行可能 {mapTasks.length}件</span>
        </div>
      </div>
      <TaskLocationMap
        key={selectionKey}
        mapId={map}
        tasks={tasks}
        selectedTasks={mapTasks.filter((task) => selectedIds.includes(task.id))}
        selectedIds={selectedIds}
        onComplete={markComplete}
        completionDisabled={!!storageError}
        onSelectionChange={(ids) =>
          setMapSelections((current) => ({ ...current, [selectionKey]: ids }))
        }
        snapshot={snapshot}
        pinSize={pinSize}
        onPinSizeChange={setPinSize}
        query={query}
        onQueryChange={setQuery}
      />
      {notice && (
        <Toast
          key={notice.id}
          message={`${notice.task.name}${notice.task.story ? 'の目標' : ''}を完了しました。${unlocked.length ? `このマップで新たに${unlocked.length}件進行可能です。${hiddenUnlocked ? '検索を解除すると確認できます。' : ''}` : '一覧を更新しました。'}`}
          onClose={closeToast}
          action={
            (
              notice.task.story
                ? profile.storyObjectives?.[
                    storyObjectiveKey(notice.task.story.chapterId, notice.task.story.objectiveId)
                  ]
                : profile.tasks[notice.task.id] === 'complete'
            )
              ? {
                  label: '取り消す',
                  onClick: () => {
                    if (
                      edit((current) => {
                        if (notice.task.story)
                          return setStoryObjectiveComplete(
                            current,
                            notice.task.story.chapterId,
                            notice.task.story.objectiveId,
                            false,
                          );
                        if (current.tasks[notice.task.id] !== 'complete') return current;
                        const restored = toggleTaskCompletion(current, notice.task);
                        return notice.wasFavorite && !restored.favorites.includes(notice.task.id)
                          ? { ...restored, favorites: [...restored.favorites, notice.task.id] }
                          : restored;
                      })
                    )
                      closeToast();
                  },
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
