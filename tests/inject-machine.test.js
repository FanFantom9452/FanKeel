'use strict';

// docs/03-decisions/2026-11-06-controller-machine-turns.md: the real hook,
// a controlled build, and a transcript growing one prompt row at a time.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const tmp = require('./tmp.js');
const { PLUGIN_ROOT } = require('../lib/render.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'inject.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const PEER = 'Another Claude session sent a message:\n<agent-message from="a1">\n[Subagent hand-back] The report follows:\n  /r/build-g1.md\n</agent-message>';
const NOTICE = '<task-notification>\n<task-id>b1</task-id>\n</task-notification>';

process.env.FANKEEL_GIT_TIMEOUT = '30000';

function seed(stage) {
    const root = tmp('fankeel-machine-root-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey,build,verify' }) + '\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), JSON.stringify({
        task: 'rework the colour ramp', stage, route: ['survey', 'design', 'plan', 'build', 'verify', 'land'], active: true,
        started: '2026-11-06T09:30:12.345Z', updated: new Date().toISOString(),
    }, null, 2) + '\n');
    const jsonl = path.join(tmp('fankeel-machine-tx-'), 's.jsonl');
    fs.writeFileSync(jsonl, '');
    return { root, jsonl };
}

const row = (uuid, kind, content) => JSON.stringify({ type: 'user', uuid, origin: { kind }, message: { role: 'user', content } }) + '\n';

function say(t, uuid, kind, prompt) {
    if (uuid) fs.appendFileSync(t.jsonl, row(uuid, kind, prompt));
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({ session_id: MINE, cwd: t.root, transcript_path: t.jsonl, prompt }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-'), FANKEEL_SERVE: 'off' }),
    });
    return JSON.parse(out).hookSpecificOutput.additionalContext;
}

// The block prints the checkout path once; measure with it made constant, or the limit moves with where the repo is cloned (1577 vs 1605 in a worktree).
const isShort = (ctx) => ctx.split(PLUGIN_ROOT).join('<plugin>').length < 1600 && ctx.includes('Print the `gate page:`/') && !ctx.includes('TODO wanted');
const isFull = (ctx) => ctx.includes('TODO wanted') && ctx.includes('Print the `gate page:`/');

test('a hand-back after a typed prompt gets the short block, the typed prompt the full one', () => {
    const t = seed('build');
    assert.ok(isFull(say(t, 'h0', 'human', 'build it')));
    const ctx = say(t, 'p1', 'peer', PEER);
    assert.ok(isShort(ctx), ctx.length + '\n' + ctx);
    assert.ok(isShort(say(t, 'n1', 'task-notification', NOTICE)));
    assert.ok(isFull(say(t, 'h1', 'human', 'and the tests?')));
});

test('a row the hook already answered gets the full block', () => {
    const t = seed('build');
    say(t, 'h0', 'human', 'build it');
    assert.ok(isShort(say(t, 'p1', 'peer', PEER)));
    assert.ok(isFull(say(t, null, null, PEER)), 'the same uuid twice');
});

test('the tenth machine turn in a row gets the full block', () => {
    const t = seed('build');
    say(t, 'h0', 'human', 'build it');
    const got = [];
    for (let i = 1; i <= 10; i++) got.push(isShort(say(t, 'p' + i, 'peer', PEER)));
    assert.deepEqual(got, [true, true, true, true, true, true, true, true, true, false]);
});

test('the first machine turn after a compaction gets the full block', () => {
    const t = seed('build');
    say(t, 'h0', 'human', 'build it');
    fs.appendFileSync(t.jsonl, JSON.stringify({ type: 'system', subtype: 'compact_boundary', compactMetadata: { cumulativeDroppedTokens: 5000 } }) + '\n');
    assert.ok(isFull(say(t, 'p1', 'peer', PEER)));
    assert.ok(isShort(say(t, 'p2', 'peer', PEER)));
});

test('a stage no stage agent runs keeps the full block on a hand-back', () => {
    const t = seed('design');
    say(t, 'h0', 'human', 'design it');
    const ctx = say(t, 'p1', 'peer', PEER);
    assert.ok(ctx.includes('Never end a stage silently'), ctx);
});

test('the entry records the machine count the hook keeps', () => {
    const t = seed('build');
    say(t, 'h0', 'human', 'build it');
    say(t, 'p1', 'peer', PEER);
    const data = JSON.parse(fs.readFileSync(path.join(t.root, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));
    assert.deepEqual(data.machine, { n: 1, uuid: 'p1', dropped: 0, stage: 'build' });
});

// hooks/inject.js: a machine turn the hook judges short, whose short block
// renderMachine cannot compute (null), falls back to render()'s full text.
// Only the render layer was tested (tests/render-machine.test.js). Dropping
// `started` makes handoffPath, and so the controller's rules, uncomputable.
test('a machine turn whose short block cannot be computed gets the full block, not nothing', () => {
    const t = seed('build');
    say(t, 'h0', 'human', 'build it');
    assert.ok(isShort(say(t, 'p1', 'peer', PEER)), 'precondition: the turn is short while the entry is whole');
    const file = path.join(t.root, '.fankeel', 'sessions', MINE + '.json');
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    delete data.started;
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
    const ctx = say(t, 'p2', 'peer', PEER);
    assert.ok(ctx.includes('Never end a stage silently'), ctx);
    assert.ok(!ctx.includes('You are the controller for build'), 'not the short block');
});
