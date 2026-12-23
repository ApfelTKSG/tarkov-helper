import test from 'node:test';
import assert from 'node:assert/strict';
import { createProfile } from '../src/domain/profiles.ts';
import {
  firCatalog,
  firTaskScope,
  matchesFirEntry,
  firEntryTitle,
  firQuickQuantities,
  firQuickRows,
} from '../src/domain/fir-catalog.ts';
import { setFirGroupCount } from '../src/domain/items.ts';
const collector = '5c51aac186f77432ea65c552';
const task = (id, tier = 1, items = ['a']) => ({
  id,
  name: id,
  englishName: `${id} English`,
  trader: 'trader',
  taskRequirements: [],
  traderRequirements: [
    { trader: 'trader', requirementType: 'level', compareMethod: '>=', value: tier },
  ],
  objectives: [{ id: `${id}-goal`, type: 'giveItem', foundInRaid: true, count: 2, items }],
});
const context = (tasks) => ({
  tasks,
  items: {
    a: {
      id: 'a',
      name: '日本語アイテム',
      japaneseName: '日本語アイテム',
      englishName: 'English item',
      shortName: 'Alias',
    },
    b: { id: 'b', name: '別の候補', englishName: 'Alternative' },
  },
});

test('shared items use the earliest outstanding LL, retain later uses, and keep existing allocation keys', () => {
  const tasks = [task('early'), task('late', 3)];
  const snapshot = context(tasks);
  let profile = createProfile('regular', null);
  let [entry] = firCatalog(tasks, profile, snapshot);
  assert.equal(entry.loyalty.group, 'll1');
  assert.equal(entry.loyalty.uses, 'LL1 / LL3');
  assert.equal(entry.maximum, 4);
  profile = setFirGroupCount(profile, entry.demands, 2);
  assert.equal(profile.objectiveCounts['early:early-goal'], 2);
  [entry] = firCatalog(tasks, profile, snapshot);
  assert.equal(entry.loyalty.group, 'll3');
  assert.equal(entry.loyalty.uses, 'LL3');
  assert.equal(entry.value, 2);
  profile = setFirGroupCount(profile, entry.demands, 4);
  [entry] = firCatalog(tasks, profile, snapshot);
  assert.equal(entry.loyalty.group, 'secured');
  assert.deepEqual(profile.tasks, {});
});

test('unknown requirements never imply an item can wait until a known later LL; Collector stays distinct', () => {
  const uncertain = {
    ...task('unknown'),
    traderRequirements: [],
    otherRequirements: [{ type: 'dialogue' }],
  };
  const tasks = [uncertain, task('late', 3), task(collector)];
  const profile = createProfile('regular', null);
  assert.equal(firCatalog(tasks, profile, context(tasks))[0].loyalty.group, 'unknown');
  const [mixed] = firCatalog(tasks.slice(1), profile, context(tasks));
  assert.equal(mixed.loyalty.group, 'll3');
  assert.equal(mixed.loyalty.uses, 'LL3 / Collector');
  const [only] = firCatalog(tasks.slice(2), profile, context(tasks));
  assert.equal(only.loyalty.group, 'collector');
});

test('same-trader prerequisite LL is inherited and alternatives remain one shared demand', () => {
  const previous = task('previous', 3, ['b']);
  const later = {
    ...task('later', 1, ['a', 'b']),
    taskRequirements: [{ task: 'previous', status: ['complete'] }],
  };
  const profile = createProfile('regular', null);
  const rows = firCatalog([later], profile, context([previous, later]));
  assert.equal(rows.length, 1);
  assert.equal(rows[0].loyalty.group, 'll3');
  assert.equal(rows[0].maximum, 2);
  assert.deepEqual(rows[0].items, ['a', 'b']);
});

test('search covers both item languages, aliases, alternatives and English task names without mutating data', () => {
  const tasks = [task('late', 3, ['a', 'b'])];
  const snapshot = context(tasks);
  const profile = createProfile('regular', null);
  const before = JSON.stringify({ snapshot, profile });
  const [entry] = firCatalog(tasks, profile, snapshot);
  for (const query of ['日本語', 'ENGLISH ITEM', 'Alias', 'Alternative', 'late English'])
    assert.ok(matchesFirEntry(entry, query, snapshot), query);
  assert.equal(matchesFirEntry(entry, 'not present', snapshot), false);
  assert.equal(firEntryTitle(entry, 'English item', snapshot), '日本語アイテム');
  assert.equal(firEntryTitle(entry, 'late English', snapshot), entry.title);
  assert.equal(JSON.stringify({ snapshot, profile }), before);
});

