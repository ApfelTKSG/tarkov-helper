import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  taskMaps,
  projectMapPosition,
  mapImage,
  positionOnLayer,
} from '../src/domain/task-maps.ts';
import { taskPins, taskAreas } from '../src/domain/task-pins.ts';
import { visibleMap } from '../src/domain/maps.ts';

const factory = '55f2d3fd4bdc2d5f408b4567';
const reserve = '5704e5fad2720bc05b8b4567';
const lab = '5b0fc42d86f7744a585f9105';
const icebreaker = '69af492a4819ea4ba10a69c5';
const interchange = '5714dbc024597771384a510d';
const objective = (map, y) => ({
  id: 'visit',
  type: 'visit',
  zones: [{ map, position: { x: map === lab ? -200 : 0, z: map === lab ? -300 : 0, y } }],
});

test('floor images share the same coordinate canvas across SVG and tile sources', () => {
  for (const map of Object.values(taskMaps)) {
    const ratio = mapImage(map).aspectRatio;
    assert.ok(Number.isFinite(ratio) && ratio > 0, map.name);
    for (const layer of map.layers ?? []) {
      assert.ok(
        Math.abs(mapImage(map, layer.id).aspectRatio - ratio) < 1e-12,
        `${map.name}: ${layer.name}`,
      );
    }
  }
});

test('every selectable map in all game modes has a map source and bounded projection', () => {
  const manifest = JSON.parse(
    readFileSync(new URL('../public/game-data/manifest.json', import.meta.url)),
  );
  for (const mode of Object.values(manifest.modes)) {
    const snapshot = JSON.parse(
      readFileSync(new URL(`../public/game-data/${mode.file}`, import.meta.url)),
    );
    for (const map of snapshot.maps.filter(visibleMap)) {
      const definition = taskMaps[map.id];
      assert.ok(definition, map.name);
      const [a, b] = definition.bounds;
      const point =
        map.id === icebreaker
          ? { x: -1.5, z: 37 / 3.5, y: 0 }
          : { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, y: 0 };
      const projected = projectMapPosition(point, definition);
      assert.ok(Math.abs(projected.left - 50) < 1e-10);
      assert.ok(Math.abs(projected.top - 50) < 1e-10);
      assert.equal(projectMapPosition({ ...point, x: 99999 }, definition), undefined);
      assert.equal(projectMapPosition({ ...point, y: NaN }, definition), undefined);
    }
  }
  assert.equal(Object.keys(taskMaps).length, 12);
});

test('Factory rotates both axes at 90 degrees instead of using the Customs orientation', () => {
  assert.deepEqual(projectMapPosition({ x: 77, z: 67.4, y: 0 }, taskMaps[factory]), {
    left: 0,
    top: 0,
  });
  assert.deepEqual(projectMapPosition({ x: -65.5, z: -64.5, y: 0 }, taskMaps[factory]), {
    left: 100,
    top: 100,
  });
});

test('Reserve projects against the SVG extents rather than its different tile extents', () => {
  assert.deepEqual(projectMapPosition({ x: 289, z: -274, y: 0 }, taskMaps[reserve]), {
    left: 0,
    top: 0,
  });
  assert.deepEqual(projectMapPosition({ x: -303, z: 272, y: 0 }, taskMaps[reserve]), {
    left: 100,
    top: 100,
  });
});

test('Lab floor selection keeps lower, main and upper locations distinct and preserves 270 degree rotation', () => {
  assert.equal(taskPins([objective(lab, 0)], lab).length, 1);
  assert.equal(taskPins([objective(lab, 4)], lab).length, 0);
  assert.equal(taskPins([objective(lab, 4)], lab, '0').length, 1);
  assert.equal(taskPins([objective(lab, -2)], lab, '1').length, 1);
  assert.equal(taskPins([objective(lab, 0)], lab, '1').length, 0);
  const [pin] = taskPins([objective(lab, 0)], lab);
  assert.ok(Math.abs(pin.left - (100 * 177) / 284) < 1e-10);
  assert.ok(Math.abs(pin.top - (100 * 87) / 207) < 1e-10);
});

test('Icebreaker uses recorded deck heights and keeps map-wide kill objectives unpinned', () => {
  const image = mapImage(taskMaps[icebreaker]);
  assert.equal(image.aspectRatio, 1);
  assert.equal(image.tiles.length, 16);
  assert.ok(image.tiles.every((tile) => tile.left >= 0 && tile.top >= 0));
  assert.equal(taskMaps[icebreaker].layers.length, 16);
  assert.equal(taskPins([objective(icebreaker, 19.1)], icebreaker).length, 1);
  assert.equal(taskPins([objective(icebreaker, 1)], icebreaker).length, 0);
  assert.equal(taskPins([objective(icebreaker, 1)], icebreaker, '10').length, 1);
  const kill = { ...objective(icebreaker, 19.1), type: 'shoot' };
  assert.deepEqual(taskPins([kill], icebreaker), []);
});

test('raster sources crop tiles using the upstream CRS and change tile URLs with floors', () => {
  const image = mapImage(taskMaps[lab], 'main');
  const upper = mapImage(taskMaps[lab], '0');
  assert.equal(image.kind, 'tiles');
  assert.ok(image.tiles.length > 0);
  assert.equal(image.aspectRatio, 284 / 207);
  assert.ok(
    image.tiles.every((tile) => tile.width > 0 && tile.height > 0 && !tile.src.includes('{')),
  );
  assert.ok(image.tiles.every((tile) => tile.src.includes('/1st/')));
  assert.ok(upper.tiles.every((tile) => tile.src.includes('/2nd/')));
  const first = image.tiles.find((tile) => tile.src.endsWith('/2/0/0.png'));
  const planeWidth = 284 * 0.575 * 4;
  const planeLeft = (-477 * 0.575 + 281.2) * 4;
  assert.ok(Math.abs(first.left + (100 * planeLeft) / planeWidth) < 1e-10);
  assert.ok(Math.abs(first.width - (100 * 175) / planeWidth) < 1e-10);
});

