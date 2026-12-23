import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { taskPins, taskAreas } from '../src/domain/task-pins.ts';
import { objectiveMapLocations } from '../src/domain/objective-map-locations.ts';
import { exitPinVisible, mapExitPins, mapLocations } from '../src/domain/map-exits.ts';
import { mapExitConditions } from '../src/domain/map-exit-conditions.ts';

const customs = '56f40101d2720b2a4d8b45d6';
const shoreline = '5704e554d2720bac5b8b456e';
const woods = '5704e3c2d2720bac5b8b4567';
const reserve = '5704e5fad2720bc05b8b4567';
const manifest = JSON.parse(
  readFileSync(new URL('../public/game-data/manifest.json', import.meta.url)),
);
const snapshot = JSON.parse(
  readFileSync(new URL(`../public/game-data/${manifest.modes.regular.file}`, import.meta.url)),
);
const task = (name) => snapshot.tasks.find((entry) => entry.englishName === name);

test('Customs exit overlay shows cooperative extracts in either faction filter', () => {
  const pins = mapExitPins(customs, undefined, snapshot);
  assert.ok(pins.some((pin) => pin.kind === 'pmc' && pin.name === 'Crossroads'));
  assert.ok(pins.some((pin) => pin.kind === 'scav' && pin.name === 'Crossroads'));
  assert.ok(pins.some((pin) => pin.kind === 'transit' && pin.name === 'Shoreline'));
  const flareExit = pins.find((pin) => pin.name === 'Railroad Passage (Flare)');
  assert.equal(flareExit?.top, 0);
  assert.equal(flareExit?.atEdge, true);
  const coop = pins.find((pin) => pin.kind === 'coop');
  assert.ok(coop);
  assert.ok(exitPinVisible(coop, new Set(['pmc'])));
  assert.ok(exitPinVisible(coop, new Set(['scav'])));
  assert.equal(exitPinVisible(coop, new Set(['transit'])), false);
  assert.ok(pins.every(({ left, top }) => left >= 0 && left <= 100 && top >= 0 && top <= 100));
});

test('the exit overlay respects empty snapshot groups and skips exits without valid coordinates', () => {
  const context = {
    mode: 'regular',
    maps: [
      {
        id: customs,
        extracts: [
          { id: 'no-position', name: 'No position', faction: 'pmc' },
          { id: 'unknown-faction', name: 'Unknown', position: { x: 0, y: 0, z: 0 } },
          { id: 'outside', name: 'Far outside', faction: 'scav', position: { x: 1e6, y: 0, z: 0 } },
        ],
        transits: [],
      },
    ],
  };
  assert.deepEqual(mapExitPins(customs, undefined, context), []);
});

test('Customs omits the retired RUAF Roadblock pins without hiding the Woods exit', () => {
  assert.equal(
    mapLocations(customs, snapshot).extracts.filter((pin) => pin.name === 'RUAF Roadblock').length,
    2,
  );
  assert.equal(
    mapExitPins(customs, undefined, snapshot).some((pin) => pin.name === 'RUAF Roadblock'),
    false,
  );
  assert.ok(mapExitPins(woods, undefined, snapshot).some((pin) => pin.name === 'RUAF Roadblock'));
});

test('exit conditions distinguish additional requirements, confirmed open exits and unverified exits', () => {
  const pins = mapExitPins(customs, undefined, { mode: snapshot.mode, maps: [] });
  const conditions = (kind, name) =>
    pins.find((pin) => pin.kind === kind && pin.name === name)?.conditions;
  assert.ok(conditions('pmc', 'Dorms V-Ex')?.includes('不確定脱出'));
  assert.deepEqual(conditions('pmc', 'Railroad Passage (Flare)'), ['緑のフレア必須']);
  assert.ok(conditions('pmc', 'Old Gas Station')?.includes('不確定脱出'));
  assert.deepEqual(conditions('scav', 'Old Gas Station'), []);
  assert.deepEqual(conditions('pmc', 'Crossroads'), []);
  assert.deepEqual(conditions('pmc', 'Railroad to Reserve'), []);
  assert.deepEqual(conditions('scav', 'Railroad to Reserve'), []);
  assert.equal(mapExitConditions(customs, 'Unregistered exit', 'pmc'), undefined);
  assert.deepEqual(conditions('pmc', "Smugglers' Boat"), [
    '隠し脱出',
    'レイド内で見つけたコードワード「Voron」のメモを渡す',
  ]);
  assert.deepEqual(conditions('coop', 'Boiler Room Basement (Co-op)'), [
    'PMCとプレイヤーSCAVが一緒に脱出',
  ]);
  assert.deepEqual(conditions('transit', 'Shoreline'), []);
});

