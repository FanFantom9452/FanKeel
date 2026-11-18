'use strict';

// docs/99-archive/2026-11-11-plan-handover-design.md §2: a read-only
// agent and a controlled stage's controller may write their own task's
// scratch; anywhere else is still refused.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000001';
function project(over, profile) {
    const root = tmp('fankeel-guard-scratch-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', route: ['plan', 'build', 'verify', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
    }, over)) + '\n');
    if (profile) fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify(profile));
    return root;
}
const scratch = (root) => path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'scratch').replace(/\\/g, '/');
function guard(root, command, extra) {
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'guard.js')], {
        cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
        input: JSON.stringify(Object.assign({ session_id: SID, cwd: root, tool_name: 'Bash', tool_input: { command } }, extra)),
    });
    return r.stdout ? JSON.parse(r.stdout).hookSpecificOutput : null;
}
const READER = { agent_id: 'a1', agent_type: 'fankeel-reader' };

test('a read-only agent writes its own task scratch; elsewhere is refused', () => {
    const root = project({});
    assert.equal(guard(root, 'echo x > ' + scratch(root) + '/probe.txt', READER), null);
    assert.equal(guard(root, 'echo x > a.txt', READER).permissionDecision, 'deny');
});

// A regression test, not a red-first one: CONTEXT_RUN (lib/guard.js:399)
// already lets `context.js add` through. It pins that pair down.
test('a judge running context.js add is let through; another context.js verb is still refused', () => {
    const root = project({});
    const judge = { agent_id: 'a1', agent_type: 'fankeel-judge' };
    assert.equal(guard(root, 'node "F:/ymlab/fankeel-dist/scripts/context.js" add "a > b" --at lib/a.js:1 --session ' + SID, judge), null);
    assert.equal(guard(root, 'node "F:/ymlab/fankeel-dist/scripts/context.js" clear --session ' + SID, judge).permissionDecision, 'deny');
});

test('a controlled stage controller logs commit.js into its scratch; a write elsewhere is refused', () => {
    const root = project({}, { 'stage.agents': ['build'] });
    assert.equal(guard(root, 'node F:/ymlab/fankeel/scripts/commit.js -m m > ' + scratch(root) + '/commit.log 2>&1'), null);
    assert.equal(guard(root, 'echo x > lib/a.js').permissionDecision, 'deny');
});

// writesOnlyUnder places a target against payload.cwd: a `cd` on the line, or a
// `~`/`%VAR%` the shell expands, would land the write somewhere that check never saw.
test('a read-only agent standing in its scratch is refused a cd elsewhere or a ~ / %VAR% target', () => {
    const root = project({});
    fs.mkdirSync(scratch(root), { recursive: true });
    const inScratch = Object.assign({ cwd: scratch(root) }, READER);
    assert.equal(guard(root, 'echo x > probe.txt', inScratch), null);
    assert.equal(guard(root, 'cd /tmp && echo x > a.txt', inScratch).permissionDecision, 'deny');
    assert.equal(guard(root, 'echo x > ~/.bashrc', inScratch).permissionDecision, 'deny');
    assert.equal(guard(root, 'echo x > %USERPROFILE%/a.txt', inScratch).permissionDecision, 'deny');
});

test('a quoted string after node is still a context.js run; one elsewhere on the line is not', () => {
    const root = project({});
    const judge = { agent_id: 'a1', agent_type: 'fankeel-judge' };
    assert.equal(guard(root, 'node -r "p" scripts/context.js"" clear', judge).permissionDecision, 'deny');
    assert.equal(guard(root, 'grep -rn "node scripts/context.js" docs/', judge), null);
    assert.equal(guard(root, 'echo "node scripts/context.js"', judge), null);
});

