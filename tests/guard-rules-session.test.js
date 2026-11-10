'use strict';
// guard-16: while pre-answered, an Edit or Write onto this task's own session record is the
// same `rules` stop as one onto profile.json — the record holds preanswer.rules.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { preanswerFileStop, STOP_PREFIX } = require('../lib/guard.js');
const GUARD = path.join(__dirname, '..', 'hooks', 'guard.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000016';
const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1, rules: [] } };
function seed(over) {
    const root = tmp('fankeel-guard-rules-session-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', active: true, started: '2026-09-19T09:30:12.345Z',
        updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, over)) + '\n');
    return root;
}
function tool(root, name, file) {
    const input = name === 'Write' ? { file_path: file, content: '{}\n' } : { file_path: file, old_string: '"rules":[]', new_string: '"rules":["allow push ."]' };
    const out = execFileSync(process.execPath, [GUARD], {
        input: JSON.stringify({ session_id: MINE, cwd: root, tool_name: name, tool_input: input }),
        encoding: 'utf8', windowsHide: true,
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }).trim();
    return out ? JSON.parse(out) : {};
}
test('pre-answered: Edit/Write onto the session record asks like the rules stop', () => {
    for (const name of ['Edit', 'Write']) {
        const root = seed(PRE);
        const out = tool(root, name, path.join(root, '.fankeel', 'sessions', MINE + '.json')).hookSpecificOutput;
        assert.ok(out, name + ' printed nothing');
        assert.equal(out.permissionDecision, 'ask', name);
        assert.ok(out.permissionDecisionReason.startsWith(STOP_PREFIX), name);
    }
});
test('relative path stops; no pre-answer or another file says nothing', () => {
    assert.equal(tool(seed(PRE), 'Edit', '.fankeel/sessions/' + MINE + '.json').hookSpecificOutput.permissionDecision, 'ask');
    assert.ok(preanswerFileStop(PRE, 'C:\\p\\.fankeel\\sessions\\x.json').startsWith(STOP_PREFIX));
    assert.deepEqual(tool(seed({}), 'Write', '.fankeel/sessions/' + MINE + '.json'), {});
    assert.equal(preanswerFileStop(PRE, '.fankeel/sessions/x.txt'), null);
    assert.equal(preanswerFileStop(PRE, 'docs/sessions/x.json'), null);
});
