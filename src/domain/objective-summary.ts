import type { GameSnapshot, Objective } from './game';

/** Use known item names; preserve the supplied instruction when names are missing. */
export function objectiveSummary(objective: Objective, snapshot: GameSnapshot): string {
  const itemActions = [
    'findItem',
    'findQuestItem',
    'plantItem',
    'plantQuestItem',
    'giveItem',
    'giveQuestItem',
  ];
  if (!itemActions.includes(objective.type)) return objective.description;
  const ids = objective.questItem
    ? [objective.questItem]
    : objective.items?.length
      ? objective.items
      : objective.item
        ? [objective.item]
        : [];
  const names = [...new Set(ids)].map(
    (id) => snapshot.items[id]?.name ?? snapshot.questItems?.[id]?.name,
  );
  if (!names.length || names.some((name) => !name)) return objective.description;
  return `${names.join(' / ')}${(objective.count ?? 1) > 1 ? ` × ${objective.count}` : ''}`;
}
