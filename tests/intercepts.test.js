'use strict';

// docs/99-archive/2026-11-11-plan-handover-design.md §1: one line per
// intercepted tool call, one file per UTC day, never changing the decision.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const lib = require('../lib/intercepts.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000001';
const project = () => { const root = tmp('fankeel-intercepts-'); fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true }); return root; };
const row = (over) => Object.assign({ at: '2026-11-11T03:00:00.000Z', session: SID, task: 'task-20261111T131810', agent: '', stage: 'build', hook: 'guard', rule: 'delete', decision: 'ask', digest: 'rm -rf src', mode: 'preanswer' }, over);

test('record appends one line to the UTC day file and read gives it back', () => {
    const root = project();
    assert.equal(lib.record(root, row()), true);
    assert.equal(lib.record(root, row({ at: '2026-11-11T23:59:59.000Z' })), true);
    const file = path.join(lib.dirFor(root), '2026-11-11.jsonl');
    assert.equal(fs.readFileSync(file, 'utf8').trim().split('\n').length, 2);
    assert.equal(lib.read(root, '2026-11-11').length, 2);
    assert.equal(typeof lib.read(root, '2026-11-11')[0].at, 'string');
});

test('no .fankeel: false and nothing created; an unwritable directory: false, no throw', () => {
    const bare = tmp('fankeel-intercepts-bare-');
    assert.equal(lib.record(bare, row()), false);
    assert.equal(fs.existsSync(path.join(bare, '.fankeel')), false);
    const root = project();
    fs.mkdirSync(path.join(root, '.fankeel', 'build'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'build', 'intercepts'), 'a file, not a directory');
    assert.equal(lib.record(root, row()), false);
});

test('a torn line is skipped', () => {
    const root = project();
    lib.record(root, row());
    fs.appendFileSync(path.join(lib.dirFor(root), '2026-11-11.jsonl'), '{"at":"2026-11-11T0\n');
    assert.equal(lib.read(root, '2026-11-11').length, 1);
});

test('summary groups by hook and rule, filters by session and task, newest ten first', () => {
    const root = project();
    for (let i = 0; i < 12; i++) lib.record(root, row({ at: '2026-11-11T03:00:' + String(i).padStart(2, '0') + '.000Z' }));
    lib.record(root, row({ rule: 'push', decision: 'queued' }));
    lib.record(root, row({ session: 'bbbbbbbb-0000-4000-8000-000000000002', task: '' }));
    const all = lib.summary(root, { since: '2026-11-11' });
    assert.equal(all.total, 14);
    const mine = lib.summary(root, { since: '2026-11-11', session: SID });
    assert.equal(mine.total, 13);
    assert.deepEqual(mine.byRule[0], { hook: 'guard', rule: 'delete', n: 12, decisions: { ask: 12 } });
    assert.equal(mine.byRule[1].decisions.queued, 1);
    assert.equal(mine.recent.length, 10);
    assert.ok(Date.parse(mine.recent[0].at) >= Date.parse(mine.recent[9].at));
    // task '' is the rows with no task, not "no filter": only the second session's row.
    assert.equal(lib.summary(root, { since: '2026-11-11', task: '' }).total, 1);
    assert.equal(lib.summary(root, { since: '2026-11-11', task: 'task-20261111T131810' }).total, 13);
});

test('until bounds the last day file; both ends are inclusive and either may be left out', () => {
    const root = project();
    lib.record(root, row({ at: '2026-11-10T23:59:59.000Z' }));
    lib.record(root, row({ at: '2026-11-11T00:00:00.000Z' }));
    lib.record(root, row({ at: '2026-11-12T00:00:00.000Z' }));
    assert.equal(lib.summary(root, { since: '2026-11-10', until: '2026-11-11' }).total, 2);
    assert.equal(lib.summary(root, { since: '2026-11-11', until: '2026-11-11' }).total, 1);
    assert.equal(lib.summary(root, { until: '2026-11-10' }).total, 1);
    assert.equal(lib.summary(root, {}).total, 3);
});

test('summary with no log is empty; an unreadable directory carries error', () => {
    assert.deepEqual(lib.summary(project(), { since: '2026-11-11' }), { total: 0, byRule: [], recent: [], gates: { n: 0, firstTry: 0 } });
    const root = project();
    fs.mkdirSync(path.join(root, '.fankeel', 'build'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'build', 'intercepts'), 'not a directory');
    const out = lib.summary(root, { since: '2026-11-11' });
    assert.equal(out.total, 0);
    assert.equal(typeof out.error, 'string');
    assert.deepEqual(out.gates, { n: 0, firstTry: 0 });
});

