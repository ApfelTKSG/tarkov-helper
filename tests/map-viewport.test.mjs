import test from 'node:test';
import assert from 'node:assert/strict';
import { initialMapView, moveMapView, constrainMapView } from '../src/domain/map-viewport.ts';

test('zoom keeps the map point under the cursor fixed', () => {
  const point = { x: 0.3, y: 0.7 };
  const view = moveMapView(initialMapView, point, point, 3);
  assert.equal(view.scale, 3);
  assert.ok(Math.abs((point.x - view.x) / view.scale - point.x) < 1e-12);
  assert.ok(Math.abs((point.y - view.y) / view.scale - point.y) < 1e-12);
  assert.deepEqual(moveMapView(view, point, point, 1 / 3), initialMapView);
});

test('pinch scales around the previous midpoint and moves it to the new midpoint', () => {
  const before = { scale: 2, x: -0.4, y: -0.5 };
  const from = { x: 0.4, y: 0.5 };
  const to = { x: 0.5, y: 0.6 };
  const after = moveMapView(before, from, to, 1.5);
  assert.ok(Math.abs((to.x - after.x) / after.scale - (from.x - before.x) / before.scale) < 1e-12);
  assert.ok(Math.abs((to.y - after.y) / after.scale - (from.y - before.y) / before.scale) < 1e-12);
});

test('panning and zoom limits keep the image covering the viewport', () => {
  assert.deepEqual(moveMapView(initialMapView, { x: 0, y: 0 }, { x: 1, y: -1 }), initialMapView);
  assert.deepEqual(constrainMapView({ scale: 3, x: 8, y: -9 }), { scale: 3, x: 0, y: -2 });
  const max = moveMapView(initialMapView, { x: 0.5, y: 0.5 }, { x: 0.5, y: 0.5 }, 100);
  assert.deepEqual(max, { scale: 8, x: -3.5, y: -3.5 });
  assert.deepEqual(moveMapView(max, { x: 0.5, y: 0.5 }, { x: 0.5, y: 0.5 }, 0.001), initialMapView);
});

test('nearby task markers share a group with non-overlapping touch targets at narrow widths', async () => {
  const { layoutMapPins } = await import('../src/domain/map-viewport.ts');
  const pins = [
    { left: 48.336, top: 84.022 },
    { left: 48.359, top: 83.886 },
    { left: 43.7, top: 82 },
  ];
  const groups = layoutMapPins(pins, initialMapView, { width: 270, height: 136 }, 44);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].pins.length, 3);
  assert.equal(groups[0].width, 136);
  assert.ok(groups[0].x - groups[0].width / 2 >= 0);
  assert.ok(groups[0].x + groups[0].width / 2 <= 270);
});

test('zoom separates distant markers and excludes offscreen markers from hit groups', async () => {
  const { layoutMapPins } = await import('../src/domain/map-viewport.ts');
  const pins = [
    { left: 40, top: 40 },
    { left: 60, top: 60 },
    { left: 99, top: 99 },
  ];
  const groups = layoutMapPins(pins, { scale: 4, x: -1.5, y: -1.5 }, { width: 320, height: 180 });
  assert.equal(groups.length, 2);
  assert.ok(groups.every((group) => group.pins.length === 1));
  assert.equal(layoutMapPins([], initialMapView, { width: 320, height: 180 }).length, 0);
});

test('small pins reveal nearby locations separately while large pins group their overlapping hit areas', async () => {
  const { layoutMapPins } = await import('../src/domain/map-viewport.ts');
  const pins = [
    { left: 40, top: 50 },
    { left: 50, top: 50 },
  ];
  const size = { width: 400, height: 200 };
  const small = layoutMapPins(pins, initialMapView, size);
  assert.equal(small.length, 2);
  assert.ok(small[0].x + small[0].width / 2 < small[1].x - small[1].width / 2);
  const large = layoutMapPins(pins, initialMapView, size, 44);
  assert.equal(large.length, 1);
  assert.equal(large[0].pins.length, 2);
});

test('nearby exit labels wrap their group inside the viewport edge', async () => {
  const { layoutMapPins } = await import('../src/domain/map-viewport.ts');
  const pins = [
    { left: 95, top: 97, width: 170 },
    { left: 96, top: 98, width: 80 },
  ];
  const size = { width: 240, height: 160 };
  const groups = layoutMapPins(pins, initialMapView, size, 32, 'below', (pin) => pin.width);
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0], { pins, x: 120, y: 94, width: 240, height: 66 });
});

test('an independent viewport fits the image without stretching and keeps cursor zoom aligned with pins', async () => {
  const { fitMapImage, mapFrame } = await import('../src/domain/map-viewport.ts');
  const size = { width: 800, height: 600 };
  const fit = fitMapImage(size, 2);
  assert.equal((fit.width * size.width) / (fit.height * size.height), 2);
  const before = mapFrame(initialMapView, fit);
  const point = { x: 0.4, y: 0.4 };
  const after = mapFrame(moveMapView(initialMapView, point, point, 2, fit), fit);
  assert.ok(
    Math.abs((point.x - before.x) / before.width - (point.x - after.x) / after.width) < 1e-10,
  );
  assert.ok(
    Math.abs((point.y - before.y) / before.height - (point.y - after.y) / after.height) < 1e-10,
  );
  const groups = (await import('../src/domain/map-viewport.ts')).layoutMapPins(
    [{ left: 50, top: 50 }],
    before,
    size,
  );
  assert.equal(groups[0].x, 400);
  assert.equal(groups[0].y, 300);
});

test('letterboxed axes stay centered until zoom fills them and permit panning once larger than the viewport', async () => {
  const { fitMapImage, mapFrame } = await import('../src/domain/map-viewport.ts');
  const fit = fitMapImage({ width: 800, height: 800 }, 4);
  const centered = mapFrame(constrainMapView({ scale: 2, x: -1, y: -9 }, fit), fit);
  assert.equal(centered.y, 0.25);
  assert.equal(centered.height, 0.5);
  const zoomed = mapFrame(constrainMapView({ scale: 8, x: -1, y: -9 }, fit), fit);
  assert.equal(zoomed.y, -1);
  assert.equal(zoomed.height, 2);
});