test('Customs exit conditions also recognize alternate upstream names', () => {
  assert.deepEqual(mapExitConditions(customs, 'Old Gas Station Gate', 'scav'), []);
  assert.deepEqual(mapExitConditions(customs, 'Railroad to Milbase', 'pmc'), []);
  assert.deepEqual(mapExitConditions(customs, 'Railroad to Military Base', 'scav'), []);
  assert.deepEqual(mapExitConditions(customs, 'Gate near medblock', 'scav'), []);
  assert.deepEqual(mapExitConditions(customs, 'Scav Checkpoint', 'scav'), []);
});

test('hidden exits and conditional shared exits keep their requirements outside Customs', () => {
  assert.ok(
    mapExitPins(woods, undefined, snapshot)
      .find((pin) => pin.name === 'Railway Bridge to Tarkov')
      ?.conditions?.includes('レイド内で見つけた地雷原の地図（Woods）を渡す'),
  );
  assert.deepEqual(
    mapExitPins(reserve, undefined, snapshot).find((pin) => pin.name === 'Sewer Manhole')
      ?.conditions,
    ['バックパックを外す'],
  );
});

test('Reserve distinguishes independent use by either faction from cooperation', () => {
  const pins = mapExitPins(reserve, undefined, snapshot);
  for (const name of ['Sewer Manhole', 'Armored Train', 'Bunker Hermetic Door']) {
    const pin = pins.find((point) => point.name === name);
    assert.equal(pin?.kind, 'shared');
    assert.ok(exitPinVisible(pin, new Set(['pmc'])));
    assert.ok(exitPinVisible(pin, new Set(['scav'])));
  }
  assert.equal(pins.find((pin) => pin.name === 'Scav Lands (Co-Op)')?.kind, 'coop');
});

test('RR and vehicle exits use shared wording with an optional vehicle fare', () => {
  const climbersTrail = mapExitPins(shoreline, undefined, snapshot).find(
    (pin) => pin.name === "Climber's Trail",
  );
  const cliffDescent = mapExitPins(reserve, undefined, snapshot).find(
    (pin) => pin.name === 'Cliff Descent',
  );
  assert.ok(climbersTrail?.conditions?.length);
  assert.deepEqual(climbersTrail.conditions, cliffDescent?.conditions);
  assert.deepEqual(mapExitConditions(customs, 'Dorms V-Ex', 'pmc'), [
    '不確定脱出',
    '車両が停車中に運賃を支払う（基準 20,000 ₽）',
  ]);
  assert.deepEqual(mapExitConditions(woods, 'Bridge V-Ex', 'pmc'), [
    '不確定脱出',
    '車両が停車中に運賃を支払う',
  ]);
});

test('verified Woods exits distinguish the SCAV roadblock from the conditional PMC gate', () => {
  const pins = mapExitPins(woods, undefined, snapshot);
  const conditions = (kind, name) =>
    pins.find((pin) => pin.kind === kind && pin.name === name)?.conditions;
  assert.deepEqual(conditions('scav', 'Outskirts'), []);
  assert.deepEqual(conditions('scav', 'RUAF Roadblock'), []);
  assert.deepEqual(conditions('pmc', 'RUAF Gate'), ['不確定脱出', '現地で緑の煙が出ているとき']);
});

test('the extract overlay omits retired exits and keeps the current name for Entrance to Catacombs', () => {
  const excluded = [
    ['55f2d3fd4bdc2d5f408b4567', ['Gate 2']],
    [shoreline, ['Cliff Descent', 'Rock Passage', 'Ruined House Fence']],
    ['5714dbc024597771384a510d', ['Hole in the Fence']],
    ['5714dc692459777137212e12', ['Basement Entrance', 'Scav Checkpoint']],
  ];
  for (const [mapId, names] of excluded) {
    const pins = mapExitPins(mapId, undefined, snapshot);
    for (const name of names) assert.ok(!pins.some((pin) => pin.name === name), name);
  }
  const streets = mapExitPins('5714dc692459777137212e12', undefined, snapshot);
  assert.deepEqual(streets.find((pin) => pin.name === 'Entrance to Catacombs')?.conditions, []);
});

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
