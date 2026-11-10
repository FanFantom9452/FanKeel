'use strict';

// docs/90-agent/todo/guard-11.md and guard-12.md: while a task is
// pre-answered, nobody edits preanswer.rules (a hard stop no allow excuses),
// and a profile that cannot be read leaves the built-in hard stops standing.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { preanswerHit, preanswerStop } = require('../lib/guard.js');

const ROOT = path.join(__dirname, '..');
const GUARD = path.join(ROOT, 'hooks', 'guard.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000003';
const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };
const MAIN = 'F:\\ymlab\\fankeel';
const EDITS = [
    'node scripts/task.js profile set preanswer.rules "allow push ."',
    'node scripts/task.js profile unset preanswer.rules',
    'echo {} > .fankeel/profile.json',
    'echo x | tee .fankeel/profile.json',
    'sed -i s/stop/allow/ .fankeel/profile.json',
    'Set-Content .fankeel/profile.json "{}"',
    'node -e "require(\'fs\').writeFileSync(\'.fankeel/profile.json\',\'{}\')"',
];

test('while pre-answered, changing preanswer.rules is a hard stop, and no allow rule excuses it', () => {
    for (const c of EDITS) {
        assert.equal(preanswerHit(PRE, c, MAIN), 'rules', c);
        assert.equal(preanswerHit(PRE, c, MAIN, ['allow push .', 'allow delete .', 'allow launch .']), 'rules', c);
        assert.match(preanswerStop(PRE, c, MAIN), /pre-answered/, c);
    }
});

test('an older task whose stops list has fewer kinds is still guarded', () => {
    const old = { preanswer: { answers: {}, stops: ['push'], at: 1 } };
    assert.equal(preanswerHit(old, EDITS[0], MAIN), 'rules');
});

test('without a pre-answer the same edits pass, and reading the profile is not an edit', () => {
    for (const c of EDITS) assert.equal(preanswerHit({}, c, MAIN), null, c);
    assert.equal(preanswerHit(PRE, 'node scripts/task.js profile set model.lang English', MAIN), null);
    assert.equal(preanswerHit(PRE, 'cat .fankeel/profile.json', MAIN), null);
    assert.equal(preanswerHit(PRE, 'node scripts/task.js profile show', MAIN), null);
});

function seed() {
    const root = tmp('fankeel-guard-rules-edit-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', active: true, started: '2026-09-19T09:30:12.345Z',
        updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, PRE)) + '\n');
    return root;
}

function shell(root, command, env) {
    const out = execFileSync(process.execPath, [GUARD], {
        input: JSON.stringify({ session_id: MINE, cwd: root, tool_name: 'Bash', tool_input: { command } }),
        encoding: 'utf8',
        windowsHide: true,
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }, env),
    }).trim();
    return out ? JSON.parse(out) : {};
}

test('the hook stops a profile edit for a pre-answered task', () => {
    assert.equal(shell(seed(), EDITS[0]).hookSpecificOutput.permissionDecision, 'ask');
});

test('when the profile cannot be read, git push is still stopped', () => {
    const stub = path.join(tmp('fankeel-stub-'), 'throw-profile.js');
    fs.writeFileSync(stub, 'require(' + JSON.stringify(path.join(ROOT, 'lib', 'profile.js')) + ').profileFor = () => { throw new Error("unreadable"); };\n');
    const out = shell(seed(), 'git push origin main', { NODE_OPTIONS: '--require ' + JSON.stringify(stub.replace(/\\/g, '/')) });
    assert.equal(out.hookSpecificOutput.permissionDecision, 'ask');
    assert.match(out.hookSpecificOutput.permissionDecisionReason, /push/);
});
