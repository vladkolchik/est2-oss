const assert = require('node:assert/strict');
const test = require('node:test');

const worldModule = require.resolve('../backend/supabaseWorldService.js');
const world = {
    enabled: true,
    isGraphRagEnabled: () => false,
    isGraphRagComplexOnly: () => true,
    detectComplexQuery: () => ({ complex: false }),
    resolveMentionEntities: async () => ({ resolvedMentions: [], labels: [], entities: [] }),
    getMentionDossiers: async () => [],
    getDeterministicContext: async () => ({}),
    getLatestTurnNo: async () => 10,
    fetchHybridMemoryRows: async () => [
        { memory_id: 1, text_content: 'A fact already shown in the prompt', score: 2 },
        { memory_id: 2, text_content: 'Too long to include '.repeat(200), score: 0.1 },
    ],
    getMentionMemoryTexts: async (...args) => {
        assert.deepEqual(args[3], { includeIds: true });
        return [{ memoryId: 3, text: 'A fact retrieved via the mention lane' }];
    },
    getDueConsequences: async (...args) => {
        assert.deepEqual(args[4], { includeIds: true });
        return [
            { eventId: 11, text: 'The debt becomes due' },
            { eventId: 12, text: 'Too long to include '.repeat(100) },
        ];
    },
};
require.cache[worldModule] = { exports: world };
const builder = require('../backend/contextBuilder.js');

test('context telemetry identifies only memories and consequences rendered in the prompt', async () => {
    const { artifacts, promptContext } = await builder.buildContext({
        sessionId: 'test',
        currentState: { location: { name: 'Test' } },
        playerAction: 'What happened?',
    });
    assert.match(promptContext, /A fact already shown in the prompt/);
    assert.match(promptContext, /A fact retrieved via the mention lane/);
    assert.match(promptContext, /The debt becomes due/);
    assert.doesNotMatch(promptContext, /Too long to include/);
    assert.deepEqual(artifacts.memoryIds, [1, 3]);
    assert.deepEqual(artifacts.retrievalSources, { world_hybrid: 1, mention_memory: 1 });
    assert.equal(artifacts.retrievalCount, 2);
    assert.deepEqual(artifacts.metadata.dueConsequenceIds, [11]);
});