// fix-10b: a directory change anywhere on the line, not only at a segment start,
// moves where a later relative target lands.
test('a read-only agent in its scratch is refused a cd-family word anywhere on the line', () => {
    const root = project({});
    fs.mkdirSync(scratch(root), { recursive: true });
    const inScratch = Object.assign({ cwd: scratch(root) }, READER);
    for (const command of [
        'cd.. ; echo x > a.txt',
        'cd\\tmp; echo x > a.txt',
        'cd/tmp; echo x > a.txt',
        'FOO=1 cd /tmp; echo x > a.txt',
        'builtin cd /tmp; echo x > a.txt',
        'command cd /tmp; echo x > a.txt',
        'time cd /tmp; echo x > a.txt',
        'if true; then cd /tmp; fi; echo x > a.txt',
        'for d in /tmp; do cd $d; done; echo x > a.txt',
        '! cd /tmp; echo x > a.txt',
        'ls | % { cd /tmp; echo x > a.txt }',
        'echo $(cd /tmp; echo x > a.txt)',
        'eval cd /tmp; echo x > a.txt',
        'c"d" /tmp; echo x > a.txt',
        '"cd" /tmp; echo x > a.txt',
        'builtin Set-Location C:/; echo x > a.txt',
        '\\cd /tmp; echo x > a.txt',
        'echo ok;\\cd /tmp; echo x > a.txt',
        'echo ok; cd /tmp; echo x > a.txt',
        'grep x f | cd /tmp; echo x > a.txt',
        'echo ok && cd /tmp; echo x > a.txt',
    ]) assert.equal((guard(root, command, inScratch) || {}).permissionDecision, 'deny', command);
    assert.equal(guard(root, 'echo "cd is a word here" > notes.txt', inScratch), null);
});

test('a read-only agent writes scratch paths and text that only contain a cd-family word', () => {
    const root = project({});
    const d = scratch(root);
    for (const command of [
        'echo x > ' + d + '/cd/x.txt',
        'mkdir ' + d + '/cd',
        'echo x > ' + d + '/cd.txt',
        'echo x > ' + d + '/sl.txt',
        'echo x > ' + d.replace(/\//g, '\\') + '\\cd\\x.txt',
        'cp notes.txt ' + d + '/cd/x.txt',
        'echo x | tee ' + d + '/sl.txt',
        'cp cd.txt ' + d + '/x.txt',
        'cp notes.txt ' + d.replace(/\//g, '\\') + '\\cd.txt',
        'cp notes.txt ' + d.replace(/\//g, '\\') + '\\cd\\x.txt',
        'echo cd > ' + d + '/x.txt',
        'grep -w sl f > ' + d + '/x.txt',
    ]) assert.equal(guard(root, command, READER), null, command);
});

// 2026-11-18 follow-up to judgement ask-refusal-casing-normalize: 236
// read-only-agent refusals in five days, most of them a reader stepping into
// its own scratch first. A leading `cd <scratch>` and a leading
// `NAME=<scratch path>` resolve where the later targets land, so they may pass;
// anything that leaves scratch is still refused.
test('a read-only agent may cd into its scratch, or name it in a variable, before writing there', () => {
    const root = project({});
    const d = scratch(root);
    for (const command of [
        'cd ' + d + ' && echo x > probe.txt',
        'cd "' + d + '" && echo x > a/probe.txt',
        'mkdir -p ' + d + '; cd ' + d + ' && echo x > probe.txt',
        'mkdir -p ' + d + '/rv && cd ' + d + '/rv && echo x > probe.txt',
        'D=' + d + '/items; mkdir -p $D && echo x > $D/a.txt',
        'D="' + d + '"; echo x > "${D}/a.txt"',
        'cd ' + d + ' && grep -rn x F:/ymlab > hits.txt',
    ]) assert.equal(guard(root, command, READER), null, command);
});

test('a leading cd or variable that leaves scratch, or a second cd, is still refused', () => {
    const root = project({});
    const d = scratch(root);
    for (const command of [
        'cd ' + d + ' && echo x > ../../a.txt',
        'cd ' + d + ' && cd .. && echo x > a.txt',
        'cd ' + d + '/.. && echo x > a.txt',
        'cd ' + d + ' && echo x > /tmp/a.txt',
        'cd ' + root + ' && echo x > a.txt',
        'mkdir -p /tmp/x; cd ' + d + ' && echo x > a.txt',
        'D=' + d + '; D=/tmp; echo x > $D/a.txt',
        'D=/tmp; echo x > $D/a.txt',
        'D=' + d + '; echo x > $E/a.txt',
        'D=' + d + '/$HOME; echo x > $D/a.txt',
        'cd ' + d + ' && node - <<\'EOF\'\nrequire("fs").writeFileSync("/tmp/a","x")\nEOF',
    ]) assert.equal((guard(root, command, READER) || {}).permissionDecision, 'deny', command);
});
