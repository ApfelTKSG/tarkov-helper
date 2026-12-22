'use client';

import { useId } from 'react';
import { useGame } from '@/app/context/GameContext';
import ApiImage from './ApiImage';

export default function CharacterSettings() {
  const { profile, snapshot, edit, storageError, ready } = useGame();
  const prestigeLabel = useId();
  const disabled = !ready || !!storageError;
  const prestigeIcon = snapshot?.prestige.find(
    (p) => p.prestigeLevel === profile.prestige,
  )?.imageLink;
  const maximumPrestige = Math.max(
    6,
    profile.prestige ?? 0,
    ...(snapshot?.prestige.map((p) => p.prestigeLevel) ?? []),
  );
  return (
    <section aria-label="陣営・プレステージ" className="ui-card space-y-3 p-4">
      <h2 className="font-semibold">陣営・プレステージ</h2>
      <div className="flex flex-wrap items-end gap-4">
        <label className="grid gap-1 text-sm">
          陣営
          <select
            className="ui-control h-10 w-36"
            value={profile.faction ?? ''}
            disabled={disabled}
            onChange={(e) =>
              edit((p) => ({
                ...p,
                faction: e.target.value === '' ? undefined : (e.target.value as 'USEC' | 'BEAR'),
              }))
            }
          >
            <option value="">未入力</option>
            <option>USEC</option>
            <option>BEAR</option>
          </select>
        </label>
        <div className="grid w-36 gap-1 text-sm leading-5">
          <span id={prestigeLabel}>プレステージ</span>
          <div
            role="group"
            aria-labelledby={prestigeLabel}
            className="flex h-10 items-center justify-between rounded border border-slate-600 bg-slate-900"
            title="現在達成しているプレステージ"
          >
            <button
              type="button"
              aria-label="プレステージを下げる"
              disabled={disabled || profile.prestige === 0}
              className="h-full w-8 shrink-0 rounded-l hover:bg-slate-700 disabled:opacity-30"
              onClick={() => edit((p) => ({ ...p, prestige: Math.max(0, (p.prestige ?? 1) - 1) }))}
            >
              ←
            </button>
            <span aria-live="polite" className="flex min-w-0 items-center justify-center">
              {prestigeIcon ? (
                <ApiImage
                  src={prestigeIcon}
                  name={`プレステージ ${profile.prestige}`}
                  className="h-9 w-12 object-contain"
                />
              ) : (
                <span className="text-xs text-slate-300">
                  {profile.prestige === undefined
                    ? '未入力'
                    : profile.prestige === 0
                      ? '未達成'
                      : `段階 ${profile.prestige}`}
                </span>
              )}
            </span>
            <button
              type="button"
              aria-label="プレステージを上げる"
              disabled={disabled || (profile.prestige ?? -1) >= maximumPrestige}
              className="h-full w-8 shrink-0 rounded-r hover:bg-slate-700 disabled:opacity-30"
              onClick={() => edit((p) => ({ ...p, prestige: (p.prestige ?? -1) + 1 }))}
            >
              →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