// design 2026-11-13 gate-first-try §4: a pass row is not an intercept, and a
// pass with no gate deny since the last pass of its session and stage is a first try.
test('summary leaves pass rows out of total, byRule and recent, and counts first-try stage gates', () => {
    const root = project();
    const at = (s) => '2026-11-11T03:00:' + String(s).padStart(2, '0') + '.000Z';
    const gate = (over) => row(Object.assign({ hook: 'gate', rule: 'gate-pass', decision: 'pass', stage: 'plan', mode: 'present', digest: 'Plan -> Build | fankeel : t' }, over));
    // Written out of time order: summary sorts by `at` before it walks back.
    lib.record(root, gate({ at: at(1) }));
    lib.record(root, gate({ at: at(0), rule: 'gate19-format', decision: 'deny' }));
    lib.record(root, gate({ at: at(2) }));
    lib.record(root, gate({ at: at(3), stage: 'build' }));
    lib.record(root, row({ at: at(4), stage: 'build' }));
    lib.record(root, gate({ at: at(5), stage: 'build' }));
    lib.record(root, gate({ at: at(6), session: 'bbbbbbbb-0000-4000-8000-000000000002' }));
    const s = lib.summary(root, {});
    assert.equal(s.total, 2);
    assert.deepEqual(s.byRule.map((g) => [g.hook, g.rule, g.n]), [['gate', 'gate19-format', 1], ['guard', 'delete', 1]]);
    assert.equal(s.recent.length, 2);
    assert.ok(s.recent.every((r) => r.decision !== 'pass'));
    // at(1) follows the deny at(0): not a first try. at(2) stops at the pass at(1).
    // at(3) and at(5) are build, where only a guard ask came between. at(6) is another session.
    assert.deepEqual(s.gates, { n: 5, firstTry: 4 });
    assert.deepEqual(lib.summary(root, { session: SID }).gates, { n: 4, firstTry: 3 });
});

test('rowOf copies fixed only when it is true', () => {
    const payload = { session_id: SID, tool_input: { questions: [{ question: 'Plan -> Build | fankeel : t' }] } };
    const base = { at: '2026-11-11T03:00:00.000Z', payload, data: null, hook: 'gate', rule: 'gate-pass', decision: 'pass' };
    assert.equal(lib.rowOf(Object.assign({ fixed: true }, base)).fixed, true);
    assert.equal('fixed' in lib.rowOf(Object.assign({ fixed: 'yes' }, base)), false);
    assert.equal('fixed' in lib.rowOf(base), false);
});

// judgement 2026-11-18-ask-refusal-casing-normalize: which field a gate row
// was refused or mended on, so the log answers "was it casing" by itself.
test('rowOf copies fields only as a non-empty list of strings', () => {
    const payload = { session_id: SID, tool_input: { questions: [{ question: 'Plan -> Build | fankeel : t' }] } };
    const base = { at: '2026-11-11T03:00:00.000Z', payload, data: null, hook: 'gate', rule: 'gate19-format', decision: 'deny' };
    assert.deepEqual(lib.rowOf(Object.assign({ fields: ['questions[0].header'] }, base)).fields, ['questions[0].header']);
    assert.equal('fields' in lib.rowOf(Object.assign({ fields: [] }, base)), false);
    assert.equal('fields' in lib.rowOf(Object.assign({ fields: 'questions' }, base)), false);
    assert.equal('fields' in lib.rowOf(base), false);
});

test('summary counts fields per rule, and the fields the hook mended on passes', () => {
    const root = tmp('fankeel-intercepts-fields-');
    fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
    const row = (o) => lib.record(root, Object.assign({ at: '2026-11-11T03:00:00.000Z', session: SID, task: '', agent: '', stage: 'plan', hook: 'gate', rule: 'gate19-format', decision: 'deny', digest: 'd', mode: 'present' }, o));
    row({ fields: ['questions[0].options[1].label', 'questions[0].options[0].description'] });
    row({ fields: ['questions[0].options[0].description'] });
    row({});
    row({ rule: 'gate-pass', decision: 'pass', fixed: true, fields: ['questions[0].header'] });
    const s = lib.summary(root, {});
    const g = s.byRule.find((r) => r.rule === 'gate19-format');
    assert.deepEqual(g.fields, { 'questions[0].options[0].description': 2, 'questions[0].options[1].label': 1 });
    assert.deepEqual(s.gates.fixed, { 'questions[0].header': 1 });
});

