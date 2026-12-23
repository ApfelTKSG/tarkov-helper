import questEnglishNames from './quest-item-english-names.json' with { type: 'json' };
import objectiveTranslations from './objective-translations-ja.json' with { type: 'json' };
import type { GameItem, GameSnapshot, Objective } from './game';

export type ItemLanguage = 'ja' | 'en';
export const DISPLAY_PREFERENCES_KEY = 'tarkov-helper.display-preferences.v1';

export function parseItemLanguage(raw: string | null): ItemLanguage {
  if (!raw) return 'ja';
  const saved: unknown = JSON.parse(raw);
  return saved &&
    typeof saved === 'object' &&
    'itemLanguage' in saved &&
    saved.itemLanguage === 'en'
    ? 'en'
    : 'ja';
}

export function objectiveItemIds(objective: Objective): string[] {
  return [
    ...new Set([
      ...(objective.item ? [objective.item] : []),
      ...(objective.questItem ? [objective.questItem] : []),
      ...(objective.markerItem ? [objective.markerItem] : []),
      ...(objective.items ?? []),
      ...(objective.requiredKeys?.flat() ?? []),
      ...(objective.wearing?.flat() ?? []),
      ...(objective.weapons ?? []),
    ]),
  ];
}

function localizedItem(item: GameItem, language: ItemLanguage): GameItem {
  const englishName =
    item.englishName ?? (questEnglishNames as Record<string, string>)[item.id] ?? item.name;
  const japaneseName = item.japaneseName ?? item.name;
  return {
    ...item,
    englishName,
    japaneseName,
    name: language === 'en' ? englishName : japaneseName,
  };
}

/** A display projection only: never mutate, hash, or persist this over the verified API snapshot. */
export function localizedSnapshot(snapshot: GameSnapshot, language: ItemLanguage): GameSnapshot {
  const items = Object.fromEntries(
    Object.entries(snapshot.items).map(([id, item]) => [id, localizedItem(item, language)]),
  );
  const questItems = Object.fromEntries(
    Object.entries(snapshot.questItems ?? {}).map(([id, item]) => [
      id,
      localizedItem(item, language),
    ]),
  );
  const tasks = snapshot.tasks.map((task) => ({
    ...task,
    objectives: task.objectives.map((objective) => {
      const originalDescription = objective.originalDescription ?? objective.description;
      let description =
        (objectiveTranslations as Record<string, string>)[originalDescription] ??
        originalDescription;
      const subjectIds = objective.questItem
        ? [objective.questItem]
        : objective.item
          ? [objective.item]
          : (objective.items ?? []);
      const subjectNames = subjectIds.map((id) => (items[id] ?? questItems[id])?.name);
      if (description.includes('{items}')) {
        description =
          subjectNames.length && subjectNames.every(Boolean)
            ? description.replaceAll('{items}', [...new Set(subjectNames)].join(' / '))
            : originalDescription;
      }
      description = description.replaceAll(
        '{marker}',
        items[objective.markerItem ?? '']?.name ?? 'MS2000 Marker',
      );
      const substitutions = objectiveItemIds(objective)
        .flatMap((id) => {
          const item = items[id] ?? questItems[id];
          return item
            ? [item.englishName, item.japaneseName]
                .filter((name): name is string => !!name && name !== item.name && name.length >= 3)
                .map((name) => [name, item.name] as const)
            : [];
        })
        .sort((a, b) => b[0].length - a[0].length);
      for (const [from, to] of substitutions) description = description.split(from).join(to);
      return { ...objective, description, originalDescription };
    }),
  }));
  return { ...snapshot, items, questItems, tasks };
}
