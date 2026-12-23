import test from 'node:test';
import assert from 'node:assert/strict';
import { actionableMapTasks, mapTaskCounts } from '../src/domain/map-task-counts.ts';
import { changeTaskState, toggleTaskCompletion } from '../src/domain/task-reputation.ts';
import { createProfile } from '../src/domain/profiles.ts';
import { evaluateAvailability } from '../src/domain/progression.ts';

const task = (id, map = 'customs', previous = []) => ({
  id,
  name: id,
  trader: 'prapor',
  minPlayerLevel: 1,
  taskRequirements: previous.map((id) => ({ task: id, status: ['complete'] })),
  traderRequirements: [],
  otherRequirements: [],
  objectives: [{ id: `${id}-goal`, type: 'visit', maps: [map], count: 1 }],
});
const available = (tasks, profile, map = 'customs') =>
  actionableMapTasks(tasks, profile, (t) => evaluateAvailability(t, profile), map);

test('completing a map task immediately replaces it with unlocked successors, updates all map totals and can be undone', () => {
  const first = {
    ...task('first'),
    finishRewards: { traderStanding: [{ trader: 'prapor', standing: 0.1 }] },
  };
  const tasks = [
    first,
    task('next'),
    task('follow-customs', 'customs', ['first']),
    task('follow-woods', 'woods', ['first']),
  ];
  const original = createProfile('regular', null);
  original.level = 10;
  original.tasks.first = 'active';
  original.traders.prapor = { reputation: 0.2 };
  original.objectiveCounts['keep:goal'] = 2;
  assert.deepEqual(
    available(tasks, original).map((t) => t.id),
    ['first', 'next'],
  );
  const completed = changeTaskState(original, first, 'complete');
  assert.deepEqual(
    available(tasks, completed).map((t) => t.id),
    ['next', 'follow-customs'],
  );
  assert.deepEqual(
    available(tasks, completed, 'woods').map((t) => t.id),
    ['follow-woods'],
  );
  assert.equal(completed.traders.prapor.reputation, 0.3);
  assert.equal(changeTaskState(completed, first, 'complete'), completed);
  assert.equal(completed.objectiveCounts['keep:goal'], 2);
  assert.equal(
    mapTaskCounts(tasks, completed, (t) => evaluateAvailability(t, completed)).get('woods'),
    1,
  );
  const undone = toggleTaskCompletion(completed, first);
  assert.deepEqual(
    available(tasks, undone).map((t) => t.id),
    ['first', 'next'],
  );
  assert.deepEqual(available(tasks, undone, 'woods'), []);
  assert.equal(undone.tasks.first, 'active');
  assert.equal(undone.traders.prapor.reputation, 0.2);
});

test('completion does not bypass level, unresolved or waiting-time gates for new map tasks', () => {
  const first = task('first');
  const high = { ...task('high', 'customs', ['first']), minPlayerLevel: 40 };
  const unknown = {
    ...task('unknown', 'customs', ['first']),
    otherRequirements: [{ type: 'globalVariable', variableId: 'unresolved', value: 1 }],
  };
  const delayed = { ...task('delayed', 'customs', ['first']), availableDelaySecondsMin: 3600 };
  const original = createProfile('regular', null);
  original.level = 10;
  const completed = changeTaskState(original, first, 'complete');
  assert.deepEqual(available([first, high, unknown, delayed], completed), []);
});
