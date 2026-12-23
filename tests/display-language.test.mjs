import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  localizedSnapshot,
  parseItemLanguage,
  DISPLAY_PREFERENCES_KEY,
} from '../src/domain/display-language.ts';
import { matchesTask } from '../src/domain/task-view.ts';
import { objectiveMapLocations } from '../src/domain/objective-map-locations.ts';
import objectiveTranslations from '../src/domain/objective-translations-ja.json' with { type: 'json' };

const manifest = JSON.parse(
  readFileSync(new URL('../public/game-data/manifest.json', import.meta.url)),
);
const load = (mode) =>
  JSON.parse(
    readFileSync(new URL(`../public/game-data/${manifest.modes[mode].file}`, import.meta.url)),
  );

test('language projection preserves verified snapshots, IDs, conditions and map locations in every mode', () => {
  for (const mode of Object.keys(manifest.modes)) {
    const raw = load(mode);
    const before = JSON.stringify(raw);
    const ja = localizedSnapshot(raw, 'ja');
    const en = localizedSnapshot(raw, 'en');
    assert.equal(JSON.stringify(raw), before);
    assert.equal(ja.revision, raw.revision);
    assert.deepEqual(
      ja.tasks.map((t) => t.id),
      raw.tasks.map((t) => t.id),
    );
    for (const [index, task] of raw.tasks.entries()) {
      for (const [oi, objective] of task.objectives.entries()) {
        const { description, originalDescription, ...conditions } = ja.tasks[index].objectives[oi];
        const { description: source, ...sourceConditions } = objective;
        assert.deepEqual(conditions, sourceConditions);
        assert.equal(originalDescription, source);
        if (Object.hasOwn(objectiveTranslations, source))
          assert.match(description, /[ぁ-んァ-ヶ一-龯]/);
        assert.ok(!/\{items\}|\{marker\}/.test(description));
        if (/transit|トランジット/i.test(source)) {
          for (const map of objective.maps ?? []) {
            assert.deepEqual(
              objectiveMapLocations(ja.tasks[index].objectives[oi], map, ja),
              objectiveMapLocations(objective, map, raw),
            );
          }
        }
      }
    }
    for (const [id, item] of Object.entries(raw.items)) {
      assert.equal(ja.items[id].name, item.name);
      assert.equal(en.items[id].name, item.englishName ?? item.name);
    }
  }
});

test('Golden Swag retains room 303, quest item names and bilingual search in either display language', () => {
  const raw = load('regular');
  for (const language of ['ja', 'en']) {
    const view = localizedSnapshot(raw, language);
    const task = view.tasks.find((t) => t.englishName === 'Golden Swag');
    const pickup = task.objectives.find((o) => o.type === 'findQuestItem');
    assert.match(pickup.description, /303/);
    const item = view.questItems[pickup.questItem];
    assert.ok(item.englishName);
    assert.ok(item.japaneseName);
    assert.ok(matchesTask(task, item.englishName, view));
    assert.ok(matchesTask(task, item.japaneseName, view));
    assert.ok(matchesTask(task, 'Dorm room 303', view));
    assert.equal(item.name, language === 'en' ? item.englishName : item.japaneseName);
  }
});

test('untranslated new descriptions and items fall back without inventing a translation', () => {
  const raw = load('regular');
  raw.items.new = { id: 'new', name: 'New item' };
  raw.tasks[0].objectives = [
    {
      id: 'new',
      type: 'findItem',
      description: 'A newly added objective with 123 conditions',
      items: ['new'],
    },
  ];
  for (const language of ['ja', 'en']) {
    const view = localizedSnapshot(raw, language);
    assert.equal(view.items.new.name, 'New item');
    assert.equal(view.tasks[0].objectives[0].description, raw.tasks[0].objectives[0].description);
  }
});

test('display preference storage stays independent of progress and follows other tabs', async () => {
  const saved = new Map([
    ['progress', '{"completed":["keep"]}'],
    [DISPLAY_PREFERENCES_KEY, '{"itemLanguage":"en"}'],
  ]);
  const events = {};
  globalThis.window = {
    localStorage: {
      getItem: (key) => saved.get(key) ?? null,
      setItem: (key, value) => saved.set(key, value),
    },
    addEventListener: (name, listener) => {
      events[name] = listener;
    },
  };
  try {
    const store = await import('../src/client/display-preferences.ts');
    store.initializeDisplayPreferences();
    assert.equal(store.getDisplayPreferences().itemLanguage, 'en');
    store.changeItemLanguage('ja');
    assert.equal(parseItemLanguage(saved.get(DISPLAY_PREFERENCES_KEY)), 'ja');
    assert.equal(saved.get('progress'), '{"completed":["keep"]}');
    events.storage({ key: DISPLAY_PREFERENCES_KEY, newValue: '{"itemLanguage":"en"}' });
    assert.equal(store.getDisplayPreferences().itemLanguage, 'en');
    events.storage({ key: 'progress', newValue: '{}' });
    assert.equal(store.getDisplayPreferences().itemLanguage, 'en');
    window.localStorage.setItem = () => {
      throw new Error('blocked');
    };
    store.changeItemLanguage('ja');
    assert.equal(store.getDisplayPreferences().itemLanguage, 'ja');
    assert.ok(store.getDisplayPreferences().error);
    assert.equal(parseItemLanguage(null), 'ja');
    assert.equal(parseItemLanguage('{"itemLanguage":"unsupported"}'), 'ja');
    assert.throws(() => parseItemLanguage('{'));
  } finally {
    delete globalThis.window;
  }
});
