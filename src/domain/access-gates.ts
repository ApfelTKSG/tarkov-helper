import type { ProgressProfile } from './progression';

export const ICEBREAKER_ID = '69af492a4819ea4ba10a69c5';
export const accessGates = {
  lightkeeper: {
    label: 'Lightkeeperのタスクを解放済み',
    hint: 'To the Lightの解放チェーンを終え、ゲーム内でLightkeeperのタスクを受けられる状態',
    trader: '638f541a29ffd1183d187f57',
  },
  btr: {
    label: 'BTRのタスクラインを解放済み',
    hint: 'ゲーム内でBTR運転手と会話し、対象のタスクラインが出現した状態。Lightkeeperとは別の解放条件',
    trader: '656f0f98d80a697f855d34b1',
  },
  icebreaker: {
    label: 'Icebreakerへ移動可能',
    hint: 'Boreasなどのストーリー進行でIcebreakerへ移動できる状態。出撃メニューからの直接アクセスとは別',
    trader: '',
  },
} as const;
export type AccessGate = keyof typeof accessGates;

export function accessUnlocked(gate: AccessGate, profile: ProgressProfile): boolean {
  const manual = profile.accessUnlocks?.[gate];
  if (manual !== undefined) return manual;
  // These real catalogue roots are evidence of already having access, not invented prerequisite tasks.
  const root =
    gate === 'lightkeeper'
      ? '63966faeea19ac7ed845db2c'
      : gate === 'btr'
        ? '69c26c07683c9831020018c7'
        : undefined;
  return !!root && ['active', 'complete'].includes(profile.tasks[root] ?? '');
}

export function traderAccessGate(traderId?: string): AccessGate | undefined {
  return (['lightkeeper', 'btr'] as const).find((gate) => accessGates[gate].trader === traderId);
}

export function mapAccessUnlocked(mapId: string, profile: ProgressProfile): boolean {
  return mapId !== ICEBREAKER_ID || accessUnlocked('icebreaker', profile);
}

/** Missing API prerequisites must not make endgame content automatically eligible. */
export function taskAccessGates(task: {
  trader?: string;
  map?: string;
  objectives?: { maps?: string[]; optional?: boolean }[];
}): AccessGate[] {
  const result: AccessGate[] = [];
  const traderGate = traderAccessGate(task.trader);
  if (traderGate) result.push(traderGate);
  const objectives = (task.objectives ?? []).filter((objective) => !objective.optional);
  const maps = objectives.length
    ? objectives.flatMap((objective) =>
        objective.maps?.length ? objective.maps : task.map ? [task.map] : [],
      )
    : task.map
      ? [task.map]
      : [];
  // A kill on several maps stays available on the other maps; never gate it just for mentioning Icebreaker.
  if (maps.length && maps.every((map) => map === ICEBREAKER_ID)) result.push('icebreaker');
  return result;
}