test('completed and failed tasks leave the catalog, and current-prestige scope matches the FiR page', () => {
  const tasks = [task('complete'), task('failed'), task('open')];
  const profile = createProfile('regular', null);
  profile.tasks.complete = 'complete';
  profile.tasks.failed = 'failed';
  assert.deepEqual(
    firCatalog(tasks, profile, context(tasks))[0].demands.map((d) => d.taskId),
    ['open'],
  );
  const prestige = {
    ...task('prestige'),
    wikiLink: 'https://example.test/New_Beginning_(Prestige_2)',
  };
  assert.deepEqual(firTaskScope([prestige], profile), []);
  profile.prestige = 1;
  assert.equal(firTaskScope([prestige], profile).length, 1);
  profile.prestige = 2;
  assert.deepEqual(firTaskScope([prestige], profile), []);
});

test('Lightkeeper and BTR use special conditions rather than implying early LL1 demand', () => {
  for (const trader of ['638f541a29ffd1183d187f57', '656f0f98d80a697f855d34b1']) {
    const special = { ...task('special'), trader, traderRequirements: [] };
    const [entry] = firCatalog([special], createProfile('regular', null), context([special]));
    assert.equal(entry.loyalty.group, 'unknown');
    assert.equal(entry.loyalty.uses, 'LL要確認');
  }
});

test('compact lookup splits quantities by LL and keeps Collector in the right column', () => {
  const early = task('early', 1);
  early.objectives[0].count = 3;
  const late = task('late', 3);
  const tasks = [early, late];
  const profile = createProfile('regular', null);
  const snapshot = context(tasks);
  const [entry] = firCatalog(tasks, profile, snapshot);
  assert.deepEqual(firQuickQuantities(entry, profile, snapshot), ['3個（LL1）', '2個（LL3）']);
  profile.objectiveCounts['early:early-goal'] = 2;
  assert.deepEqual(firQuickQuantities(entry, profile, snapshot), ['1個（LL1）', '2個（LL3）']);
  const collectorTask = task(collector);
  const collectorSnapshot = context([collectorTask]);
  const collectorRows = (tasks, snapshot) =>
    firQuickRows(firCatalog(tasks, profile, snapshot), 'Alias', profile, snapshot);
  const [collectorRow] = collectorRows([collectorTask], collectorSnapshot);
  assert.equal(collectorRow.collector, true);
  assert.deepEqual(collectorRow.quantities, []);
  assert.equal(collectorRows(tasks, snapshot)[0].collector, false);

  const mixedTasks = [late, collectorTask];
  const mixedSnapshot = context(mixedTasks);
  const [mixedRow] = collectorRows(mixedTasks, mixedSnapshot);
  assert.equal(mixedRow.collector, true);
  assert.deepEqual(mixedRow.quantities, ['2個（LL3）']);
  profile.objectiveCounts[`${collector}:${collector}-goal`] = 2;
  const [securedCollectorRow] = collectorRows([collectorTask], collectorSnapshot);
  assert.equal(securedCollectorRow.collector, true);
  assert.deepEqual(securedCollectorRow.quantities, ['確保済み']);
});

test('compact alternative rows use each matching item icon ID while sharing the same demand', () => {
  const tasks = [task('choice', 3, ['a', 'b'])];
  const snapshot = context(tasks);
  snapshot.items.a.englishName = 'shared A';
  snapshot.items.b.englishName = 'shared B';
  const profile = createProfile('regular', null);
  const entries = firCatalog(tasks, profile, snapshot);
  const before = JSON.stringify(profile);
  const rows = firQuickRows(entries, 'shared', profile, snapshot);
  assert.deepEqual(
    rows.map((row) => row.itemId),
    ['a', 'b'],
  );
  assert.ok(rows.every((row) => row.alternatives));
  assert.ok(rows.every((row) => row.quantities[0] === '2個（LL3）'));
  assert.equal(new Set(rows.map((row) => row.key)).size, 2);
  assert.deepEqual(
    firQuickRows(entries, 'shared A', profile, snapshot).map((row) => row.itemId),
    ['a'],
  );
  assert.equal(JSON.stringify(profile), before);
});