test('rowOf: task from started, mode from the record, digest one line of 200', () => {
    const payload = { session_id: SID, agent_type: 'fankeel-reader', tool_input: { command: 'rm -rf src\n' + 'x'.repeat(300) } };
    const data = { started: '2026-09-19T09:30:12.345Z', stage: 'build', active: true, preanswer: { answers: { build: 'Recommended' } } };
    const r = lib.rowOf({ at: '2026-11-11T03:00:00.000Z', payload, data, hook: 'guard', rule: 'delete', decision: 'ask' });
    assert.equal(r.task, 'task-20260919T093012');
    assert.equal(r.mode, 'preanswer');
    assert.equal(r.agent, 'fankeel-reader');
    assert.equal(r.digest.includes('\n'), false);
    assert.equal(r.digest.length, 200);
    assert.equal(lib.rowOf({ at: r.at, payload, data: null, hook: 'guard', decision: 'deny' }).task, '');
    assert.equal(lib.rowOf({ at: r.at, payload, data: null, hook: 'guard', decision: 'deny' }).rule, 'other');
    assert.equal(lib.rowOf({ at: r.at, payload, data: Object.assign({}, data, { handoverAt: '2026-11-11T02:00:00.000Z' }), hook: 'guard', decision: 'ask' }).mode, 'handover');
    assert.equal(lib.rowOf({ at: r.at, payload, data: Object.assign({}, data, { leavingAt: 1 }), hook: 'guard', decision: 'ask' }).mode, 'away');
    assert.equal(lib.rowOf({ at: r.at, payload, data: { started: data.started }, hook: 'guard', decision: 'ask' }).mode, 'present');
    const q = { session_id: SID, tool_input: { questions: [{ question: '進 build？' }] } };
    assert.equal(lib.rowOf({ at: r.at, payload: q, data: null, hook: 'gate', rule: 'x', decision: 'answered' }).digest, '進 build？');
});

test('ruleOf names the refusal from its words', () => {
    assert.equal(lib.ruleOf('fankeel: this is a subagent call (agent_id is set) with the read-only agent_type x'), 'read-only-agent');
    assert.equal(lib.ruleOf('fankeel: build is a controlled stage — this command writes'), 'controlled-stage');
    assert.equal(lib.ruleOf('fankeel: the user has not seen this gate\'s plain explanation.'), 'plain-unprinted');
    assert.equal(lib.ruleOf('fankeel: already awaiting a1 — another await'), 'one-await');
    assert.equal(lib.ruleOf('something new'), 'other');
});

const { spawnSync } = require('node:child_process');
const HOOKS = path.join(__dirname, '..', 'hooks');

function seeded(over) {
    const root = tmp('fankeel-intercepts-hook-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', route: ['plan', 'build', 'verify', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
    }, over)) + '\n');
    return root;
}
function hook(name, root, payload) {
    return spawnSync(process.execPath, [path.join(HOOKS, name + '.js')], {
        cwd: root, encoding: 'utf8', input: JSON.stringify(Object.assign({ session_id: SID, cwd: root }, payload)),
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    });
}
const lines = (root) => {
    try {
        return fs.readdirSync(lib.dirFor(root)).flatMap((n) => fs.readFileSync(path.join(lib.dirFor(root), n), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)));
    } catch (e) { return []; }
};
const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };

test('intercept(): extra.fixed reaches the row; without it the row has no fixed field', () => {
    const probe = tmp('fankeel-intercepts-probe-');
    const script = path.join(probe, 'gate.js');
    fs.writeFileSync(script, 'const { run, intercept } = require(' + JSON.stringify(path.join(__dirname, '..', 'lib', 'hook.js')) + ');\n'
        + 'run((input) => { const p = JSON.parse(input); intercept(\'gate-pass\', \'pass\', { digest: \'Plan -> Build | fankeel : t\', fixed: p.fixed }); });\n');
    const root = seeded({});
    for (const fixed of [true, undefined]) {
        spawnSync(process.execPath, [script], {
            cwd: root, encoding: 'utf8', input: JSON.stringify({ session_id: SID, cwd: root, fixed }),
            env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
        });
    }
    const rows = lines(root);
    assert.deepEqual(rows.map((r) => [r.hook, r.rule, r.decision, r.digest, r.fixed]), [
        ['gate', 'gate-pass', 'pass', 'Plan -> Build | fankeel : t', true],
        ['gate', 'gate-pass', 'pass', 'Plan -> Build | fankeel : t', undefined],
    ]);
    assert.equal('fixed' in rows[1], false);
});

