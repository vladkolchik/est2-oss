// Integration check for a disposable EST2 backend with its database and a text provider.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const base = process.env.TEST_BACKEND_URL;
assert.ok(base, 'Set TEST_BACKEND_URL to a disposable database-backed EST2 instance.');
const sessionId = randomUUID();
const headers = { 'content-type': 'application/json', 'x-session-id': sessionId };
const initialState = {
  turnNo: 0,
  player: {
    name: 'Test Courier', inventory: [], statusEffects: [], hp: '100/100', xp: 0, xpToNextLevel: 100,
    level: 1, special: { strength: 5, perception: 5, endurance: 5, charisma: 5, intelligence: 5, agility: 5, luck: 5 },
  },
  location: { name: 'Goodsprings', description: 'Quiet town', coordinates: { x: 0, y: 0 } },
  npcs: [], quests: [], discoveredLocations: [],
};
const makeTurn = (playerAction, requestId = randomUUID(), turnNo = 0) => ({
  currentState: { ...initialState, turnNo }, playerAction, requestId, mentions: [],
});
async function post(turn) {
  const response = await fetch(new URL('/api/action', base), { method: 'POST', headers, body: JSON.stringify(turn) });
  return { status: response.status, body: await response.json() };
}

try {
  const opening = makeTurn('Inspect the radio beside the saloon.');
  const first = await post(opening);
  assert.equal(first.status, 200, JSON.stringify(first.body));
  assert.equal(first.body.turnNo, 1, 'Expected a durable database-backed turn.');
  assert.deepEqual(await post(opening), first, 'Replaying a request must return the original result.');
  const mismatch = await post({ ...opening, playerAction: 'Leave instead.' });
  assert.equal(mismatch.status, 409);
  assert.equal(mismatch.body.code, 'turn_request_conflict');

  const turns = [makeTurn('Speak to the bartender.', undefined, 1), makeTurn('Check the door.', undefined, 1)];
  const race = await Promise.all(turns.map(post));
  const winner = race.findIndex(({ status }) => status === 200);
  assert.notEqual(winner, -1, JSON.stringify(race));
  assert.equal(race[winner].body.turnNo, 2);
  assert.equal(race[1 - winner].status, 409);
  assert.ok(['turn_busy', 'turn_stale'].includes(race[1 - winner].body.code), JSON.stringify(race));
  assert.deepEqual(await post(turns[winner]), race[winner]);

  const stale = await post(makeTurn('Wait on the porch.', undefined, 1));
  assert.equal(stale.status, 409);
  assert.equal(stale.body.code, 'turn_stale');
  const third = await post(makeTurn('Listen for the next news bulletin.', undefined, 2));
  assert.equal(third.status, 200, JSON.stringify(third.body));
  assert.equal(third.body.turnNo, 3);
  console.log('Turn idempotency, request conflict and concurrent revisions passed.');
} finally {
  await fetch(new URL('/api/clear-session', base), { method: 'POST', headers, body: '{}' }).catch(() => {});
}
