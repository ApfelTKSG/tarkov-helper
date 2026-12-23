import catalog from './story-catalog.json' with { type: 'json' };
import type { GameSnapshot, GameTask } from './game';
import type { Profile } from './profiles';
import { mapAccessUnlocked } from './access-gates.ts';

export interface StoryObjective {
  id: string;
  type: string;
  description: string;
  sourceQuestId?: string;
  endingId?: string;
}
export interface StoryChapter {
  id: string;
  name: string;
  order: number;
  description?: string;
  wikiLink?: string;
  activation?: { summary?: string };
  chapterRequirements?: { id: string; name: string }[];
  referenceCoverage?: { partial?: boolean };
  objectives: StoryObjective[];
  mutuallyExclusiveQuestPairs?: unknown[];
}
export interface StoryTask {
  id: string;
  chapter: StoryChapter;
  sourceQuestId?: string;
  index: number;
  objectives: StoryObjective[];
}
export const storyCatalog = catalog as unknown as {
  source: { version: string; generated: string };
  chapters: StoryChapter[];
};
export const storyObjectiveKey = (chapterId: string, objectiveId: string) =>
  `${chapterId}:${objectiveId}`;
export function storyTasks(chapter: StoryChapter): StoryTask[] {
  const groups = new Map<string, StoryTask>();
  for (const objective of chapter.objectives) {
    const id = `${chapter.id}:${objective.sourceQuestId ?? `unassigned.${objective.id}`}`;
    let group = groups.get(id);
    if (!group) {
      group = {
        id,
        chapter,
        sourceQuestId: objective.sourceQuestId,
        index: groups.size + 1,
        objectives: [],
      };
      groups.set(id, group);
    }
    group.objectives.push(objective);
  }
  return [...groups.values()];
}
export function storyTaskComplete(task: StoryTask, profile: Profile): boolean {
  const main = task.objectives.filter((objective) => objective.type !== 'optional');
  const required = main.length ? main : task.objectives;
  return (
    required.length > 0 &&
    required.every(
      (objective) =>
        profile.storyObjectives?.[storyObjectiveKey(task.chapter.id, objective.id)] === true,
    )
  );
}
export function setStoryTaskActive(profile: Profile, id: string, active: boolean): Profile {
  return { ...profile, storyTasks: { ...profile.storyTasks, [id]: active ? 'active' : 'paused' } };
}
export function setStoryObjectiveComplete(
  profile: Profile,
  chapterId: string,
  objectiveId: string,
  complete: boolean,
): Profile {
  return {
    ...profile,
    storyObjectives: {
      ...profile.storyObjectives,
      [storyObjectiveKey(chapterId, objectiveId)]: complete,
    },
  };
}

/** Only explicit location wording is used. Everything else needs the user's confirmed map assignment. */
export function storyObjectiveMaps(
  chapterId: string,
  objective: StoryObjective,
  profile: Profile,
  snapshot: GameSnapshot,
): string[] {
  const saved = profile.storyObjectiveMaps?.[storyObjectiveKey(chapterId, objective.id)];
  if (saved !== undefined)
    return [...new Set(saved.filter((id) => snapshot.maps.some((map) => map.id === id)))];
  return snapshot.maps
    .filter((map) => {
      const names = [map.englishName, map.name].filter(Boolean);
      return names.some((name) => {
        const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(
          `\\b(?:on|in|at|from|enter|visit|escape|reach|explore|inside)\\s+(?:the\\s+)?${escaped}(?![\\w-])`,
          'i',
        ).test(objective.description);
      });
    })
    .map((map) => map.id);
}

/** One display row per objective; these adapters never enter the normal task/progression catalogue. */
export function storyMapRows(profile: Profile, snapshot: GameSnapshot): GameTask[] {
  const rows: GameTask[] = [];
  for (const chapter of storyCatalog.chapters)
    for (const group of storyTasks(chapter)) {
      if (profile.storyTasks?.[group.id] !== 'active' || storyTaskComplete(group, profile))
        continue;
      for (const objective of group.objectives) {
        if (profile.storyObjectives?.[storyObjectiveKey(chapter.id, objective.id)]) continue;
        const maps = storyObjectiveMaps(chapter.id, objective, profile, snapshot).filter((id) =>
          mapAccessUnlocked(id, profile),
        );
        if (!maps.length) continue;
        rows.push({
          id: `story:${chapter.id}:${objective.id}`,
          name: chapter.name,
          englishName: chapter.name,
          trader: '',
          taskRequirements: [],
          traderRequirements: [],
          wikiLink: chapter.wikiLink,
          story: {
            chapterId: chapter.id,
            objectiveId: objective.id,
            taskId: group.id,
            taskIndex: group.index,
          },
          objectives: [
            { id: objective.id, description: objective.description, type: 'story', maps },
          ],
        });
      }
    }
  return rows;
}
