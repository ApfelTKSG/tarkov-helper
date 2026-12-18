import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { objectiveSummary, objectiveTargetNote } from '../src/domain/objective-summary.ts';

const manifest = JSON.parse(
  readFileSync(new URL('../public/game-data/manifest.json', import.meta.url)),
);
const snapshot = JSON.parse(
  readFileSync(new URL(`../public/game-data/${manifest.modes.regular.file}`, import.meta.url)),
);

test('pickup and planting summaries use the recorded quest item and ordinary item separately', () => {
  const task = snapshot.tasks.find((task) => task.englishName === 'Golden Swag');
  assert.equal(
    objectiveSummary(
      task.objectives.find((o) => o.type === 'findQuestItem'),
      snapshot,
    ),
    '金メッキの Zibbo ライター',
  );
  assert.equal(
    objectiveSummary(
      task.objectives.find((o) => o.type === 'plantItem'),
      snapshot,
    ),
    'Zibbo ライター',
  );
});

test('Supply Plans summarizes the case, while visits retain their supplied location instruction', () => {
  const supply = snapshot.tasks.find((task) => task.englishName === 'Supply Plans');
  assert.equal(
    objectiveSummary(
      supply.objectives.find((o) => o.type === 'findQuestItem'),
      snapshot,
    ),
    '機密文書 0052 のケース',
  );
  const visit = snapshot.tasks.find((task) => task.englishName === 'Search Mission').objectives[0];
  assert.equal(objectiveSummary(visit, snapshot), visit.description);
});

test('missing metadata never invents a target, and alternatives and counts are preserved', () => {
  const objective = { type: 'plantItem', items: ['a', 'b'], count: 2, description: '元の設置目標' };
  assert.equal(objectiveSummary(objective, { items: { a: { name: 'A' } } }), objective.description);
  assert.equal(
    objectiveSummary(objective, { items: { a: { name: 'A' }, b: { name: 'B' } } }),
    'A / B × 2',
  );
  assert.equal(
    objectiveSummary(
      { type: 'findQuestItem', questItem: 'unknown', description: '回収する' },
      { items: {} },
    ),
    '回収する',
  );
});

test('omitted named kill targets are exposed without repeating the instruction or categories', () => {
  const objective = snapshot.tasks.find((t) => t.englishName === 'Stick to It').objectives[0];
  assert.equal(objectiveTargetNote(objective), 'Big Pipe・Birdeye・Knightも対象');
  assert.equal(objectiveSummary(objective, snapshot), objective.description);
  assert.equal(
    objectiveTargetNote({ ...objective, targetNames: ['ローグ', 'Knight', 'Knight'] }),
    'Knightも対象',
  );
  assert.equal(
    objectiveTargetNote({
      type: 'shoot',
      description: 'CustomsでScavをAKS-74Uで倒す',
      targetNames: ['Scav', 'Scavs', '狙撃手'],
    }),
    undefined,
  );
  assert.equal(
    objectiveTargetNote({
      type: 'shoot',
      description: 'いずれかのボスをヘッドショットで倒す',
      targetNames: ['Knight', 'Killa'],
    }),
    undefined,
  );
  assert.equal(
    objectiveTargetNote({ type: 'shoot', description: 'Knightを倒す', targetNames: ['Knight'] }),
    undefined,
  );
  assert.equal(objectiveTargetNote({ type: 'shoot', description: '敵を倒す' }), undefined);
});
