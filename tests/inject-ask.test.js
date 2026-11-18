'use strict';

// ask-3 (docs/90-agent/todo/ask-3.md): a session that has only run
// /fankeel-ask holds an active entry with no task (scripts/judge.js open,
// lib/stages.js ASK). It is a judge's question, not a task: hooks/inject.js
// gives it no stage rules, the same as an entry that has only run /fankeel.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const tmp = require('./tmp.js');
const { ASK } = require('../lib/stages.js');

process.env.FANKEEL_GIT_TIMEOUT = '30000';

const HOOK = path.join(__dirname, '..', 'hooks', 'inject.js');
const MINE = 'aaaaaaaa-0000-4000-8000-0000000000a3';

function seed(root, data) {
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(data, null, 2) + '\n');
}

const readEntry = (root) => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));

function run(payload) {
    return execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify(payload),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-'), FANKEEL_SERVE: 'off' }),
    });
}

const stamp = () => new Date().toISOString();
const askEntry = () => ({ active: true, stage: ASK.stage, class: ASK.class, task: '', started: stamp(), updated: stamp() });

test('an ask entry with no task says nothing on an ordinary prompt', () => {
    const root = tmp('fankeel-hook-');
    seed(root, askEntry());
    assert.equal(run({ session_id: MINE, cwd: root, prompt: 'what does the judge think?' }), '');
});

test('/fankeel in an ask session gets the init block, not stage rules, and leaves the entry alone', () => {
    const root = tmp('fankeel-hook-');
    seed(root, askEntry());
    const out = run({ session_id: MINE, cwd: root, prompt: '/fankeel' });
    assert.doesNotMatch(out, /stage rules:/);
    assert.doesNotMatch(out, /FANKEEL ACTIVE — /);
    assert.equal(readEntry(root).stage, 'ask');
});

test('a task entry still gets its stage rules', () => {
    const root = tmp('fankeel-hook-');
    seed(root, { active: true, stage: 'build', class: 'bounded', task: 'demo', started: stamp(), updated: stamp() });
    const ctx = JSON.parse(run({ session_id: MINE, cwd: root, prompt: 'go on' })).hookSpecificOutput.additionalContext;
    assert.match(ctx, /FANKEEL ACTIVE — demo @ build/);
    assert.match(ctx, /stage rules:/);
});
