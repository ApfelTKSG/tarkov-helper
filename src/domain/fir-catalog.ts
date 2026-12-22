import type { GameSnapshot, GameTask } from './game';
import type { Profile } from './profiles';
import { remainingFirItems, type ItemDemand } from './items.ts';
import { taskLoyaltyColumn } from './task-columns.ts';
import { traderAccessGate } from './access-gates.ts';
import { matchesPrestige, newBeginningStage } from './prestige.ts';

const collectorId = '5c51aac186f77432ea65c552';
export const firLoyaltyGroups = [
  { id: 'll1', label: 'LL1', rank: 1 },
  { id: 'll2', label: 'LL2', rank: 2 },
  { id: 'll3', label: 'LL3', rank: 3 },
  { id: 'll4', label: 'LL4', rank: 4 },
  { id: 'unknown', label: 'LL要確認・特殊条件', rank: 5 },
  { id: 'collector', label: 'Collector専用', rank: 6 },
  { id: 'secured', label: '確保済み', rank: 7 },
];
export function firTaskLoyalty(task: GameTask, allTasks: GameTask[]): number {
  return traderAccessGate(task.trader) ? 0 : taskLoyaltyColumn(task, allTasks);
}
export function firTaskScope(tasks: GameTask[], profile: Profile) {
  return tasks.filter(
    (task) =>
      matchesPrestige(task, profile.prestige) &&
      (profile.prestige !== undefined || newBeginningStage(task) === undefined) &&
      task.objectives.some((objective) => objective.type === 'giveItem' && objective.foundInRaid),
  );
}
export function firDemandLoyalty(
  demands: ItemDemand[],
  profile: Profile,
  levels: Map<string, number>,
) {
  const outstanding = demands.filter(
    (d) => (profile.objectiveCounts[`${d.taskId}:${d.objectiveId}`] ?? 0) < d.count,
  );
  const relevant = outstanding.length ? outstanding : demands;
  const regular = relevant.filter((d) => d.taskId !== collectorId);
  const known = [
    ...new Set(regular.map((d) => levels.get(d.taskId) ?? 0).filter((level) => level > 0)),
  ].sort((a, b) => a - b);
  const unknown = regular.some((d) => !levels.get(d.taskId));
  const collector = relevant.some((d) => d.taskId === collectorId);
  const group = !outstanding.length
    ? 'secured'
    : !regular.length && collector
      ? 'collector'
      : unknown || !known.length
        ? 'unknown'
        : `ll${known[0]}`;
  const uses = [
    ...known.map((level) => `LL${level}`),
    ...(unknown ? ['LL要確認'] : []),
    ...(collector ? ['Collector'] : []),
  ].join(' / ');
  return { group, uses, rank: firLoyaltyGroups.find((entry) => entry.id === group)!.rank };
}
export function firCatalog(tasks: GameTask[], profile: Profile, snapshot: GameSnapshot) {
  const groups = remainingFirItems(tasks, { ...profile, objectiveCounts: {} });
  const levels = new Map(tasks.map((task) => [task.id, firTaskLoyalty(task, snapshot.tasks)]));
  const entries = [
    ...groups.singles.map((group) => ({
      key: group.itemId,
      items: [group.itemId],
      demands: group.demands,
      maximum: group.count,
      title: snapshot.items[group.itemId]?.name ?? group.itemId,
    })),
    ...groups.alternatives.map((group) => ({
      key: `${group.demand.taskId}:${group.demand.objectiveId}`,
      items: group.candidates,
      demands: [group.demand],
      maximum: group.demand.count,
      title: `いずれか合計 · ${group.candidates.length}候補`,
    })),
  ];
  return entries.map((entry) => ({
    ...entry,
    value: entry.demands.reduce(
      (sum, d) =>
        sum + Math.min(profile.objectiveCounts[`${d.taskId}:${d.objectiveId}`] ?? 0, d.count),
      0,
    ),
    loyalty: firDemandLoyalty(entry.demands, profile, levels),
  }));
}
export type FirEntry = ReturnType<typeof firCatalog>[number];
export function matchesFirEntry(entry: FirEntry, query: string, snapshot: GameSnapshot) {
  const needle = query.normalize('NFKC').toLocaleLowerCase().trim();
  return (
    !needle ||
    [
      entry.title,
      ...entry.items.flatMap((id) => {
        const item = snapshot.items[id];
        return [id, item?.name, item?.englishName, item?.japaneseName, item?.shortName];
      }),
      ...entry.demands.flatMap((d) => {
        const task = snapshot.tasks.find((task) => task.id === d.taskId);
        return [d.taskName, task?.englishName];
      }),
    ]
      .filter(Boolean)
      .join(' ')
      .normalize('NFKC')
      .toLocaleLowerCase()
      .includes(needle)
  );
}

