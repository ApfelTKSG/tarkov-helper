import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDatabase, parseDatabase, resetProfileProgress } from '../src/domain/profiles.ts';
import { evaluateAvailability } from '../src/domain/progression.ts';
import { actionableMapTasks, mapTaskCounts } from '../src/domain/map-task-counts.ts';
import { traderUnlocked } from '../src/domain/traders.ts';
import { taskConditionLock } from '../src/domain/task-groups.ts';
import { ICEBREAKER_ID } from '../src/domain/access-gates.ts';

const manifest = JSON.parse(
  readFileSync(new URL('../public/game-data/manifest.json', import.meta.url)),
);
const customs = '56f40101d2720b2a4d8b45d6';
const lightkeeper = '638f541a29ffd1183d187f57';
const btr = '656f0f98d80a697f855d34b1';

test('missing API prerequisites never automatically unlock Lightkeeper, BTR or Icebreaker in any mode', () => {
  for (const entry of Object.values(manifest.modes)) {
    const snapshot = JSON.parse(
      readFileSync(new URL(`../public/game-data/${entry.file}`, import.meta.url)),
    );
    const profile = createDatabase().profiles.regular;
    profile.level = 80;
    const result = (task) => evaluateAvailability(task, profile);
    const available = actionableMapTasks(snapshot.tasks, profile, result);
    assert.ok(!available.some((task) => [lightkeeper, btr].includes(task.trader)));
    assert.deepEqual(actionableMapTasks(snapshot.tasks, profile, result, ICEBREAKER_ID), []);
    assert.equal(mapTaskCounts(snapshot.tasks, profile, result).get(ICEBREAKER_ID), undefined);
    const root = snapshot.tasks.find((task) => task.englishName === 'Information Source');
    assert.equal(result(root).state, 'blocked');
    const lock = taskConditionLock(root, profile, result(root), snapshot);
    assert.ok(lock);
    assert.ok(!lock.hint.includes('未完了の前提 1件'));
    profile.accessUnlocks = { lightkeeper: true };
    assert.equal(result(root).state, 'eligible');
    assert.equal(traderUnlocked(lightkeeper, profile), true);
    assert.equal(traderUnlocked(btr, profile), false);
    const child = snapshot.tasks.find(
      (task) => task.trader === lightkeeper && task.taskRequirements.length > 0,
    );
    assert.notEqual(result(child).state, 'eligible');
  }
});

test('Icebreaker access is independent of trader access and never hides a multi-map task on Customs', () => {
  const profile = createDatabase().profiles.regular;
  const mixed = {
    id: 'mixed',
    trader: 'prapor',
    objectives: [{ id: 'kill', maps: [customs, ICEBREAKER_ID] }],
    taskRequirements: [],
    traderRequirements: [],
  };
  const local = { ...mixed, id: 'local', objectives: [{ id: 'local', maps: [ICEBREAKER_ID] }] };
  const tasks = [mixed, local];
  const result = (task) => evaluateAvailability(task, profile);
  assert.deepEqual(
    actionableMapTasks(tasks, profile, result, customs).map((task) => task.id),
    ['mixed'],
  );
  assert.deepEqual(actionableMapTasks(tasks, profile, result, ICEBREAKER_ID), []);
  profile.accessUnlocks = { lightkeeper: true, btr: true };
  assert.deepEqual(actionableMapTasks(tasks, profile, result, ICEBREAKER_ID), []);
  profile.accessUnlocks.icebreaker = true;
  assert.deepEqual(
    actionableMapTasks(tasks, profile, result, ICEBREAKER_ID).map((task) => task.id),
    ['mixed', 'local'],
  );
  profile.accessUnlocks.icebreaker = false;
  assert.equal(result(local).state, 'blocked');
});

test('explicitly accepted progress is retained, while manual gates survive backups and reset with character progress', () => {
  const database = createDatabase();
  const profile = database.profiles.regular;
  const task = {
    id: 'accepted',
    trader: btr,
    taskRequirements: [],
    traderRequirements: [],
    objectives: [{ id: 'kill', maps: [customs] }],
  };
  profile.tasks.accepted = 'active';
  assert.equal(
    actionableMapTasks([task], profile, (t) => evaluateAvailability(t, profile), customs).length,
    1,
  );
  profile.accessUnlocks = { lightkeeper: true, btr: false, icebreaker: true };
  const parsed = parseDatabase(JSON.stringify(database));
  assert.deepEqual(parsed.profiles.regular.accessUnlocks, profile.accessUnlocks);
  assert.equal(resetProfileProgress(profile).accessUnlocks, undefined);
  assert.equal(profile.tasks.accepted, 'active');
  profile.accessUnlocks.btr = 'invalid';
  assert.throws(() => parseDatabase(JSON.stringify(database)), /accessUnlocks/);
});

test('existing root acceptance/completion proves access without granting rewards or relying on obsolete trader flags', () => {
  const profile = createDatabase().profiles.regular;
  profile.traders[lightkeeper] = { unlocked: true, level: 4 };
  assert.equal(traderUnlocked(lightkeeper, profile), false);
  profile.tasks['63966faeea19ac7ed845db2c'] = 'complete';
  assert.equal(traderUnlocked(lightkeeper, profile), true);
  assert.equal(traderUnlocked(btr, profile), false);
  profile.tasks['69c26c07683c9831020018c7'] = 'active';
  assert.equal(traderUnlocked(btr, profile), true);
  profile.accessUnlocks = { lightkeeper: false, btr: false };
  assert.equal(traderUnlocked(lightkeeper, profile), false);
  assert.equal(traderUnlocked(btr, profile), false);
});
