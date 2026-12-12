// Node 24+: node --test tests/character-draft.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTER_PRESETS } from '../characterPresets.ts';
import { loadEditor, newDraft, pointsLeft, rebalance, saveEditor, STATS } from '../services/characterDraft.ts';

test('each preset starts playable, and auto-balance is stable and non-mutating', () => {
  for (const preset of CHARACTER_PRESETS) {
    const { special } = newDraft(preset);
    assert.equal(pointsLeft(special), 0, preset.id);
    assert.deepEqual(rebalance(special), special);
    for (let score = 1; score <= 10; score++) {
      const stats = Object.freeze({ ...special, strength: score, agility: score, charisma: score });
      const balanced = rebalance(stats);
      assert.equal(pointsLeft(balanced), 0);
      assert.ok(STATS.every(key => balanced[key] >= 1 && balanced[key] <= 10));
    }
  }
});

test('a broken or outdated draft cannot invalidate other origins or become a game save', t => {
  const values = new Map();
  const storage = {
    getItem: key => values.get(key),
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: storage });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original);
    else delete globalThis.sessionStorage;
  });

  const [custom, second] = CHARACTER_PRESETS;
  const draft = { ...newDraft(custom), name: 'Test', itemName: 'Compass', itemDescription: 'Brass dial' };
  const broken = { ...newDraft(second), special: { ...second.special, luck: 22 } };
  saveEditor({ selected: custom.id, drafts: { [custom.id]: draft, [second.id]: broken } });
  assert.deepEqual(loadEditor(), { selected: custom.id, drafts: { [custom.id]: draft } });
  saveEditor(null);
  assert.equal(values.size, 0);
  assert.deepEqual(loadEditor(), { selected: custom.id, drafts: {} });
});
