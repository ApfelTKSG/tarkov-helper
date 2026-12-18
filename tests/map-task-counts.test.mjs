import test from 'node:test';
import assert from 'node:assert/strict';
import { createProfile } from '../src/domain/profiles.ts';
import { mapTaskCounts, actionableMapTasks } from '../src/domain/map-task-counts.ts';

const trader = '54cb50c76803fa8b248b4571';
const task = (id, maps = ['customs']) => ({
  id,
  trader,
  objectives: [{ id: `${id}-objective`, type: 'visit', count: 1, maps }],
});
const eligible = () => ({ state: 'eligible', conditions: [], confirmedInGame: false });

test('map totals combine automatically available and recorded active tasks without double counting objectives', () => {
  const profile = createProfile('regular', null);
  profile.tasks.accepted = 'active';
  profile.tasks.complete = 'complete';
  profile.tasks.failed = 'failed';
  const available = task('available', ['customs', 'woods', 'customs']);
  available.objectives.push({ id: 'second', type: 'visit', count: 1, maps: ['customs'] });
  const counts = mapTaskCounts(
    [available, task('accepted'), task('complete'), task('failed')],
    profile,
    eligible,
  );
  assert.deepEqual(counts.get('customs'), 2);
  assert.deepEqual(counts.get('woods'), 1);
});

test('recorded acceptance remains countable despite unknown gates, completed objectives and hidden maps do not', () => {
  const profile = createProfile('regular', null);
  profile.tasks.accepted = 'active';
  profile.tasks.finished = 'active';
  profile.objectiveCounts['finished:finished-objective'] = 1;
  const unknown = () => ({ state: 'unknown', conditions: [], confirmedInGame: false });
  const counts = mapTaskCounts(
    [
      task('accepted'),
      task('unknown'),
      task('finished'),
      task('hidden', ['59fc81d786f774390775787e']),
    ],
    profile,
    unknown,
  );
  assert.deepEqual([...counts], [['customs', 1]]);
});

test('map choices unlock automatically and exclude blocked, unknown, complete and failed tasks', () => {
  const profile = createProfile('regular', null);
  profile.tasks.recorded = 'active';
  profile.tasks.complete = 'complete';
  profile.tasks.failed = 'failed';
  const tasks = ['automatic', 'blocked', 'unknown', 'recorded', 'complete', 'failed'].map((id) =>
    task(id),
  );
  tasks.push(task('other-map', ['woods']));
  let unlocked = false;
  const availability = (entry) => ({
    state:
      entry.id === 'automatic'
        ? unlocked
          ? 'eligible'
          : 'blocked'
        : entry.id === 'blocked'
          ? 'blocked'
          : entry.id === 'unknown' || entry.id === 'recorded'
            ? 'unknown'
            : 'eligible',
    conditions: [],
    confirmedInGame: false,
  });
  assert.deepEqual(
    actionableMapTasks(tasks, profile, availability, 'customs').map((entry) => entry.id),
    ['recorded'],
  );
  unlocked = true;
  assert.deepEqual(
    actionableMapTasks(tasks, profile, availability, 'customs').map((entry) => entry.id),
    ['automatic', 'recorded'],
  );
  assert.equal(mapTaskCounts(tasks, profile, availability).get('customs'), 2);
  assert.deepEqual(
    actionableMapTasks(tasks, profile, availability, 'woods').map((entry) => entry.id),
    ['other-map'],
  );
});
