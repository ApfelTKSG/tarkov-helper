'use client';

import { useRef, useState } from 'react';
import type { GameSnapshot, GameTask, Objective } from '@/src/domain/game';
import { taskPins, taskAreas } from '@/src/domain/task-pins';
import { taskMaps, mapImage } from '@/src/domain/task-maps';
import MapViewport from './MapViewport';
import MapFloorControls from './MapFloorControls';
import MapTaskSelectionTable from './MapTaskSelectionTable';
import MapTaskDialog from './MapTaskDialog';
import TaskSearchToolbar from './TaskSearchToolbar';
import FirQuickSearch from './FirQuickSearch';
import MapPinPopup from './MapPinPopup';
import MapExitOverlay, { MapExitFilters } from './MapExitOverlay';
import TaskPinConnections from './TaskPinConnections';
import { objectivePopupDetails } from '@/src/domain/objective-popup';
import { isTransitObjective } from '@/src/domain/objective-map-locations';
import { layoutMapPins, mapPinSizes, type MapPinSize } from '@/src/domain/map-viewport';
import { exitPinVisible, mapExitPins, type ExitFilter } from '@/src/domain/map-exits';

const markerStyles: Partial<Record<string, { label: string; symbol: string }>> = {
  findQuestItem: { label: '回収', symbol: '↑' },
  findItem: { label: '回収', symbol: '↑' },
  plantItem: { label: '設置', symbol: '↓' },
  plantQuestItem: { label: '設置', symbol: '↓' },
  mark: { label: 'マーク', symbol: '↓' },
  visit: { label: '訪問', symbol: '◎' },
  experience: { label: '訪問', symbol: '◎' },
  shoot: { label: 'エリア内で撃破', symbol: '×' },
  extract: { label: '生還', symbol: 'EXIT' },
  giveItem: { label: '引き渡し', symbol: '→' },
  giveQuestItem: { label: '引き渡し', symbol: '→' },
};
function markerStyle(objective: Objective) {
  if (isTransitObjective(objective)) return { label: 'トランジット', symbol: '⇢' };
  return (
    markerStyles[objective.type] ?? {
      label: '目標',
      symbol: '◎',
    }
  );
}
const objectiveKey = (task: GameTask, objective: Objective) => `${task.id}:${objective.id}`;

