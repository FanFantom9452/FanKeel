'use strict';

// docs/90-agent/todo/guard-14.md: while a task is pre-answered, an Edit or
// Write onto a profile file stops the way the shell's `rules` stop does.
// Remove the Edit/Write block in hooks/guard.js and the first test goes red.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const { preanswerFileStop, STOP_PREFIX, QUEUE_PREFIX } = require('../lib/guard.js');

const ROOT = path.join(__dirname, '..');
const GUARD = path.join(ROOT, 'hooks', 'guard.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000014';
const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };

function seed(over) {
    const root = tmp('fankeel-guard-rules-file-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', active: true, started: '2026-09-19T09:30:12.345Z',
        updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, over)) + '\n');
    return root;
}

function tool(root, name, file) {
    const input = name === 'Write' ? { file_path: file, content: '{}\n' } : { file_path: file, old_string: '"a"', new_string: '"b"' };
    const out = execFileSync(process.execPath, [GUARD], {
        input: JSON.stringify({ session_id: MINE, cwd: root, tool_name: name, tool_input: input }),
        encoding: 'utf8',
        windowsHide: true,
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }).trim();
    return out ? JSON.parse(out) : {};
}

const entry = (root) => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));

test('while pre-answered, an Edit or a Write onto .fankeel/profile.json asks like the shell stop', () => {
    for (const name of ['Edit', 'Write']) {
        const root = seed(PRE);
        const out = tool(root, name, path.join(root, '.fankeel', 'profile.json')).hookSpecificOutput;
        assert.ok(out, name + ' printed nothing');
        assert.equal(out.permissionDecision, 'ask', name);
        assert.ok(out.permissionDecisionReason.startsWith(STOP_PREFIX), name);
        assert.match(out.permissionDecisionReason, /`rules`/, name);
    }
});

test('a relative path and the machine profile under the config dir stop too', () => {
    assert.equal(tool(seed(PRE), 'Edit', '.fankeel/profile.json').hookSpecificOutput.permissionDecision, 'ask');
    assert.ok(preanswerFileStop(PRE, 'C:\\Users\\u\\.claude\\fankeel\\profile.json').startsWith(STOP_PREFIX));
    assert.ok(preanswerFileStop(PRE, '/home/u/.claude/fankeel/profile.json').startsWith(STOP_PREFIX));
});

test('without a pre-answer, or onto another file, the hook says nothing', () => {
    assert.deepEqual(tool(seed({}), 'Edit', '.fankeel/profile.json'), {});
    const root = seed(PRE);
    for (const f of ['.fankeel/docs.json', 'docs/profile.json.md', 'tests/fixtures/profile.json'])
        assert.deepEqual(tool(root, 'Write', f), {}, f);
    assert.equal(preanswerFileStop({}, '.fankeel/profile.json'), null);
    assert.equal(preanswerFileStop(PRE, null), null);
});

test('an ask records nothing; while the user is away it is a queued deny', () => {
    const asked = seed(PRE);
    tool(asked, 'Edit', '.fankeel/profile.json');
    assert.equal(entry(asked).stopped, undefined);
    const away = seed(Object.assign({ leavingAt: Date.now() }, PRE));
    const out = tool(away, 'Write', '.fankeel/profile.json').hookSpecificOutput;
    assert.equal(out.permissionDecision, 'deny');
    assert.ok(out.permissionDecisionReason.startsWith(QUEUE_PREFIX));
    const last = registry.stoppedOf(entry(away)).slice(-1)[0];
    assert.equal(last.kind, 'rules');
    assert.equal(last.queued, true);
    assert.equal(last.command, 'Write .fankeel/profile.json');
});

test('a controlled stage refuses the controller first, as in the shell branch', () => {
    const root = seed(PRE);
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey,build,verify' }));
    const out = tool(root, 'Edit', path.join(root, '.fankeel', 'profile.json')).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'deny');
    assert.match(out.permissionDecisionReason, /controlled stage/);
});
