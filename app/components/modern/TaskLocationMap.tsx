'use client';

import { useState } from 'react';
import type { GameSnapshot, GameTask, Objective } from '@/src/domain/game';
import { taskPins, taskAreas } from '@/src/domain/task-pins';
import { taskMaps, mapImage } from '@/src/domain/task-maps';
import MapViewport from './MapViewport';
import MapFloorControls from './MapFloorControls';
import MapTaskSelectionTable from './MapTaskSelectionTable';
import MapPinPopup from './MapPinPopup';
import { objectiveSummary } from '@/src/domain/objective-summary';
import { isTransitObjective } from '@/src/domain/objective-map-locations';
import { layoutMapPins, mapPinSizes, type MapPinSize } from '@/src/domain/map-viewport';

const markerStyles: Partial<Record<string, { label: string; symbol: string; color: string }>> = {
  findQuestItem: { label: '回収', symbol: '↓', color: 'border-emerald-300 text-emerald-200' },
  findItem: { label: '回収', symbol: '↓', color: 'border-emerald-300 text-emerald-200' },
  plantItem: { label: '設置', symbol: '◇', color: 'border-amber-300 text-amber-200' },
  plantQuestItem: { label: '設置', symbol: '◇', color: 'border-amber-300 text-amber-200' },
  mark: { label: 'マーク', symbol: '◇', color: 'border-amber-300 text-amber-200' },
  visit: { label: '訪問', symbol: '◎', color: 'border-sky-300 text-sky-200' },
  experience: { label: '訪問', symbol: '◎', color: 'border-sky-300 text-sky-200' },
  shoot: { label: 'エリア内で撃破', symbol: '＋', color: 'border-rose-300 text-rose-200' },
  extract: { label: '生還', symbol: '↗', color: 'border-slate-300 text-slate-100' },
  giveItem: { label: '引き渡し', symbol: '→', color: 'border-slate-300 text-slate-100' },
  giveQuestItem: { label: '引き渡し', symbol: '→', color: 'border-slate-300 text-slate-100' },
};
function markerStyle(objective: Objective) {
  if (isTransitObjective(objective))
    return { label: 'トランジット', symbol: '⇢', color: 'border-sky-300 text-sky-200' };
  return (
    markerStyles[objective.type] ?? {
      label: '目標',
      symbol: '•',
      color: 'border-sky-300 text-sky-200',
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
  snapshot: GameSnapshot;
  query: string;
  onQueryChange: (query: string) => void;
  pinSize: MapPinSize;
  onPinSizeChange: (size: MapPinSize) => void;
}) {
  const [activeObjective, setActiveObjective] = useState('');
  const [popupPin, setPopupPin] = useState<{ key: string; left: number; top: number } | null>(null);
  const map = taskMaps[mapId];
  const [chosenLayer, setChosenLayer] = useState('');
  const layerId = chosenLayer || map?.defaultLayer;
  const image = map && mapImage(map, layerId);
  const backgroundImage =
    map && image?.kind === 'tiles' && layerId !== map.defaultLayer
      ? mapImage(map, map.defaultLayer)
      : undefined;
  const mapName = snapshot.maps.find((entry) => entry.id === mapId)?.name ?? 'マップ';
  const pins = selectedTasks.flatMap((task) =>
    taskPins(task.objectives, mapId, layerId, snapshot).map((pin) => ({ ...pin, task })),
  );
  const areas = selectedTasks.flatMap((task) =>
    taskAreas(task.objectives, mapId, layerId).map((area) => ({ ...area, task })),
  );
  const objectivesWithPins = new Set(
    [...pins, ...areas].map(({ task, objective }) => objectiveKey(task, objective)),
  );
  const active = selectedTasks
    .flatMap((task) => task.objectives.map((objective) => ({ task, objective })))
    .find(({ task, objective }) => objectiveKey(task, objective) === activeObjective);
  const itemName = (id: string) => snapshot.items[id]?.name ?? `名称不明（${id}）`;
  const names = (ids: string[]) => ids.map(itemName).join(' / ');
  const toggle = (id: string) =>
    onSelectionChange(
      selectedIds.includes(id) ? selectedIds.filter((entry) => entry !== id) : [...selectedIds, id],
    );
  const selectObjective = (task: GameTask, objective: Objective) => {
    setActiveObjective(objectiveKey(task, objective));
    setPopupPin(null);
  };

  return (
    <section
      aria-label={`${mapName} のタスク地図`}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded border border-[var(--ui-line)] p-3 [overflow-anchor:none] lg:overflow-hidden"
    >
      <div className="grid min-h-0 items-stretch gap-3 lg:h-full lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:grid-rows-[minmax(0,1fr)]">
        <div className="order-2 flex min-h-0 min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <h2 className="font-semibold">今回進めるタスク</h2>
            <span aria-live="polite">{selectedTasks.length}件選択</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              aria-label="タスク・アイテム検索"
              placeholder="タスク・アイテムを検索"
              className="ui-control min-h-11 min-w-0 flex-1"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
            />
            <button
              type="button"
              className="ui-control min-h-11"
              disabled={!selectedIds.length}
              onClick={() => {
                onSelectionChange([]);
                setActiveObjective('');
                setPopupPin(null);
              }}
            >
              選択を解除
            </button>
          </div>
          <div className="min-h-0 max-h-[65dvh] flex-1 space-y-3 overflow-y-auto overscroll-contain [overflow-anchor:none] [scrollbar-gutter:stable] lg:max-h-none">
            <MapTaskSelectionTable
              tasks={tasks}
              snapshot={snapshot}
              mapId={mapId}
              selectedIds={selectedIds}
              onToggle={toggle}
            />
            {selectedTasks.some((selected) => !tasks.some((task) => task.id === selected.id)) && (
              <p className="text-xs text-slate-400">
                検索で非表示になった選択タスクも地図に表示しています。
              </p>
            )}
            {active && (
              <div
                role="region"
                aria-label="選択した目標の詳細"
                className="space-y-2 border-l-2 border-[var(--ui-accent)] bg-[var(--ui-surface)] p-3 text-sm"
              >
                <p className="font-semibold">
                  {active.task.name} · {markerStyle(active.objective).label}
                </p>
                <p>{active.objective.description}</p>
                {!!active.objective.requiredKeys?.length && (
                  <p>
                    この目標の鍵：
                    {active.objective.requiredKeys.map((group) => `［${names(group)}］`).join('、')}
                  </p>
                )}
                {!!(active.objective.items?.length || active.objective.item) && (
                  <p>
                    {['plantItem', 'plantQuestItem'].includes(active.objective.type)
                      ? '持込品'
                      : '対象アイテム'}
                    ：
                    {names(
                      active.objective.items?.length
                        ? active.objective.items
                        : [active.objective.item!],
                    )}{' '}
                    × {active.objective.count ?? 1}
                    {active.objective.foundInRaid ? '（FiR必須）' : ''}
                  </p>
                )}
                {active.objective.markerItem && (
                  <p>
                    持込品：{itemName(active.objective.markerItem)} × {active.objective.count ?? 1}
                  </p>
                )}
                {active.objective.foundInRaid &&
                  !active.objective.items?.length &&
                  !active.objective.item && <p>FiR必須</p>}
                {!active.objective.requiredKeys?.length && (
                  <p className="text-xs text-slate-400">この目標に対応する鍵の登録はありません。</p>
                )}
              </div>
            )}
            {!!selectedTasks.length && (
              <details className="min-w-0 space-y-3">
                <summary className="cursor-pointer py-2 text-sm text-[var(--ui-muted)]">
                  選択したタスクの目標（{selectedTasks.length}件）
                </summary>
                <div className="space-y-4">
                  {selectedTasks.map((task) => {
                    const trader = snapshot.traders.find((entry) => entry.id === task.trader);
                    const jpWiki =
                      trader &&
                      `https://wikiwiki.jp/eft/${encodeURIComponent(trader.englishName)}/${encodeURIComponent(task.englishName.replace(/\s*\[PVP ZONE\]$/i, '').trim())}`;
                    const keys =
                      task.neededKeys
                        ?.filter((entry) => entry.map === mapId)
                        .flatMap((entry) => entry.keys) ?? [];
                    return (
                      <div key={task.id} className="min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <h3 className="break-words font-semibold">{task.name}</h3>
                          {task.wikiLink && (
                            <a
                              className="ui-link inline-flex min-h-11 items-center underline"
                              href={task.wikiLink}
                              target="_blank"
                              rel="noreferrer"
                            >
                              英語Wiki
                            </a>
                          )}
                          {jpWiki && (
                            <a
                              className="ui-link inline-flex min-h-11 items-center underline"
                              href={jpWiki}
                              target="_blank"
                              rel="noreferrer"
                            >
                              日本語Wiki
                            </a>
                          )}
                          <button
                            className="ui-control ml-auto min-h-11"
                            onClick={() => toggle(task.id)}
                            aria-label={`${task.name} の選択を解除`}
                          >
                            解除
                          </button>
                        </div>
                        {!!keys.length && (
                          <p className="text-xs text-slate-400">
                            タスク全体の鍵候補：{names([...new Set(keys)])}
                          </p>
                        )}
                        <ul
                          aria-label={`${task.name} の目標`}
                          className="divide-y divide-[var(--ui-line)] border-y border-[var(--ui-line)]"
                        >
                          {task.objectives.map((objective) => {
                            const style = markerStyle(objective);
                            const key = objectiveKey(task, objective);
                            return (
                              <li key={objective.id}>
                                <button
                                  type="button"
                                  className="block min-h-11 w-full px-2 py-2 text-left text-sm break-words hover:bg-[var(--ui-surface)] aria-pressed:bg-[var(--ui-raised)]"
                                  aria-pressed={activeObjective === key}
                                  onClick={() => selectObjective(task, objective)}
                                >
                                  <span className="font-semibold">
                                    {style.symbol} {style.label}
                                  </span>{' '}
                                  {objective.description}
                                  {!objectivesWithPins.has(key) && (
                                    <span className="text-xs text-slate-400">
                                      （表示中の地図・階層にピンなし）
                                    </span>
                                  )}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </details>
            )}
          </div>
        </div>
        <div className="contents">
          <div className="order-1 flex h-[56dvh] min-h-80 min-w-0 flex-col gap-2 lg:col-start-1 lg:row-start-1 lg:h-full lg:min-h-0">
            {map && image ? (
              <>
                <MapViewport
                  key={`${mapId}:${layerId ?? 'all'}`}
                  image={image}
                  backgroundImage={backgroundImage}
                  name={mapName}
                  onMapInteraction={() => setPopupPin(null)}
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
                        }}
                      />
                    )
                  }
                  controls={
                    <label className="flex items-center gap-1 text-[11px] text-[var(--ui-muted)]">
                      ピン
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
                            {areas.map(({ task, objective, points }, index) => (
                              <polygon
                                key={`${task.id}:${objective.id}:${index}`}
                                points={points
                                  .map((point) => `${point.left},${point.top}`)
                                  .join(' ')}
                                fill={
                                  activeObjective === objectiveKey(task, objective)
                                    ? 'rgba(204,186,141,0.24)'
                                    : 'rgba(251,113,133,0.14)'
                                }
                                stroke={
                                  activeObjective === objectiveKey(task, objective)
                                    ? '#ccba8d'
                                    : '#fb7185'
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
                            className="pointer-events-none absolute size-1 -translate-x-1/2 -translate-y-1/2 rounded-full border border-black bg-white"
                            style={{
                              left: `${(view.x + (pin.left / 100) * view.width) * 100}%`,
                              top: `${(view.y + (pin.top / 100) * view.height) * 100}%`,
                            }}
                          />
                        ))}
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
                                  group.map((pin) => [objectiveKey(pin.task, pin.objective), pin]),
                                ).values(),
                              ].map(({ task, objective, left, top }) => {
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
                                    className={`grid shrink-0 place-items-center rounded-full border bg-slate-950 font-bold aria-pressed:ring-2 aria-pressed:ring-[var(--ui-accent)] ${style.color}`}
                                    style={{
                                      width: pinSize,
                                      height: pinSize,
                                      fontSize: pinSize === 24 ? 12 : pinSize === 32 ? 14 : 18,
                                    }}
                                    onPointerDown={(event) => event.stopPropagation()}
                                    onClick={() => {
                                      if (
                                        popupPin?.key === key &&
                                        popupPin.left === left &&
                                        popupPin.top === top
                                      ) {
                                        setPopupPin(null);
                                        setActiveObjective('');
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
                            summary={
                              active.objective.type === 'shoot' &&
                              active.objective.targetNames?.length
                                ? `${active.objective.targetNames.join(' / ')} × ${active.objective.count ?? 1}`
                                : objectiveSummary(active.objective, snapshot)
                            }
                            taskName={active.task.name}
                            onClose={() => setPopupPin(null)}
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
    </section>
  );
}