export default function TaskLocationMap({
  mapId,
  tasks,
  selectedTasks,
  selectedIds,
  onSelectionChange,
  onComplete,
  completionDisabled,
  snapshot,
  query,
  onQueryChange,
  pinSize,
  onPinSizeChange,
}: {
  mapId: string;
  tasks: GameTask[];
  selectedTasks: GameTask[];
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
  onComplete: (task: GameTask) => boolean;
  completionDisabled: boolean;
  snapshot: GameSnapshot;
  query: string;
  onQueryChange: (query: string) => void;
  pinSize: MapPinSize;
  onPinSizeChange: (size: MapPinSize) => void;
}) {
  const [activeObjective, setActiveObjective] = useState('');
  const section = useRef<HTMLElement>(null);
  const [hoveredRowTask, setHoveredRowTask] = useState('');
  const [hoveredPinTask, setHoveredPinTask] = useState('');
  const [focusedTask, setFocusedTask] = useState('');
  const [touchTask, setTouchTask] = useState('');
  const highlightedRowTask = hoveredPinTask || touchTask || focusedTask;
  const highlightedPinTask = hoveredPinTask || hoveredRowTask || touchTask || focusedTask;
  const connectedTask = selectedIds.includes(highlightedPinTask) ? highlightedPinTask : '';
  const [popupPin, setPopupPin] = useState<{ key: string; left: number; top: number } | null>(null);
  const [exitFilters, setExitFilters] = useState<ReadonlySet<ExitFilter>>(() => new Set(['pmc']));
  const [activeExitId, setActiveExitId] = useState('');
  const map = taskMaps[mapId];
  const [chosenLayer, setChosenLayer] = useState('');
  const layerId = chosenLayer || map?.defaultLayer;
  const image = map && mapImage(map, layerId);
  const backgroundImage =
    map && image?.kind === 'tiles' && layerId !== map.defaultLayer
      ? mapImage(map, map.defaultLayer)
      : undefined;
  const mapName = snapshot.maps.find((entry) => entry.id === mapId)?.name ?? 'マップ';
  const exits = mapExitPins(mapId, layerId, snapshot);
  const visibleExits = exits.filter((point) => exitPinVisible(point, exitFilters));
  const pins = selectedTasks.flatMap((task) =>
    taskPins(task.objectives, mapId, layerId, snapshot, true).map((pin) => ({ ...pin, task })),
  );
  const areas = selectedTasks.flatMap((task) =>
    taskAreas(task.objectives, mapId, layerId, true).map((area) => ({ ...area, task })),
  );
  const active = selectedTasks
    .flatMap((task) => task.objectives.map((objective) => ({ task, objective })))
    .find(({ task, objective }) => objectiveKey(task, objective) === activeObjective);
  const [detailTaskId, setDetailTaskId] = useState('');
  const detailTask =
    tasks.find((task) => task.id === detailTaskId) ??
    selectedTasks.find((task) => task.id === detailTaskId) ??
    snapshot.tasks.find((task) => task.id === detailTaskId);
  const toggle = (id: string) => {
    if (id === touchTask && selectedIds.includes(id)) setTouchTask('');
    onSelectionChange(
      selectedIds.includes(id) ? selectedIds.filter((entry) => entry !== id) : [...selectedIds, id],
    );
  };

  return (
    <section
      ref={section}
      aria-label={`${mapName} のタスク地図`}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain [overflow-anchor:none] lg:overflow-hidden"
    >
      {detailTask && (
        <MapTaskDialog
          task={detailTask}
          snapshot={snapshot}
          mapId={mapId}
          onComplete={() => {
            if (onComplete(detailTask)) setDetailTaskId('');
          }}
          completionDisabled={completionDisabled}
          onClose={() => setDetailTaskId('')}
        />
      )}
      <div className="grid min-h-0 items-stretch gap-3 lg:h-full lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:grid-rows-[minmax(0,1fr)]">
        <section aria-label="タスク一覧" className="ui-card order-2 flex min-h-0 min-w-0 flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-3 sm:px-4">
            <h2 className="font-semibold">今回進めるタスク</h2>
            <span aria-live="polite" className="text-xs text-[var(--ui-muted)] tabular-nums">
              {selectedTasks.length}件選択
            </span>
          </div>
          <TaskSearchToolbar
            query={query}
            onQueryChange={onQueryChange}
            placeholder="タスク・アイテムを検索"
            actions={
              <button
                type="button"
                className="ui-control min-h-10 rounded-lg text-xs"
                disabled={!selectedIds.length}
                onClick={() => {
                  onSelectionChange([]);
                  setActiveObjective('');
                  setPopupPin(null);
                  setTouchTask('');
                }}
              >
                選択を解除
              </button>
            }
          />
          <div
            data-task-scroll
            role="region"
            aria-label="タスク行（スクロール）"
            tabIndex={0}
            className="min-h-0 max-h-[65dvh] flex-1 overflow-auto overscroll-contain rounded-b-xl pb-16 [overflow-anchor:none] [scrollbar-gutter:stable] lg:max-h-none"
          >
            <MapTaskSelectionTable
              tasks={tasks}
              snapshot={snapshot}
              mapId={mapId}
              selectedIds={selectedIds}
              onToggle={toggle}
              onDetails={setDetailTaskId}
              onComplete={onComplete}
              completionDisabled={completionDisabled}
              highlightedTask={highlightedRowTask}
              onHover={setHoveredRowTask}
              onFocusTask={setFocusedTask}
            />
            {selectedTasks.some((selected) => !tasks.some((task) => task.id === selected.id)) && (
              <p className="border-t border-[var(--ui-line)] px-3 py-2 text-xs text-[var(--ui-muted)]">
                検索で非表示になった選択タスクも地図に表示しています。
              </p>
            )}
          </div>
        </section>
        <div className="contents">
          <div className="order-1 flex h-[56dvh] min-h-80 min-w-0 flex-col gap-2 lg:col-start-1 lg:row-start-1 lg:h-full lg:min-h-0">
            {map && image ? (
              <>
                <MapExitFilters
                  points={exits}
                  enabled={exitFilters}
                  onToggle={(filter) => {
                    setActiveExitId('');
                    setExitFilters((current) => {
                      const next = new Set(current);
                      if (next.has(filter)) next.delete(filter);
                      else next.add(filter);
                      return next;
                    });
                  }}
                />
                <MapViewport
                  key={mapId}
                  image={image}
                  backgroundImage={backgroundImage}
                  name={mapName}
                  onMapInteraction={() => {
                    setPopupPin(null);
                    setActiveExitId('');
                    setTouchTask('');
                  }}
                  attribution={
                    <>
                      地図 ©{' '}
                      <a
                        className="underline"
                        href={map.authorLink}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {map.author}
                      </a>
                      {(image.kind === 'svg' || backgroundImage?.kind === 'svg') && (
                        <>
                          <br />
                          <a
                            className="underline"
                            href="https://creativecommons.org/licenses/by-nc-sa/4.0/"
                            target="_blank"
                            rel="noreferrer"
                          >
                            CC BY-NC-SA 4.0
                          </a>
                          <br />
                          階層の表示・濃さを調整
                        </>
                      )}
                    </>
                  }
                  floorControls={
                    map.layers && (
                      <MapFloorControls
                        layers={map.layers}
                        selectedId={layerId}
                        onChange={(id) => {
                          setChosenLayer(id);
                          setPopupPin(null);
                          setActiveExitId('');
                          setTouchTask('');
                        }}
                      />
                    )
                  }
                  controls={
                    <label className="flex items-center gap-1 text-[11px] text-[var(--ui-muted)]">
                      <span className="hidden sm:inline">ピン</span>
                      <select
                        aria-label="ピンサイズ"
                        className="ui-control min-h-9 py-1 text-xs pointer-coarse:min-h-11"
                        value={pinSize}
                        onChange={(event) =>
                          onPinSizeChange(Number(event.target.value) as MapPinSize)
                        }
                      >
                        {mapPinSizes.map((size, index) => (
                          <option key={size} value={size}>
                            {['小', '中', '大'][index]}
                          </option>
                        ))}
                      </select>
                    </label>
                  }
                >
                  {(view, size) => {
                    const groups = layoutMapPins(pins, view, size, pinSize);
                    const popupGroup =
                      popupPin &&
                      groups.find((group) =>
                        group.pins.some(
                          (pin) =>
                            objectiveKey(pin.task, pin.objective) === popupPin.key &&
                            pin.left === popupPin.left &&
                            pin.top === popupPin.top,
                        ),
                      );
                    return (
                      <>
                        {!!areas.length && (
                          <svg
                            aria-label="選択したタスクのキルエリア"
                            className="pointer-events-none absolute"
                            viewBox="0 0 100 100"
                            preserveAspectRatio="none"
                            style={{
                              left: `${view.x * 100}%`,
                              top: `${view.y * 100}%`,
                              width: `${view.width * 100}%`,
                              height: `${view.height * 100}%`,
                            }}
                          >
                            {areas.map(({ task, objective, points, onLayer }, index) => (
                              <polygon
                                opacity={onLayer ? 1 : 0.28}
                                key={`${task.id}:${objective.id}:${index}`}
                                points={points
                                  .map((point) => `${point.left},${point.top}`)
                                  .join(' ')}
                                fill={
                                  activeObjective === objectiveKey(task, objective)
                                    ? 'rgba(255,255,255,0.16)'
                                    : 'rgba(212,212,212,0.08)'
                                }
                                stroke={
                                  activeObjective === objectiveKey(task, objective)
                                    ? 'rgba(255,255,255,0.8)'
                                    : 'rgba(212,212,212,0.45)'
                                }
                                strokeWidth="2"
                                vectorEffect="non-scaling-stroke"
                              >
                                <title>
                                  {task.name}：{objective.description}
                                </title>
                              </polygon>
                            ))}
                          </svg>
                        )}
                        {pins.map((pin, index) => (
                          <span
                            key={index}
                            aria-hidden="true"
                            className="pointer-events-none absolute size-1 -translate-x-1/2 -translate-y-1/2 rounded-full border border-black/80 bg-white/75"
                            style={{
                              left: `${(view.x + (pin.left / 100) * view.width) * 100}%`,
                              top: `${(view.y + (pin.top / 100) * view.height) * 100}%`,
                              opacity: pin.onLayer ? 1 : 0.55,
                            }}
                          />
                        ))}
                        <MapExitOverlay
                          points={visibleExits}
                          view={view}
                          size={size}
                          selectedId={activeExitId}
                          onSelect={(id) => {
                            setActiveExitId(id);
                            setPopupPin(null);
                            setActiveObjective('');
                            setTouchTask('');
                          }}
                        />
                        {groups.map(({ pins: group, x, y, width }) => {
                          const [anchor] = group;
                          return (
                            <div
                              key={`${objectiveKey(anchor.task, anchor.objective)}:${anchor.left}:${anchor.top}`}
                              className="absolute flex w-max max-w-36 -translate-x-1/2 -translate-y-full flex-wrap justify-center gap-0.5"
                              style={{
                                left: x,
                                top: y,
                                width,
                              }}
                            >
                              {[
                                ...new Map(
                                  [...group]
                                    .sort((a, b) => Number(a.onLayer) - Number(b.onLayer))
                                    .map((pin) => [objectiveKey(pin.task, pin.objective), pin]),
                                ).values(),
                              ].map(({ task, objective, left, top, onLayer }) => {
                                const style = markerStyle(objective);
                                const key = objectiveKey(task, objective);
                                return (
                                  <button
                                    key={key}
                                    type="button"
                                    aria-label={`${task.name} · ${style.label}: ${objective.description}`}
                                    aria-pressed={
                                      popupPin?.key === key &&
                                      popupPin.left === left &&
                                      popupPin.top === top
                                    }
                                    className="grid shrink-0 place-items-center rounded-full border border-neutral-200/85 bg-neutral-950/90 font-bold text-white aria-pressed:border-white aria-pressed:text-white aria-pressed:ring-1 aria-pressed:ring-white/80 data-[task-highlighted=true]:border-white data-[task-highlighted=true]:ring-1 data-[task-highlighted=true]:ring-white/80"
                                    data-map-layer={onLayer ? 'current' : 'other'}
                                    data-task-pin={task.id}
                                    data-task-highlighted={highlightedPinTask === task.id}
                                    onPointerEnter={(event) => {
                                      if (event.pointerType !== 'touch') setHoveredPinTask(task.id);
                                    }}
                                    onPointerLeave={(event) => {
                                      if (event.pointerType !== 'touch') setHoveredPinTask('');
                                    }}
                                    onFocus={(event) => {
                                      if (event.currentTarget.matches(':focus-visible'))
                                        setFocusedTask(task.id);
                                    }}
                                    onBlur={() => setFocusedTask('')}
                                    style={{
                                      width: pinSize,
                                      height: pinSize,
                                      opacity: onLayer ? 1 : 0.55,
                                      fontSize:
                                        style.symbol === 'EXIT'
                                          ? pinSize === 24
                                            ? 7
                                            : pinSize === 32
                                              ? 9
                                              : 12
                                          : pinSize === 24
                                            ? 12
                                            : pinSize === 32
                                              ? 14
                                              : 18,
                                    }}
                                    onPointerDown={(event) => {
                                      event.stopPropagation();
                                      if (event.pointerType === 'touch') {
                                        setHoveredPinTask('');
                                        setHoveredRowTask('');
                                        setFocusedTask('');
                                      }
                                      setTouchTask(event.pointerType === 'touch' ? task.id : '');
                                    }}
                                    onPointerCancel={(event) => {
                                      if (event.pointerType === 'touch') setTouchTask('');
                                    }}
                                    onClick={() => {
                                      setActiveExitId('');
                                      if (
                                        popupPin?.key === key &&
                                        popupPin.left === left &&
                                        popupPin.top === top
                                      ) {
                                        setPopupPin(null);
                                        setActiveObjective('');
                                        setTouchTask('');
                                      } else {
                                        setActiveObjective(key);
                                        setPopupPin({ key, left, top });
                                      }
                                    }}
                                  >
                                    {style.symbol}
                                  </button>
                                );
                              })}
                            </div>
                          );
                        })}
                        {popupGroup && active && popupPin?.key === activeObjective && (
                          <MapPinPopup
                            anchor={{ x: popupGroup.x, y: popupGroup.y, height: popupGroup.height }}
                            size={size}
                            label={markerStyle(active.objective).label}
                            details={objectivePopupDetails(
                              active.objective,
                              active.task,
                              snapshot,
                              mapId,
                            )}
                            taskName={active.task.name}
                            onClose={() => {
                              setPopupPin(null);
                              setTouchTask('');
                            }}
                          />
                        )}
                      </>
                    );
                  }}
                </MapViewport>
              </>
            ) : (
              <div className="flex aspect-[16/9] items-center justify-center rounded border border-[var(--ui-line)] bg-[var(--ui-surface)] p-4 text-center text-sm text-[var(--ui-muted)]">
                このマップの地図表示は準備中です。タスクは表から選択できます。
              </div>
            )}
          </div>
        </div>
      </div>
      <TaskPinConnections root={section} taskId={connectedTask} />
      <FirQuickSearch />
    </section>
  );
}
