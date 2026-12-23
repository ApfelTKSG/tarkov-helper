import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDatabase,
  parseDatabase,
  resetProfileProgress,
  createProfile,
} from '../src/domain/profiles.ts';
import {
  storyTasks,
  storyTaskComplete,
  storyCatalog,
  storyMapRows,
  storyObjectiveMaps,
  storyObjectiveKey,
  setStoryTaskActive,
  setStoryObjectiveComplete,
} from '../src/domain/story.ts';
const chapter = {
  id: 'chapter',
  name: 'Chapter',
  objectives: [
    { id: 'a', sourceQuestId: 'group', type: 'main', description: 'Escape Ground Zero' },
    { id: 'b', sourceQuestId: 'other', type: 'main', description: 'Talk to Therapist' },
    { id: 'c', sourceQuestId: 'group', type: 'optional', description: 'Collect cash' },
    { id: 'd', type: 'main', description: 'Unknown task' },
    { id: 'e', type: 'main', description: 'Another unknown task' },
  ],
};
const snapshot = {
  maps: [
    { id: 'ground', name: 'Ground Zero', englishName: 'Ground Zero' },
    { id: 'lab', name: 'The Lab', englishName: 'The Lab' },
    { id: 'maze', name: 'The Labyrinth', englishName: 'The Labyrinth' },
  ],
};

test('sourceQuestId groups retain first-occurrence order and do not merge missing source IDs', () => {
  const groups = storyTasks(chapter);
  assert.equal(groups.length, 4);
  assert.deepEqual(
    groups[0].objectives.map((o) => o.id),
    ['a', 'c'],
  );
  assert.deepEqual(
    groups.map((g) => g.index),
    [1, 2, 3, 4],
  );
  const p = createProfile('regular', null);
  assert.equal(storyTaskComplete(groups[0], p), false);
  const done = setStoryObjectiveComplete(p, chapter.id, 'a', true);
  assert.equal(storyTaskComplete(groups[0], done), true);
  assert.equal(done.storyObjectives[storyObjectiveKey(chapter.id, 'c')], undefined);
  assert.equal(done.storyTasks?.[groups[1].id], undefined);
  assert.equal(
    storyTaskComplete(groups[0], setStoryObjectiveComplete(done, chapter.id, 'a', false)),
    false,
  );
  assert.deepEqual(p.tasks, {});
});

test('only explicit map wording is inferred, and confirmed assignments override or clear it', () => {
  const p = createProfile('regular', null);
  assert.deepEqual(storyObjectiveMaps(chapter.id, chapter.objectives[0], p, snapshot), ['ground']);
  assert.deepEqual(
    storyObjectiveMaps(
      chapter.id,
      { id: 'x', description: 'Talk about The Lab with Mechanic' },
      p,
      snapshot,
    ),
    [],
  );
  assert.deepEqual(
    storyObjectiveMaps(chapter.id, { id: 'x', description: 'Enter The Labyrinth' }, p, snapshot),
    ['maze'],
  );
  assert.deepEqual(
    storyObjectiveMaps(
      chapter.id,
      { id: 'x', description: 'Ensure access to Ground Zero' },
      p,
      snapshot,
    ),
    [],
  );
  p.storyObjectiveMaps = { 'chapter:a': [] };
  assert.deepEqual(storyObjectiveMaps(chapter.id, chapter.objectives[0], p, snapshot), []);
  p.storyObjectiveMaps['chapter:a'] = ['lab', 'missing'];
  assert.deepEqual(storyObjectiveMaps(chapter.id, chapter.objectives[0], p, snapshot), ['lab']);
});

test('map rows contain only active unfinished objectives, share story progress and never alter normal quests', () => {
  const p = createProfile('regular', null);
  const tour = storyCatalog.chapters.find((c) => c.id === 'tour');
  const group = storyTasks(tour)[0];
  assert.deepEqual(storyMapRows(p, snapshot), []);
  const active = setStoryTaskActive(p, group.id, true);
  const [row] = storyMapRows(active, snapshot);
  assert.ok(row);
  assert.equal(row.name, 'Tour');
  assert.equal(row.objectives.length, 1);
  assert.deepEqual(row.objectives[0].maps, ['ground']);
  const complete = setStoryObjectiveComplete(
    active,
    row.story.chapterId,
    row.story.objectiveId,
    true,
  );
  assert.deepEqual(storyMapRows(complete, snapshot), []);
  assert.deepEqual(complete.tasks, p.tasks);
  assert.deepEqual(complete.traders, p.traders);
  assert.deepEqual(complete.objectiveCounts, p.objectiveCounts);
  assert.equal(
    storyMapRows(
      setStoryObjectiveComplete(complete, row.story.chapterId, row.story.objectiveId, false),
      snapshot,
    ).length,
    1,
  );
  assert.deepEqual(storyMapRows(setStoryTaskActive(active, group.id, false), snapshot), []);
});

test('story progress survives backups, stays profile-specific and resets with character progress', () => {
  const db = createDatabase();
  db.profiles.regular.storyTasks = { 'tour:group': 'active' };
  db.profiles.regular.storyObjectives = { 'tour:goal': true };
  db.profiles.regular.storyObjectiveMaps = { 'tour:goal': ['ground'] };
  db.profiles.pve = createProfile('pve', null);
  const restored = parseDatabase(JSON.stringify(db));
  assert.deepEqual(restored.profiles.regular.storyObjectives, { 'tour:goal': true });
  assert.equal(restored.profiles.pve.storyObjectives, undefined);
  assert.equal(resetProfileProgress(restored.profiles.regular).storyObjectives, undefined);
  db.profiles.regular.storyTasks['tour:group'] = ['active'];
  assert.throws(() => parseDatabase(JSON.stringify(db)), /ストーリー/);
});
