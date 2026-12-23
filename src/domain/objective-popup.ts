import type { GameSnapshot, GameTask, Objective } from './game';
import { objectiveSummary } from './objective-summary.ts';

/** Preserve supplied location instructions; task-wide keys are never promoted to objective keys. */
export function objectivePopupDetails(
  objective: Objective,
  task: GameTask,
  snapshot: GameSnapshot,
  mapId: string,
) {
  const summary =
    objective.type === 'shoot' && objective.targetNames?.length
      ? `${objective.targetNames.join(' / ')} × ${objective.count ?? 1}`
      : objectiveSummary(objective, snapshot);
  const keyName = (id: string) => snapshot.items[id]?.name ?? `名称不明（${id}）`;
  const requiredKeys = (objective.requiredKeys ?? [])
    .filter((group) => group.length)
    .map((group) => [...new Set(group)].map(keyName));
  const taskKeys = requiredKeys.length
    ? []
    : [
        ...new Set(
          (task.neededKeys ?? [])
            .filter((entry) => entry.map === mapId)
            .flatMap((entry) => entry.keys),
        ),
      ].map(keyName);
  return {
    summary,
    instruction:
      objective.description && objective.description !== summary
        ? objective.description
        : undefined,
    requiredKeys,
    taskKeys,
    foundInRaid: objective.foundInRaid === true,
    originalInstruction:
      objective.originalDescription && objective.originalDescription !== objective.description
        ? objective.originalDescription
        : undefined,
  };
}
