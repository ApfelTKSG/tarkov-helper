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

/** Expand omitted named targets without repeating broad API categories or dropping conditions. */
export function objectiveTargetNote(objective: Objective): string | undefined {
  if (objective.type !== 'shoot') return;
  // Generic objectives already describe the category; enumerating every boss/Scav alias is noisy.
  if (/any\s+(?:boss|target)|いずれかのボス|任意のボス/i.test(objective.description)) return;
  const genericTargets = new Set([
    'scav',
    'scavs',
    '狙撃手',
    '任意の目標',
    '任意のpmc',
    'pmc',
    'pmc operatives',
    'any pmc operatives',
  ]);
  const normalize = (text: string) =>
    text
      .normalize('NFKC')
      .toLowerCase()
      .replace(/rogues?/g, 'ローグ')
      .replace(/raiders?/g, 'レイダー')
      .replace(/\s+/g, '');
  const description = normalize(objective.description);
  const missing = [...new Set(objective.targetNames ?? [])].filter(
    (name) =>
      name.trim() &&
      !genericTargets.has(name.toLowerCase()) &&
      !description.includes(normalize(name)) &&
      !(description.includes('goons') && ['Big Pipe', 'Birdeye', 'Knight'].includes(name)),
  );
  if (!missing.length) return;
  return `${missing.join('・')}も対象`;
}
