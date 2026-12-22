import test from 'node:test';
import assert from 'node:assert/strict';
import { taskGraphLayout } from '../src/domain/task-graph-layout.ts';

const task = (id, trader = 'one', previous = [], level = 1) => ({
  id,
  name: id,
  trader,
  minPlayerLevel: 0,
  traderRequirements: [],
  supplementLoyaltyLevel: level,
  taskRequirements: previous.map((task) => ({ task, status: ['complete'] })),
});

test('depth layout preserves full-catalogue depths and inherited LL after filtering', () => {
  const root = task('root', 'one', [], 3);
  const middle = task('middle', 'two', ['root']);
  const end = task('end', 'one', ['middle']);
  const result = taskGraphLayout([end], [root, middle, end], 'depth');
  assert.deepEqual(result.columns, [{ key: 2, label: '深さ3' }]);
  assert.equal(result.columnByTask.get('end'), 2);
  assert.equal(result.rows.get('end'), 0);
  assert.equal(result.placements.get('end').level, 3);
  assert.deepEqual(result.placements.get('end').inheritedFrom, [{ id: 'root', level: 3 }]);
});

test('split layout keeps connected lines in depth order and independent tasks in LL columns', () => {
  const tasks = [
    task('root'),
    task('middle', 'one', ['root']),
    task('end', 'one', ['middle']),
    task('isolated', 'one', [], 2),
  ];
  const result = taskGraphLayout(tasks, tasks, 'split');
  assert.deepEqual(
    result.columns.slice(0, 3).map((column) => column.key),
    [-1, -2, -3],
  );
  assert.equal(result.columnByTask.get('root'), -1);
  assert.equal(result.columnByTask.get('end'), -3);
  assert.equal(result.columnByTask.get('isolated'), 2);
  assert.equal(result.rows.get('root'), result.rows.get('end'));
  assert.ok(!result.rows.has('isolated'));
});

test('loyalty and empty layouts retain fixed LL columns without introducing line rows', () => {
  const tasks = [task('root', 'one', [], 2), task('end', 'one', ['root'])];
  const result = taskGraphLayout(tasks, tasks, 'loyalty');
  assert.deepEqual(
    result.columns.map((column) => column.key),
    [1, 2, 3, 4, 0],
  );
  assert.equal(result.columnByTask.get('end'), 2);
  assert.equal(result.rows.size, 0);
  for (const layout of ['loyalty', 'depth', 'split']) {
    const empty = taskGraphLayout([], tasks, layout);
    assert.equal(empty.rows.size, 0);
    assert.equal(empty.columnByTask.size, 0);
    assert.equal(empty.placements.size, 0);
  }
});
