import test from 'node:test';
import assert from 'node:assert/strict';
import { clipLinkRect, taskPinLink } from '../src/domain/task-pin-links.ts';

const viewport = { left: 0, top: 0, right: 1000, bottom: 800 };

test('invisible and fully clipped rows do not provide a connection endpoint', () => {
  assert.equal(clipLinkRect({ left: 100, right: 300, top: -60, bottom: -10 }, viewport), undefined);
  assert.equal(clipLinkRect({ left: 100, right: 300, top: 800, bottom: 840 }, viewport), undefined);
  const row = { left: 600, right: 950, top: 180, bottom: 230 };
  assert.deepEqual(clipLinkRect(row, { ...viewport, top: 210 }), { ...row, top: 210 });
  assert.equal(clipLinkRect(row, { ...viewport, top: 240 }), undefined);
});

test('scroll containers clip each axis independently', () => {
  const rect = { left: -10, right: 50, top: -20, bottom: 60 };
  assert.deepEqual(clipLinkRect(rect, viewport, false, true), { ...rect, top: 0 });
  assert.deepEqual(clipLinkRect(rect, viewport, true, false), { ...rect, left: 0 });
});

test('side-by-side layout connects the row edge to the pin rim without crossing the label', () => {
  const link = taskPinLink(
    { left: 600, right: 1000, top: 100, bottom: 140 },
    { left: 100, right: 124, top: 108, bottom: 132 },
  );
  assert.deepEqual(link.from, { x: 600, y: 120 });
  assert.deepEqual(link.to, { x: 124, y: 120 });
  assert.ok(!link.d.includes('NaN'));
});

test('stacked mobile layout connects the top of the row to the bottom of the pin', () => {
  const link = taskPinLink(
    { left: 0, right: 300, top: 500, bottom: 540 },
    { left: 138, right: 162, top: 100, bottom: 124 },
  );
  assert.deepEqual(link.from, { x: 150, y: 500 });
  assert.deepEqual(link.to, { x: 150, y: 124 });
});
