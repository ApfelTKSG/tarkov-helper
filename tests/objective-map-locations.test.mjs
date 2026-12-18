import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { taskPins, taskAreas } from '../src/domain/task-pins.ts';
import { objectiveMapLocations } from '../src/domain/objective-map-locations.ts';

const customs = '56f40101d2720b2a4d8b45d6';
const shoreline = '5704e554d2720bac5b8b456e';
const manifest = JSON.parse(
  readFileSync(new URL('../public/game-data/manifest.json', import.meta.url)),
);
const snapshot = JSON.parse(
  readFileSync(new URL(`../public/game-data/${manifest.modes.regular.file}`, import.meta.url)),
);
const task = (name) => snapshot.tasks.find((entry) => entry.englishName === name);

test('Capturing Outposts displays the supplied polygon once per map, rather than a guessed bounding box', () => {
  const objectives = task('Capturing Outposts').objectives;
  assert.equal(taskAreas(objectives, customs).length, 1);
  assert.equal(taskPins(objectives, customs).length, 1);
  assert.equal(taskAreas(objectives, shoreline).length, 1);
  const [area] = taskAreas(objectives, customs);
  assert.equal(area.points.length, 4);
  assert.ok(Math.abs(area.points[0].left - (100 * (698 - 172.38)) / 1070) < 1e-10);
  assert.ok(Math.abs(area.points[0].top - (100 * (-199.07 + 307)) / 544) < 1e-10);
  assert.deepEqual(taskAreas(task('Debut').objectives, customs), []);
  assert.deepEqual(taskPins(task('Debut').objectives, customs), []);
});

test('Seizing the Initiative resolves the Customs → Shoreline transit from map data', () => {
  const objective = task('Seizing the Initiative').objectives[0];
  const locations = objectiveMapLocations(objective, customs, snapshot);
  assert.equal(locations.length, 1);
  assert.equal(locations[0].map, shoreline);
  assert.deepEqual(locations[0].position, { x: 20.94, y: -0.33, z: 139.61 });
  assert.equal(taskPins([objective], customs, undefined, snapshot).length, 1);
  assert.deepEqual(
    taskPins(task('Seizing the Initiative').objectives.slice(1), shoreline, undefined, snapshot),
    [],
  );
});

test('named extraction resolves its exact exit, while a generic survival objective is unpinned', () => {
  const objective = task('Information Source').objectives.find((entry) =>
    entry.maps.includes(customs),
  );
  assert.equal(objectiveMapLocations(objective, customs, snapshot).length, 1);
  assert.equal(taskPins([objective], customs, undefined, snapshot).length, 1);
  assert.deepEqual(
    taskPins(
      task('Supply Plans').objectives.filter((entry) => entry.type === 'extract'),
      '5704e3c2d2720bac5b8b4567',
    ),
    [],
  );
});

test('ambiguous routes and missing coordinates never create transit pins; snapshot mode data takes priority', () => {
  const transit = {
    type: 'extract',
    maps: [customs],
    exitStatus: ['Transition'],
    description: 'Customs から Shoreline へ Transit する',
  };
  assert.deepEqual(
    objectiveMapLocations({ ...transit, description: 'Transit to another map' }, customs, snapshot),
    [],
  );
  assert.deepEqual(
    objectiveMapLocations(
      { ...transit, description: 'CustomsからShorelineへ、CustomsからReserveへ' },
      customs,
      snapshot,
    ),
    [],
  );
  assert.deepEqual(
    taskPins([transit], customs, undefined, { mode: 'pve', maps: [{ id: customs, transits: [] }] }),
    [],
  );
  const context = {
    mode: 'pve',
    maps: [
      {
        id: customs,
        name: 'Customs',
        englishName: 'Customs',
        transits: [{ id: 'pve-only', map: shoreline, position: { x: 0, y: 0, z: 0 } }],
      },
      { id: shoreline, name: 'Shoreline', englishName: 'Shoreline' },
    ],
  };
  assert.equal(taskPins([transit], customs, undefined, context).length, 1);
  const english = {
    ...transit,
    description: 'Use the transit from Customs to Shoreline (In one raid)',
  };
  assert.equal(objectiveMapLocations(english, customs, context).length, 1);
  assert.equal(objectiveMapLocations({ ...english, exitStatus: [] }, customs, context).length, 1);
});

test('area projection preserves off-map vertices for clipping and rejects incomplete or invalid boundaries', () => {
  const zone = {
    map: customs,
    position: { x: 0, y: 0, z: 0 },
    outline: [
      { x: 800, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 10 },
    ],
  };
  const objective = { id: 'area', type: 'shoot', zones: [zone] };
  assert.equal(taskAreas([objective], customs)[0].points.length, 3);
  assert.ok(taskAreas([objective], customs)[0].points[0].left < 0);
  assert.deepEqual(
    taskAreas([{ ...objective, zones: [{ ...zone, outline: zone.outline.slice(0, 2) }] }], customs),
    [],
  );
  assert.deepEqual(
    taskAreas(
      [{ ...objective, zones: [{ ...zone, outline: [{ x: NaN, y: 0, z: 0 }, ...zone.outline] }] }],
      customs,
    ),
    [],
  );
});