test('guard: rm -rf src while pre-answered writes exactly one row; a command let through writes none', () => {
    const root = seeded(PRE);
    const r = hook('guard', root, { tool_name: 'Bash', tool_input: { command: 'rm -rf src' } });
    assert.equal(r.status, 0);
    assert.match(r.stdout, /"permissionDecision":"ask"/);
    const rows = lines(root);
    assert.equal(rows.length, 1);
    assert.deepEqual([rows[0].hook, rows[0].rule, rows[0].decision, rows[0].mode, rows[0].task], ['guard', 'delete', 'ask', 'preanswer', 'task-20260919T093012']);
    hook('guard', root, { tool_name: 'Bash', tool_input: { command: 'git status' } });
    assert.equal(lines(root).length, 1);
});

test('guard: a log that cannot be written leaves stdout and exit code as they were', () => {
    const plain = seeded(PRE);
    const blocked = seeded(PRE);
    fs.mkdirSync(path.join(blocked, '.fankeel', 'build'), { recursive: true });
    fs.writeFileSync(path.join(blocked, '.fankeel', 'build', 'intercepts'), 'a file');
    const a = hook('guard', plain, { tool_name: 'Bash', tool_input: { command: 'rm -rf src' } });
    const b = hook('guard', blocked, { tool_name: 'Bash', tool_input: { command: 'rm -rf src' } });
    assert.equal(b.stdout, a.stdout);
    assert.equal(b.status, a.status);
});

test('no .fankeel at all: the hook creates nothing', () => {
    const bare = tmp('fankeel-intercepts-none-');
    hook('guard', bare, { tool_name: 'Bash', tool_input: { command: 'rm -rf src' }, agent_id: 'a1', agent_type: 'fankeel-reader' });
    assert.equal(fs.existsSync(path.join(bare, '.fankeel')), false);
});

test('refuse(): a read-only agent writing is one deny row named read-only-agent', () => {
    const root = seeded({});
    hook('guard', root, { tool_name: 'Bash', agent_id: 'a1', agent_type: 'fankeel-reader', tool_input: { command: 'echo x > a.txt' } });
    const rows = lines(root);
    assert.equal(rows.length, 1);
    assert.deepEqual([rows[0].rule, rows[0].decision, rows[0].agent], ['read-only-agent', 'deny', 'fankeel-reader']);
});

test('every row carries the session task, or an empty string with no task', () => {
    const root = seeded(PRE);
    hook('guard', root, { tool_name: 'Bash', tool_input: { command: 'rm -rf src' } });
    assert.equal(lines(root)[0].task, 'task-20260919T093012');
    const none = seeded({ active: false, started: undefined });
    hook('guard', none, { tool_name: 'Bash', agent_id: 'a1', agent_type: 'fankeel-reader', tool_input: { command: 'echo x > a.txt' } });
    assert.equal(lines(none)[0].task, '');
});

test('stop: an open stage refused is one idle-stage row', () => {
    const root = seeded({});
    const transcript = path.join(root, 't.jsonl');
    fs.writeFileSync(transcript, JSON.stringify({ type: 'user', message: { role: 'user', content: 'hi' } }) + '\n');
    const r = hook('stop', root, { hook_event_name: 'Stop', transcript_path: transcript, last_assistant_message: 'done' });
    assert.match(r.stdout, /"decision":"block"/);
    const rows = lines(root).filter((x) => x.hook === 'stop');
    assert.deepEqual(rows.map((x) => [x.rule, x.decision]), [['idle-stage', 'block']]);
});

// No active task: lib/stop.js never refuses one, so the block is the judgement reply's.
test('stop: a block is one row', () => {
    const root = seeded({ active: false });
    const transcript = path.join(root, 't.jsonl');
    const record = 'fankeel — judgement filed: x.md\n\nreply:\njudged: Which?\nmodel: m\nfiled: x.md\n\n選 b。';
    fs.writeFileSync(transcript, [
        JSON.stringify({ type: 'user', message: { role: 'user', content: '/fankeel-ask x' } }),
        JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't', content: record }] } }),
    ].join('\n') + '\n');
    const r = hook('stop', root, { hook_event_name: 'Stop', transcript_path: transcript, last_assistant_message: 'done' });
    assert.match(r.stdout, /"decision":"block"/);
    const rows = lines(root).filter((x) => x.hook === 'stop');
    assert.equal(rows.length, 1);
    assert.deepEqual([rows[0].rule, rows[0].decision], ['judgement-reply', 'block']);
});