export function matchingFirItems(entry: FirEntry, query: string, snapshot: GameSnapshot): string[] {
  const needle = query.normalize('NFKC').toLocaleLowerCase().trim();
  if (!needle) return [];
  return entry.items.filter((id) => {
    const item = snapshot.items[id];
    return [id, item?.name, item?.englishName, item?.japaneseName, item?.shortName]
      .filter(Boolean)
      .join(' ')
      .normalize('NFKC')
      .toLocaleLowerCase()
      .includes(needle);
  });
}

/** When a search hits an alternative, identify that item without implying its count is separate. */
export function firEntryTitle(entry: FirEntry, query: string, snapshot: GameSnapshot): string {
  if (entry.items.length < 2) return entry.title;
  const matched = matchingFirItems(entry, query, snapshot);
  return matched.length
    ? matched.map((id) => snapshot.items[id]?.name ?? id).join(' / ')
    : entry.title;
}

/** Outstanding quantities, combined per LL; alternative candidates share these quantities. */
export function firQuickQuantities(
  entry: FirEntry,
  profile: Profile,
  snapshot: GameSnapshot,
): string[] {
  const groups = new Map<string, { count: number; rank: number }>();
  let hasOutstandingDemand = false;
  for (const demand of entry.demands) {
    const count = Math.max(
      0,
      demand.count - (profile.objectiveCounts[`${demand.taskId}:${demand.objectiveId}`] ?? 0),
    );
    if (!count) continue;
    hasOutstandingDemand = true;
    if (demand.taskId === collectorId) continue;
    const task = snapshot.tasks.find((task) => task.id === demand.taskId);
    const level = task ? firTaskLoyalty(task, snapshot.tasks) : 0;
    const label = level ? `LL${level}` : 'LL要確認';
    const rank = level || 5;
    const previous = groups.get(label);
    groups.set(label, { count: (previous?.count ?? 0) + count, rank });
  }
  if (!hasOutstandingDemand) return ['確保済み'];
  return [...groups]
    .sort((a, b) => a[1].rank - b[1].rank)
    .map(([label, value]) => `${value.count}個（${label}）`);
}
export function firQuickRows(
  entries: FirEntry[],
  query: string,
  profile: Profile,
  snapshot: GameSnapshot,
) {
  const needle = query.normalize('NFKC').toLocaleLowerCase().trim();
  if (!needle) return [];
  return entries
    .flatMap((entry) =>
      entry.items
        .filter((id) => {
          const item = snapshot.items[id];
          return [id, item?.name, item?.englishName, item?.japaneseName, item?.shortName]
            .filter(Boolean)
            .join(' ')
            .normalize('NFKC')
            .toLocaleLowerCase()
            .includes(needle);
        })
        .map((itemId) => ({
          key: `${entry.key}:${itemId}`,
          itemId,
          name: snapshot.items[itemId]?.name ?? itemId,
          quantities: firQuickQuantities(entry, profile, snapshot),
          alternatives: entry.items.length > 1,
          collector: entry.demands.some((demand) => demand.taskId === collectorId),
          rank: entry.loyalty.rank,
        })),
    )
    .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name, 'ja'));
}
