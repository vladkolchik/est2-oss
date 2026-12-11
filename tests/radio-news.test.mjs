import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EMPTY_RADIO_FEED, getRadioReport, recordRadioTurn, restoreRadioFeed, readSavedRadioFeed } from '../services/radioNews.ts';

test('cloud reload restores recent news and its original two-turn delay', () => {
    const restored = restoreRadioFeed(2003, [
        { turn: 2002, bulletin: 'Caravan missing' },
        { turn: 1982, bulletin: 'Expired' },
        { turn: 1990, bulletin: 'Road closed' },
    ]);
    assert.equal(restored.turn, 2003);
    assert.deepEqual(restored.reports.map(r => r.turn), [1990, 2002]);
    assert.equal(getRadioReport(restored, 0).text, 'Road closed');
    assert.equal(getRadioReport(recordRadioTurn(restored), 1990).text, 'Caravan missing');
});

test('local quick-save round trip preserves the feed and delay', () => {
    const original = recordRadioTurn(recordRadioTurn(EMPTY_RADIO_FEED, 'Radio check'));
    assert.equal(getRadioReport(original, 0), undefined);
    const restored = readSavedRadioFeed(JSON.parse(JSON.stringify(original)));
    assert.deepEqual(restored, original);
    assert.equal(getRadioReport(recordRadioTurn(restored), 0).text, 'Radio check');
});

test('old saves and malformed reports are safe to load', () => {
    assert.deepEqual(readSavedRadioFeed(undefined), EMPTY_RADIO_FEED);
    assert.deepEqual(readSavedRadioFeed({ turn: -1, reports: [] }), EMPTY_RADIO_FEED);
    assert.deepEqual(readSavedRadioFeed({ turn: 2, reports: [null, { turn: 3, text: 'Future' }] }), { turn: 2, reports: [] });
});