// Fix round 1: one test per guard intercept site the tests above do not reach.
const { execFileSync } = require('node:child_process');
const cfgFree = () => ({ configDir: tmp('fankeel-intercepts-cfg-') });
function stagedSensitive(root, mode) {
    const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' });
    git('init', '-q');
    fs.writeFileSync(path.join(root, '.fankeel', '.gitignore'), 'sessions/\nsensitive.txt\nprofile.json\nbuild/\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'sensitive.txt'), 'ACME\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'sensitive.mode': mode }));
    fs.writeFileSync(path.join(root, 'plan.md'), 'ship it to acme\n');
    git('add', 'plan.md');
}
const brief = (rows) => rows.map((x) => [x.hook, x.rule, x.decision, x.mode]);

test('commit: a blocking scan is one sensitive deny row; a pre-answered stop it carries is one row named for the stop', () => {
    const block = seeded(cfgFree());
    stagedSensitive(block, 'block');
    hook('guard', block, { tool_name: 'Bash', tool_input: { command: 'git commit -m x' } });
    assert.deepEqual(brief(lines(block)), [['guard', 'sensitive', 'deny', 'present']]);

    const away = seeded(Object.assign(cfgFree(), PRE, { leavingAt: Date.now() }));
    stagedSensitive(away, 'warn');
    const a = hook('guard', away, { tool_name: 'Bash', tool_input: { command: 'git commit -m x && git push origin main' } });
    assert.match(a.stdout, /"permissionDecision":"deny"/);
    assert.deepEqual(brief(lines(away)), [['guard', 'push', 'queued', 'away']]);

    const here = seeded(Object.assign(cfgFree(), PRE));
    stagedSensitive(here, 'warn');
    hook('guard', here, { tool_name: 'Bash', tool_input: { command: 'git commit -m x && git push origin main' } });
    assert.deepEqual(brief(lines(here)), [['guard', 'push', 'ask', 'preanswer']]);
});

test('profile Edit while pre-answered: queued with leavingAt, ask without, one rules row each', () => {
    const edit = (root) => hook('guard', root, { tool_name: 'Edit', agent_id: 'a1', agent_type: 'general-purpose', tool_input: { file_path: path.join(root, '.fankeel', 'profile.json'), old_string: 'a', new_string: 'b' } });
    const away = seeded(Object.assign(cfgFree(), PRE, { leavingAt: Date.now() }));
    assert.match(edit(away).stdout, /"permissionDecision":"deny"/);
    assert.deepEqual(brief(lines(away)), [['guard', 'rules', 'queued', 'away']]);
    const here = seeded(Object.assign(cfgFree(), PRE));
    assert.match(edit(here).stdout, /"permissionDecision":"ask"/);
    assert.deepEqual(brief(lines(here)), [['guard', 'rules', 'ask', 'preanswer']]);
});

test('collision: an edit onto another live session’s claim is one claim row; an unclaimed edit writes none', () => {
    const root = seeded(cfgFree());
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', 'bbbbbbbb-0000-4000-8000-000000000002.json'), JSON.stringify({
        task: 'other', stage: 'build', active: true, claims: ['x.txt'], started: new Date().toISOString(), updated: new Date().toISOString(),
    }) + '\n');
    // An empty config dir: liveness cannot be measured, so every active claim blocks (lib/live.js).
    const edit = (file) => spawnSync(process.execPath, [path.join(HOOKS, 'guard.js')], {
        cwd: root, encoding: 'utf8',
        input: JSON.stringify({ session_id: SID, cwd: root, agent_id: 'a1', agent_type: 'general-purpose', tool_name: 'Edit', tool_input: { file_path: path.join(root, file) } }),
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-intercepts-live-') }),
    });
    edit('y.txt');
    assert.deepEqual(lines(root), []);
    assert.match(edit('x.txt').stdout, /"permissionDecision":"ask"/);
    const rows = lines(root);
    assert.deepEqual(brief(rows), [['guard', 'claim', 'ask', 'present']]);
    assert.match(rows[0].digest, /^Edit .*x\.txt$/);
});

test('hard stop while away: rm -rf src is one queued row in away mode', () => {
    const root = seeded(Object.assign(cfgFree(), PRE, { leavingAt: Date.now() }));
    const r = hook('guard', root, { tool_name: 'Bash', tool_input: { command: 'rm -rf src' } });
    assert.match(r.stdout, /"permissionDecision":"deny"/);
    assert.deepEqual(brief(lines(root)), [['guard', 'delete', 'queued', 'away']]);
});
