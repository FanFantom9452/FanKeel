'use strict';

// entry-9: /fankeel-ask in a session with no task opens an `ask` entry, so the
// Pane has an entry to open on and judge.js record has one to file against,
// and the controlled-stage guard never holds for it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const { ASK, CLASSES, FULL_ROUTE, controlling, positionIn } = require('../lib/stages.js');
const tmp = require('./tmp.js');

const JUDGE = path.join(__dirname, '..', 'scripts', 'judge.js');
const GUARD = path.join(__dirname, '..', 'hooks', 'guard.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

function judge(root, args, input) {
    try {
        return { out: execFileSync(process.execPath, [JUDGE, ...args, '--root', root], { encoding: 'utf8', input, env: { ...process.env, CLAUDE_CONFIG_DIR: tmp('fankeel-ask-cfg-') } }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || ''), code: e.status };
    }
}

function guard(root, payload) {
    const env = { ...process.env, CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-ask-cfg-') };
    return execFileSync(process.execPath, [GUARD], { input: JSON.stringify(payload), encoding: 'utf8', env });
}

function agentsAll(root) {
    fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'all' }));
}

test('ASK names one stage and one class, and neither is a stage CLASSES or a route knows', () => {
    assert.equal(ASK.stage, 'ask');
    assert.equal(ASK.class, 'ask');
    assert.ok(ASK.means.length > 30);
    assert.equal(CLASSES.ask, undefined);
    assert.equal(FULL_ROUTE.includes('ask'), false);
    assert.equal(positionIn(undefined, ASK.stage), null);
    assert.equal(controlling(ASK.stage, { 'stage.agents': FULL_ROUTE.slice() }), false);
});

test('open with no entry writes the ask entry and says so', () => {
    const root = tmp('fankeel-ask-');
    const r = judge(root, ['open', '--session', A]);
    assert.equal(r.code, 0, r.out);
    assert.equal(r.out.trim(), 'judge.js: opened ask entry for aaaaaaaa');
    const e = registry.readSession(root, A);
    assert.equal(e.active, true);
    assert.equal(e.stage, 'ask');
    assert.equal(e.class, 'ask');
    assert.equal(e.task, '');
    assert.ok(Date.parse(e.started) > 0);
    assert.equal(e.updated, e.started);
});

test('open over an init entry with no task replaces it, as task.js start does', () => {
    const root = tmp('fankeel-ask-');
    const stamp = new Date().toISOString();
    registry.replace(root, A, { stage: 'init', active: true, started: stamp, updated: stamp });
    const r = judge(root, ['open', '--session', A]);
    assert.equal(r.code, 0, r.out);
    assert.equal(registry.readSession(root, A).stage, 'ask');
});

test('open beside an active task touches nothing', () => {
    const root = tmp('fankeel-ask-');
    const stamp = new Date().toISOString();
    registry.replace(root, A, { task: 'pick a colour', stage: 'design', route: ['survey', 'design'], active: true, started: stamp, updated: stamp });
    const file = path.join(root, '.fankeel', 'sessions', A + '.json');
    const before = fs.readFileSync(file);
    const r = judge(root, ['open', '--session', A]);
    assert.equal(r.code, 0, r.out);
    assert.equal(r.out.trim(), 'judge.js: pick a colour is active — nothing opened');
    assert.deepEqual(fs.readFileSync(file), before);
});

test('a second open in the same session leaves the ask entry as it was', () => {
    const root = tmp('fankeel-ask-');
    judge(root, ['open', '--session', A]);
    const r = judge(root, ['open', '--session', A]);
    assert.equal(r.code, 0, r.out);
    assert.equal(r.out.trim(), 'judge.js: ask is active — nothing opened');
});

test('open with no --session exits 1 and writes nothing', () => {
    const root = tmp('fankeel-ask-');
    assert.equal(judge(root, ['open']).code, 1);
    assert.equal(fs.existsSync(path.join(root, '.fankeel', 'sessions')), false);
});

test('record files against an ask entry, with stage ask and an empty task', () => {
    const root = tmp('fankeel-ask-');
    judge(root, ['open', '--session', A]);
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n');
    fs.writeFileSync(path.join(root, 'brief.md'), '# Which ramp?\n\noptions: a, b\n');
    fs.writeFileSync(path.join(root, 'answer.md'), 'pick: b\nwhy: fewer stops\n');
    const r = judge(root, ['record', '--session', A, '--brief', path.join(root, 'brief.md'), '--answer', path.join(root, 'answer.md'), '--slug', 'ramp']);
    assert.equal(r.code, 0, r.out);
    const dir = path.join(root, 'docs', 'judgements');
    const text = fs.readFileSync(path.join(dir, fs.readdirSync(dir).find((f) => f.endsWith('-ramp.md'))), 'utf8');
    assert.ok(text.includes('stage: ask'));
    assert.ok(text.includes('task: ""'));
});

test('the controlled-stage guard lets a write and a commit through on an ask entry, with every stage handed off', () => {
    const root = tmp('fankeel-ask-');
    judge(root, ['open', '--session', A]);
    agentsAll(root);
    for (const command of ['sed -i s/a/b/ x.js', 'git commit -m "docs: x"']) {
        const out = guard(root, { session_id: A, cwd: root, tool_name: 'Bash', tool_input: { command } });
        assert.ok(!out.includes('controlled stage'), command + ': ' + out);
    }
    const edit = guard(root, { session_id: A, cwd: root, tool_name: 'Write', tool_input: { file_path: path.join(root, 'notes.md'), content: 'x' } });
    assert.ok(!edit.includes('controlled stage'), edit);
});

test('the same guard does hold a build entry, so the test above can tell', () => {
    const root = tmp('fankeel-ask-');
    const stamp = new Date().toISOString();
    registry.replace(root, A, { task: 't', stage: 'build', active: true, started: stamp, updated: stamp });
    agentsAll(root);
    const out = guard(root, { session_id: A, cwd: root, tool_name: 'Bash', tool_input: { command: 'sed -i s/a/b/ x.js' } });
    assert.ok(out.includes('build is a controlled stage'), out);
});

test('/fankeel-ask opens the entry in step 1 and no longer says a missing task is refused', () => {
    const skill = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-ask', 'SKILL.md'), 'utf8');
    assert.match(skill, /^1\. \*\*Run `node <plugin>\/scripts\/judge\.js open --session <id>`, then write the brief\*\*/m);
    assert.match(skill, /^\| An `ask` entry with no task on it \| Step 1 opened it so the Pane opens and record files; a later task takes it over\. \|$/m);
    assert.doesNotMatch(skill, /refuses to file against a session with no active entry/);
});
