'use client';

import { useState } from 'react';
import type { GameTask, Objective } from '@/src/domain/game';
import { svgMaps, taskPins } from '@/src/domain/task-pins';

type Pin = ReturnType<typeof taskPins>[number];

const markerStyles: Partial<Record<string, { label: string; symbol: string; color: string }>> = {
  findQuestItem: { label: '回収', symbol: '↓', color: 'border-emerald-300 text-emerald-200' },
  findItem: { label: '回収', symbol: '↓', color: 'border-emerald-300 text-emerald-200' },
  plantItem: { label: '設置', symbol: '◇', color: 'border-amber-300 text-amber-200' },
  plantQuestItem: { label: '設置', symbol: '◇', color: 'border-amber-300 text-amber-200' },
  mark: { label: 'マーク', symbol: '◇', color: 'border-amber-300 text-amber-200' },
  giveItem: { label: '引き渡し', symbol: '→', color: 'border-slate-300 text-slate-100' },
  giveQuestItem: { label: '引き渡し', symbol: '→', color: 'border-slate-300 text-slate-100' },
};

function markerStyle(objective: Objective) {
  return markerStyles[objective.type] ?? {
    label: '目標',
    symbol: '•',
    color: 'border-sky-300 text-sky-200',
  };
}

function groupNearbyPins(pins: Pin[]) {
  const groups: Pin[][] = [];
  for (const pin of pins) {
    const group = groups.find(([first]) => Math.hypot(first.left - pin.left, first.top - pin.top) < 2);
    if (group) group.push(pin);
    else groups.push([pin]);
  }
  return groups;
}

export default function TaskLocationMap({ mapId, tasks }: { mapId: string; tasks: GameTask[] }) {
  const [taskId, setTaskId] = useState('');
  const [activeObjective, setActiveObjective] = useState('');
  const [imageFailed, setImageFailed] = useState(false);
  const map = svgMaps[mapId];
  if (!map) return null;

  const task = tasks.find((entry) => entry.id === taskId)
    ?? tasks.find((entry) => taskPins(entry.objectives, mapId).length > 0)
    ?? tasks[0];
  const pins = task ? taskPins(task.objectives, mapId) : [];
  const groups = groupNearbyPins(pins);
  const objectivesWithPins = new Set(pins.map((pin) => pin.objective.id));

  return (
    <section aria-label={`${map.svg} のタスク地図`} className="min-h-0 flex-1 space-y-3 overflow-y-auto rounded border border-[var(--ui-line)] p-3">
      <label className="flex flex-wrap items-center gap-2 text-sm">
        地図に表示するタスク
        <select
          className="ui-control min-h-11 min-w-0 max-w-full"
          value={task?.id ?? ''}
          onChange={(event) => {
            setTaskId(event.target.value);
            setActiveObjective('');
          }}
        >
          {!task && <option value="">条件に合うタスクなし</option>}
          {tasks.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
        </select>
      </label>
      <div className="grid items-start gap-3 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0 space-y-2">
          {imageFailed ? (
            <p role="alert" className="text-sm text-rose-300">地図画像を読み込めませんでした。</p>
          ) : (
            <div className="relative overflow-hidden rounded bg-slate-950">
              {/* The map is an external SVG displayed as a static image. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`https://assets.tarkov.dev/maps/svg/${map.svg}.svg`}
                alt={`${map.svg} の地図`}
                className="block h-auto w-full"
                onError={() => setImageFailed(true)}
              />
              {pins.map((pin, index) => (
                <span
                  key={index}
                  aria-hidden="true"
                  className="pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-black bg-white"
                  style={{ left: `${pin.left}%`, top: `${pin.top}%` }}
                />
              ))}
              {groups.map((group, index) => {
                const [anchor] = group;
                return (
                  <div
                    key={index}
                    className="absolute flex max-w-28 -translate-x-1/2 -translate-y-full flex-wrap justify-center gap-0.5"
                    style={{ left: `${Math.min(93, Math.max(7, anchor.left))}%`, top: `${Math.max(14, anchor.top)}%` }}
                  >
                    {[...new Map(group.map(({ objective }) => [objective.id, objective])).values()].map((objective) => {
                      const style = markerStyle(objective);
                      return (
                        <button
                          key={objective.id}
                          type="button"
                          aria-label={`${style.label}のピン: ${objective.description}`}
                          aria-pressed={activeObjective === objective.id}
                          title={objective.description}
                          className={`grid size-7 place-items-center rounded-full border bg-slate-950 text-sm font-bold aria-pressed:ring-2 aria-pressed:ring-white ${style.color}`}
                          onClick={() => setActiveObjective(objective.id)}
                        >
                          {style.symbol}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
          <p className="text-xs text-slate-400">
            地図 © <a className="underline" href="https://github.com/the-hideout/tarkov-dev-svg-maps" target="_blank" rel="noreferrer">The Hideout</a>
            {' · '}<a className="underline" href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noreferrer">CC BY-NC-SA 4.0</a>
          </p>
        </div>
        <div className="space-y-2">
          {!pins.length && <p className="text-sm text-slate-400">この地図に表示できる地点がありません。</p>}
          {task && (
            <ul aria-label="タスクの目標" className="divide-y divide-slate-700 border-y border-slate-700">
              {task.objectives.map((objective) => {
                const style = markerStyle(objective);
                return (
                  <li key={objective.id}>
                    <div className={`px-2 py-2 text-sm ${activeObjective === objective.id ? 'bg-slate-700' : ''}`}>
                      {objectivesWithPins.has(objective.id) ? (
                        <button type="button" className="block min-h-11 w-full text-left hover:underline" aria-pressed={activeObjective === objective.id} onClick={() => setActiveObjective(objective.id)}>
                          <span className="font-semibold">{style.label}</span> {objective.description}
                        </button>
                      ) : (
                        <p><span className="font-semibold">{style.label}</span> {objective.description} <span className="text-xs text-slate-400">（この地図のピンなし）</span></p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
