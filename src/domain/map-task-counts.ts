import type { GameTask } from './game';
import type { Profile } from './profiles';
import type { Availability } from './progression';
import { taskMapIds } from './maps.ts';
import { isActionable } from './trader-dashboard.ts';

export function actionableMapTasks(
  tasks: GameTask[],
  profile: Profile,
  availability: (task: GameTask) => Availability,
  mapId?: string,
) {
  return tasks.filter(
    (task) =>
      isActionable(task, profile, availability(task)) &&
      (mapId === undefined || taskMapIds(task, profile).includes(mapId)),
  );
}

export function mapTaskCounts(
  tasks: GameTask[],
  profile: Profile,
  availability: (task: GameTask) => Availability,
) {
  const counts = new Map<string, number>();
  for (const task of actionableMapTasks(tasks, profile, availability)) {
    for (const map of taskMapIds(task, profile)) {
      counts.set(map, (counts.get(map) ?? 0) + 1);
    }
  }
  return counts;
}
