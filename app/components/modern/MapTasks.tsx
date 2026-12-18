'use client';

import { useState } from 'react';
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
import type { MapPinSize } from '@/src/domain/map-viewport';

export default function MapTasks() {
  const searchParams = useSearchParams();
  const { snapshot, profile, availability } = useGame();
  const [selectedMap, setMap] = useState<string | null>(null);
  const [pinSize, setPinSize] = useState<MapPinSize>(24);
  const [query, setQuery] = useState('');
  const [mapSelections, setMapSelections] = useState<Record<string, string[]>>({});
  if (!snapshot) return null;
  const choices = snapshot.maps.filter(visibleMap);
  const map = selectedMap ?? searchParams.get('map') ?? '';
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
  const mapTasks = actionableMapTasks(scoped, profile, availability, map).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  const tasks = mapTasks.filter((task) => matchesTask(task, query, snapshot));
  const selectionKey = `${profile.id}:${map}`;
  const selectedIds = mapSelections[selectionKey] ?? [];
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
        <label className="flex items-center gap-2 text-sm">
          マップ
          <select
            className="ui-control min-h-11 max-w-48"
            value={map}
            onChange={(event) => setMap(event.target.value)}
          >
            {choices.map((choice) => (
              <option key={choice.id} value={choice.id}>
                {choice.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <TaskLocationMap
        key={selectionKey}
        mapId={map}
        tasks={tasks}
        selectedTasks={mapTasks.filter((task) => selectedIds.includes(task.id))}
        selectedIds={selectedIds}
        onSelectionChange={(ids) =>
          setMapSelections((current) => ({ ...current, [selectionKey]: ids }))
        }
        snapshot={snapshot}
        pinSize={pinSize}
        onPinSizeChange={setPinSize}
        query={query}
        onQueryChange={setQuery}
      />
    </div>
  );
}
