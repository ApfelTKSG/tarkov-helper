'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { firTaskScope } from '@/src/domain/fir-catalog';
import type { GameTask } from '@/src/domain/game';
import { useGame } from '@/app/context/GameContext';
import { prestigeCoverage } from '@/src/domain/prestige';
import ItemOverview from './ItemOverview';
import { COLLECTOR_ID } from './CollectorBadge';
import TaskSearchToolbar, { ToolbarFilterButton } from './TaskSearchToolbar';

const scopeFilters = [
  { value: 'all', label: 'すべて' },
  { value: 'tasks', label: 'タスク' },
  { value: 'collector', label: 'Collector' },
] as const;
type Scope = (typeof scopeFilters)[number]['value'];
type FirProps = { tasks: GameTask[]; initialScope?: Scope };
export default function FirDashboard(props: FirProps) {
  return (
    <Suspense fallback={<p>FiRを読み込み中…</p>}>
      <FirDashboardRoute {...props} />
    </Suspense>
  );
}
function FirDashboardRoute(props: FirProps) {
  const params = useSearchParams();
  const query = params.get('query') ?? '';
  return <FirDashboardContent key={query} {...props} initialQuery={query} />;
}
function FirDashboardContent({
  tasks,
  initialScope = 'all',
  initialQuery = '',
}: {
  tasks: GameTask[];
  initialScope?: Scope;
  initialQuery?: string;
}) {
  const { profile, snapshot } = useGame();
  const [scope, setScope] = useState<Scope>(initialScope);
  const [query, setQuery] = useState(initialQuery);
  const [remainingOnly, setRemainingOnly] = useState(false);
  const showPrestigeNote =
    scope !== 'collector' &&
    snapshot &&
    (profile.prestige === undefined || !prestigeCoverage(snapshot, profile.prestige));
  const scoped = firTaskScope(tasks, profile).filter(
    (task) =>
      scope === 'all' ||
      (scope === 'collector' ? task.id === COLLECTOR_ID : task.id !== COLLECTOR_ID),
  );
  return (
    <div className="ui-card flex min-h-0 min-w-0 flex-1 flex-col">
      <h1 className="px-3 pt-3 font-semibold sm:px-4">FiRアイテム</h1>
      <TaskSearchToolbar
        query={query}
        onQueryChange={setQuery}
        placeholder="アイテム・タスクを検索"
        searchLabel="FiRアイテム検索"
        filterLabel="FiRの用途"
        filters={scopeFilters}
        activeFilter={scope}
        onFilterChange={setScope}
        actions={
          <div className="rounded-lg border border-[var(--ui-line)] p-0.5">
            <ToolbarFilterButton
              label="未確保のみ"
              pressed={remainingOnly}
              onClick={() => setRemainingOnly((current) => !current)}
            />
          </div>
        }
        footer={
          showPrestigeNote && (
            <details className="text-xs text-[var(--ui-muted)]">
              <summary className="cursor-pointer">New Beginningの対象アイテム</summary>
              <p className="mt-1">
                {profile.prestige === undefined
                  ? '設定でプレステージを入力すると、必要アイテムが表示されます。'
                  : '現在のプレステージの必要アイテムは未収録です。'}
              </p>
            </details>
          )
        }
      />
      <ItemOverview tasks={scoped} query={query} remainingOnly={remainingOnly} />
    </div>
  );
}
