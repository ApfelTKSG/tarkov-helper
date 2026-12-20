'use client';

import { useGame } from '@/app/context/GameContext';
import { accessGates, accessUnlocked, type AccessGate } from '@/src/domain/access-gates';

export default function AccessSettings() {
  const { profile, edit, storageError } = useGame();
  return (
    <section
      aria-label="コンテンツの解放状況"
      className="space-y-3 rounded border border-[var(--ui-line)] p-4"
    >
      <h2 className="font-semibold">コンテンツの解放状況</h2>
      <p className="text-sm text-[var(--ui-muted)]">
        APIに解放までの条件が収録されていないため、ゲーム内で解放できたものを記録してください。それぞれ独立した設定です。Lightkeeper・BTRは最初のタスクの受注・完了記録からも自動判定します。
      </p>
      {(Object.keys(accessGates) as AccessGate[]).map((gate) => (
        <label key={gate} className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
          <input
            type="checkbox"
            className="mt-1 size-4 shrink-0 accent-[var(--ui-accent)]"
            checked={accessUnlocked(gate, profile)}
            disabled={!!storageError}
            onChange={(event) => {
              const unlocked = event.target.checked;
              edit((current) => ({
                ...current,
                accessUnlocks: { ...current.accessUnlocks, [gate]: unlocked },
              }));
            }}
          />
          <span>
            {accessGates[gate].label}
            <span className="mt-1 block text-xs text-[var(--ui-muted)]">
              {accessGates[gate].hint}
            </span>
          </span>
        </label>
      ))}
      <p className="text-xs text-[var(--ui-muted)]">
        記録を外しても完了・受注の進捗は削除しません。ゲーム内で受注済みとして記録したタスクは、引き続き進行可能として扱います。
      </p>
    </section>
  );
}
