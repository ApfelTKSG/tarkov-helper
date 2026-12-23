import test from 'node:test';
import assert from 'node:assert/strict';
import { taskMapIds, visibleMap } from '../src/domain/maps.ts';
import { createProfile } from '../src/domain/profiles.ts';
import { taskPins } from '../src/domain/task-pins.ts';

test('map-wide elimination objectives stay unpinned, while location objectives in the same task still do', () => {
  const map = '56f40101d2720b2a4d8b45d6';
  const position = { x: 180.8072, y: 6.7378, z: 150.0781 };
  const objectives = [
    { id: 'kill-zone', type: 'shoot', zones: [{ map, position }] },
    { id: 'kill-location', type: 'shoot', possibleLocations: [{ map, positions: [position] }] },
    { id: 'visit', type: 'visit', zones: [{ map, position }] },
    { id: 'pickup', type: 'findQuestItem', possibleLocations: [{ map, positions: [position] }] },
  ];
  assert.deepEqual(
    taskPins(objectives, map, 'Third_Floor').map(({ objective }) => objective.id),
    ['visit', 'pickup'],
  );
  assert.equal(objectives.length, 4);
});

test('Golden Swag places pickup and planting on Customs and leaves handing in unpinned', () => {
  const map = '56f40101d2720b2a4d8b45d6';
  const pickup = { x: 180.8072, y: 6.7378, z: 150.0781 };
  const points = taskPins(
    [
      { id: 'pickup', possibleLocations: [{ map, positions: [pickup, pickup] }] },
      { id: 'plant', zones: [{ map, position: { x: 180.56, y: 6.79, z: 149.34 } }] },
      { id: 'handoff', maps: [] },
    ],
    map,
    'Third_Floor',
  );
  assert.deepEqual(
    points.map(({ objective, left, top }) => [objective.id, left.toFixed(3), top.toFixed(3)]),
    [
      ['pickup', '48.336', '84.022'],
      ['plant', '48.359', '83.886'],
    ],
  );
});

test('Supply Plans maps its Woods pickup and excludes positions outside the selected SVG', () => {
  const map = '5704e3c2d2720bac5b8b4567';
  const objectives = [
    {
      id: 'pickup',
      possibleLocations: [
        {
          map,
          positions: [
            { x: -3.322, y: -1.4843, z: -81.1259 },
            { x: -2000, y: 0, z: 0 },
          ],
        },
      ],
    },
  ];
  assert.deepEqual(
    taskPins(objectives, map).map(({ left, top }) => [left.toFixed(3), top.toFixed(3)]),
    [['46.149', '61.421']],
  );
  assert.deepEqual(taskPins(objectives, '56f40101d2720b2a4d8b45d6'), []);
  assert.deepEqual(taskPins(objectives, 'unknown-map'), []);
});

test('map planning combines task and required objective maps and removes excluded maps', () => {
  const task = {
    id: 't',
    map: 'woods',
    objectives: [
      { id: 'a', maps: ['customs', 'customs'] },
      { id: 'b', maps: ['59fc81d786f774390775787e', '55f2d3fd4bdc2d5f408b4567'] },
      { id: 'optional', optional: true, maps: ['shoreline'] },
    ],
  };
  assert.deepEqual(taskMapIds(task), ['customs', '55f2d3fd4bdc2d5f408b4567', 'woods']);
});

test('excluded maps are neither selectable nor converted into regular maps', () => {
  const ids = [
    '59fc81d786f774390775787e',
    '65b8d6f5cdde2479cb2a3125',
    '65cc8f81a9aac3e77d0cfd3e',
    '68236e8153654e8c1200798a',
    '6a294a5b5eb5f9a1700417b7',
  ];
  for (const id of ids) {
    assert.equal(visibleMap({ id }), false);
    assert.deepEqual(taskMapIds({ id: 't', map: id, objectives: [{ id: 'o', maps: [id] }] }), []);
  }
  assert.equal(visibleMap({ id: '55f2d3fd4bdc2d5f408b4567' }), true);
});

test('raid planning removes completed objectives and uses task map for unspecified objectives', () => {
  const profile = createProfile('regular', null);
  profile.objectiveCounts['t:customs'] = 2;
  const task = {
    id: 't',
    map: 'woods',
    objectives: [
      { id: 'customs', count: 2, maps: ['customs'] },
      { id: 'woods', count: 1 },
      { id: 'optional', optional: true, maps: ['shoreline'] },
    ],
  };
  assert.deepEqual(taskMapIds(task, profile), ['woods']);
  profile.objectiveCounts['t:woods'] = 1;
  assert.deepEqual(taskMapIds(task, profile), []);
  assert.deepEqual(taskMapIds({ id: 'x', objectives: [] }), []);
  assert.deepEqual(taskMapIds({ id: 'x', map: 'woods', objectives: [] }, profile), ['woods']);
});
