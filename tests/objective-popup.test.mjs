import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { objectivePopupDetails } from '../src/domain/objective-popup.ts';

const manifest = JSON.parse(
  readFileSync(new URL('../public/game-data/manifest.json', import.meta.url)),
);
const snapshot = JSON.parse(
  readFileSync(new URL(`../public/game-data/${manifest.modes.regular.file}`, import.meta.url)),
);
const map = '56f40101d2720b2a4d8b45d6';

test('Golden Swag preserves room 303 and shows only the pickup objective key', () => {
  const task = snapshot.tasks.find((task) => task.englishName === 'Golden Swag');
  const objective = task.objectives.find((objective) => objective.type === 'findQuestItem');
  const details = objectivePopupDetails(objective, task, snapshot, map);
  assert.equal(details.summary, '金メッキの Zibbo ライター');
  assert.match(details.instruction, /Dorm room 303/);
  assert.deepEqual(details.requiredKeys, [['社員寮303号室の鍵']]);
  assert.deepEqual(details.taskKeys, []);
  assert.ok(!details.requiredKeys.flat().some((name) => name.includes('詰所')));
});

test('task-wide keys remain candidates when objective keys are missing; other maps are excluded', () => {
  const objective = {
    type: 'findItem',
    description: 'Find the item',
    items: ['item'],
    foundInRaid: true,
  };
  const task = {
    neededKeys: [
      { map, keys: ['a', 'a'] },
      { map: 'other-map', keys: ['b'] },
    ],
  };
  const details = objectivePopupDetails(
    objective,
    task,
    { items: { item: { name: '対象品' }, a: { name: '鍵A' }, b: { name: '鍵B' } } },
    map,
  );
  assert.deepEqual(details.requiredKeys, []);
  assert.deepEqual(details.taskKeys, ['鍵A']);
  assert.equal(details.foundInRaid, true);
});

test('instructions are never fabricated or repeated and missing key names remain unknown', () => {
  const objective = { type: 'visit', description: '建物を訪問する', requiredKeys: [['unknown']] };
  const details = objectivePopupDetails(objective, {}, { items: {} }, map);
  assert.equal(details.summary, objective.description);
  assert.equal(details.instruction, undefined);
  assert.deepEqual(details.requiredKeys, [['名称不明（unknown）']]);
  const plain = objectivePopupDetails(
    { type: 'findItem', description: '指定された品を回収する' },
    {},
    { items: {} },
    map,
  );
  assert.equal(plain.instruction, undefined);
  assert.deepEqual(plain.requiredKeys, []);
  assert.deepEqual(plain.taskKeys, []);
});