test('Interchange separates garage, first floor and second floor images and objective heights', () => {
  const map = taskMaps[interchange];
  assert.deepEqual(
    map.layers.map((layer) => layer.name),
    ['駐車場（地下）・屋外', '1階', '2階'],
  );
  assert.equal(mapImage(map).svgLayer, 'First_Floor');
  assert.deepEqual(mapImage(map, 'Second_Floor').backgroundLayers, ['Ground_Level', 'First_Floor']);
  for (const [floor, height] of [
    ['main', 23],
    ['First_Floor', 28],
    ['Second_Floor', 35],
  ]) {
    const location = { x: 0, z: 0, y: height };
    for (const layer of map.layers) {
      assert.equal(positionOnLayer(location, layer), layer.id === floor, `${floor} / ${layer.id}`);
      const target = {
        id: 'pickup',
        type: 'findQuestItem',
        possibleLocations: [{ map: interchange, positions: [location] }],
      };
      assert.equal(taskPins([target], interchange, layer.id).length, layer.id === floor ? 1 : 0);
    }
  }
});

test('every published SVG floor is selectable, with tile images for floors absent from the SVG', () => {
  const expected = {
    Factory: ['Ground_Floor', 'Second_Floor', 'Third_Floor', 'Basement'],
    Customs: ['Ground_Level', 'Second_Floor', 'Third_Floor', undefined, 'Underground_Level'],
    Shoreline: ['Ground_Level', 'Second_Floor', 'Third_Floor', 'Underground_Level'],
    Reserve: ['Ground_Level', undefined, undefined, undefined, undefined, 'Bunkers'],
    'Streets of Tarkov': [
      'Ground_Level',
      'Second_Floor',
      'Third_Floor',
      'Fourth_Floor',
      'Fifth_Floor',
      'Underground_Level',
    ],
    'Ground Zero': ['Ground_Level', 'Second_Floor', 'Third_Floor', 'Underground_Level'],
  };
  for (const [name, groups] of Object.entries(expected)) {
    const map = Object.values(taskMaps).find((map) => map.name === name);
    assert.deepEqual(
      map.layers.map((layer) => mapImage(map, layer.id).svgLayer),
      groups,
      name,
    );
    assert.ok(map.layers.some((layer) => layer.id === map.defaultLayer));
    for (const layer of map.layers) {
      const image = mapImage(map, layer.id);
      if (!layer.svgLayer) {
        assert.equal(image.kind, 'tiles');
        assert.ok(image.tiles.length > 0);
        assert.ok(
          image.tiles.every(
            (tile) => !tile.src.includes('{') && tile.src.includes(layer.source.split('/{z}')[0]),
          ),
        );
      }
    }
  }
});

test('all floors keep their pins while only matching heights are marked on-layer', () => {
  const floors = [
    ['main', 23],
    ['First_Floor', 28],
    ['Second_Floor', 35],
  ];
  const objectives = floors.map(([id, y], index) => ({
    id,
    type: 'findQuestItem',
    possibleLocations: [{ map: interchange, positions: [{ x: index * 10, z: 0, y }] }],
  }));
  for (const [floor] of floors) {
    const pins = taskPins(objectives, interchange, floor, undefined, true);
    assert.equal(pins.length, 3);
    assert.deepEqual(
      pins.filter((pin) => pin.onLayer).map((pin) => pin.objective.id),
      [floor],
    );
    assert.deepEqual(
      pins.map(({ left, top }) => [left, top]),
      taskPins(objectives, interchange, 'main', undefined, true).map(({ left, top }) => [
        left,
        top,
      ]),
    );
  }
});

test('overlapping locations prefer an on-layer match regardless of source order', () => {
  for (const heights of [
    [28, 35],
    [35, 28],
  ]) {
    const target = {
      id: 'pickup',
      type: 'findQuestItem',
      possibleLocations: [{ map: interchange, positions: heights.map((y) => ({ x: 0, z: 0, y })) }],
    };
    const pins = taskPins([target], interchange, 'First_Floor', undefined, true);
    assert.equal(pins.length, 1);
    assert.equal(pins[0].onLayer, true);
  }
});

test('area objectives remain visible on other floors without inventing map-wide kill pins', () => {
  const target = {
    id: 'area',
    type: 'shoot',
    zones: [
      {
        map: interchange,
        position: { x: 0, z: 0, y: 28 },
        bottom: 25,
        top: 33,
        outline: [
          { x: 0, z: 0, y: 28 },
          { x: 10, z: 0, y: 28 },
          { x: 0, z: 10, y: 28 },
        ],
      },
    ],
  };
  for (const floor of ['First_Floor', 'Second_Floor']) {
    const pins = taskPins([target], interchange, floor, undefined, true);
    const areas = taskAreas([target], interchange, floor, true);
    assert.equal(pins.length, 1);
    assert.equal(areas.length, 1);
    assert.equal(pins[0].onLayer, floor === 'First_Floor');
    assert.equal(areas[0].onLayer, floor === 'First_Floor');
  }
  assert.deepEqual(
    taskPins(
      [{ id: 'kill', type: 'shoot', maps: [interchange] }],
      interchange,
      'First_Floor',
      undefined,
      true,
    ),
    [],
  );
});
