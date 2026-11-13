'use strict';
// spend-7: the main session's spend by model and effort. Task 1's half: what
// hooks/leave.js records — the main session's effort on each stage's spend
// bucket. Every fixture lives under a scratch root from tests/tmp.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'leave.js');
const SID = 'cccccccc-1111-4111-8111-111111111111';

// An entry with this clock, a transcript of these lines, and the hook run over them; the entry as it reads after.
function ended(clock, lines) {
    const base = tmp('fankeel-spend-model-');
    const cfg = path.join(base, 'cfg');
    const root = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(root);
    const now = new Date().toISOString();
    registry.writeSession(root, SID, { task: 'the ramp', stage: 'build', route: ['plan', 'build'], active: true,
        started: now, updated: now, configDir: cfg, clock });
    const transcript = path.join(base, 't.jsonl');
    fs.writeFileSync(transcript, lines.map((l) => JSON.stringify(l) + '\n').join(''));
    execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({ session_id: SID, transcript_path: transcript, cwd: root, reason: 'clear', hook_event_name: 'SessionEnd' }),
        env: { ...process.env, CLAUDE_CONFIG_DIR: cfg },
        encoding: 'utf8',
    });
    return registry.readSession(root, SID);
}

const said = (requestId, at, effort, extra) => Object.assign({
    type: 'assistant', requestId, timestamp: new Date(at).toISOString(),
    message: { model: 'claude-opus-5-5', usage: { input_tokens: 10, output_tokens: 20 } },
}, effort ? { effort } : {}, extra || {});

test('leave records the main session\'s effort on each stage\'s spend, the last one said in that window', () => {
    const d = ended({ plan: [1000, 2000], build: [3000, 4000] }, [
        said('r1', 1500, 'high'),
        said('r2', 3200, 'medium'),
        said('r3', 3500, 'low'),
    ]);
    assert.equal(d.spend.plan.effort, 'high');
    assert.equal(d.spend.build.effort, 'low');
    assert.equal(d.spend.build.requests, 2);
});

test('an agent\'s sidechain line does not set the main effort, and a transcript that never says one leaves the field off', () => {
    const d = ended({ build: [1000, 4000] }, [
        said('r1', 1500, 'medium'),
        said('r2', 1600, 'xhigh', { isSidechain: true }),
    ]);
    assert.equal(d.spend.build.effort, 'medium');
    const none = ended({ build: [1000, 4000] }, [said('r1', 1500, null)]);
    assert.equal('effort' in none.spend.build, false);
});
