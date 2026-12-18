'use client';

import { useGame } from '@/app/context/GameContext';
import type { ItemLanguage } from '@/src/domain/display-language';

export default function LanguageSettings() {
  const { itemLanguage, changeItemLanguage, displayPreferencesError } = useGame();
  return (
    <section aria-label="表示言語" className="space-y-3 rounded border border-[var(--ui-line)] p-4">
      <h2 className="font-semibold">表示言語</h2>
      <label className="flex flex-wrap items-center gap-3 text-sm">
        アイテム名の言語
        <select
          className="ui-control min-h-11"
          value={itemLanguage}
          onChange={(event) => changeItemLanguage(event.target.value as ItemLanguage)}
        >
          <option value="ja">日本語</option>
          <option value="en">English</option>
        </select>
      </label>
      <p className="text-sm text-[var(--ui-muted)]">
        どちらの名前でも検索できます。日本語訳がないアイテムは英語で表示します。
      </p>
      <p className="text-sm text-[var(--ui-muted)]">
        タスクの目標文は日本語を基本に表示し、訳がない文は原文を表示します。
      </p>
      {displayPreferencesError && (
        <p role="alert" className="text-sm text-amber-200">
          {displayPreferencesError}
        </p>
      )}
    </section>
  );
}
