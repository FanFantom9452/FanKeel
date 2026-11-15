'use strict';

// away-12: while the user is away on purpose — the plan-gate handover or
// `task.js away`, with this task's pre-answers — nothing waits on a person.
// lib/guard.js awayInForce says when; awayVerdict turns a collision ask into a
// queued deny; hooks/gate.js answers or refuses every question it can.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const lib = require('../lib/intercepts.js');
const { awayInForce, awayVerdict, HANDOVER_PREFIX, QUEUE_PREFIX } = require('../lib/guard.js');
const PLAIN = require('./plain-fixture.js');

const SID = 'aaaaaaaa-0000-4000-8000-0000000000e1';
const TICKS = '`'.repeat(3);
const AT = '2026-11-13T03:00:00.000Z';
const PRE = { answers: { build: 'Recommended', verify: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 };
const HANDED = { handoverAt: AT, preanswer: PRE };

function seed(over) {
    const root = tmp('fankeel-away-stops-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', route: ['plan', 'build', 'verify', 'land'], active: true,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, over)) + '\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey' }));
    return root;
}
const entry = (root) => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), 'utf8'));
function ask(root, questions) {
    const out = execFileSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'gate.js')], {
        input: JSON.stringify({ session_id: SID, cwd: root, tool_name: 'AskUserQuestion', tool_input: { questions } }),
        encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }).trim();
    return out ? JSON.parse(out) : {};
}
const q = (labels) => [{ question: '用哪個 port？', header: 'port', multiSelect: false, options: labels.map((label) => ({ label, description: 'd' })) }];
const today = () => new Date().toISOString().slice(0, 10);

test('awayInForce: a pre-answer plus a handover or leavingAt, nothing less', () => {
    assert.equal(awayInForce({ preanswer: PRE, handoverAt: AT }), true);
    assert.equal(awayInForce({ preanswer: PRE, leavingAt: 1 }), true);
    assert.equal(awayInForce({ preanswer: PRE }), false);
    assert.equal(awayInForce({ leavingAt: 1 }), false, '要離開 alone is held by hooks/gate.js, not answered');
    assert.equal(awayInForce({ handoverAt: AT }), false);
    assert.equal(awayInForce(null), false);
});

test('awayVerdict: a collision ask becomes a queued deny while away; anything else is unchanged', () => {
    const asked = { decision: 'ask', reason: 'fankeel: src/a.js is claimed by another session.' };
    const handed = awayVerdict({ preanswer: PRE, handoverAt: AT }, asked);
    assert.equal(handed.decision, 'deny');
    assert.equal(handed.queued, true);
    assert.ok(handed.reason.startsWith(HANDOVER_PREFIX), handed.reason);
    assert.ok(handed.reason.includes(asked.reason), 'the neighbour decide() named stays in the reason');
    assert.ok(awayVerdict({ preanswer: PRE, leavingAt: 1 }, asked).reason.startsWith(QUEUE_PREFIX));
    assert.equal(awayVerdict({ preanswer: PRE }, asked), asked);
    const deny = { decision: 'deny', reason: 'r' };
    assert.equal(awayVerdict({ preanswer: PRE, leavingAt: 1 }, deny), deny);
    assert.equal(awayVerdict({ preanswer: PRE, leavingAt: 1 }, null), null);
});

test('after the handover a question with no (Recommended) mark is refused, not left waiting', () => {
    const root = seed(HANDED);
    const out = ask(root, q(['3000', '8080'])).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'deny');
    assert.match(out.permissionDecisionReason, /the user is away \(the plan-gate handover\), so this question is not asked/);
    assert.match(out.permissionDecisionReason, /note "later: /);
    const rows = lib.read(root, today());
    assert.deepEqual([rows[0].hook, rows[0].rule, rows[0].decision, rows[0].mode], ['gate', 'away-unanswered', 'deny', 'handover']);
});

test('under task.js away an in-stage question takes its (Recommended) option instead of being held', () => {
    const root = seed({ leavingAt: Date.now() - 1000, preanswer: PRE });
    const out = ask(root, q(['3000 (Recommended)', '8080'])).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'allow');
    assert.deepEqual(out.updatedInput.answers, { '用哪個 port？': '3000 (Recommended)' });
    assert.match(out.permissionDecisionReason, /^fankeel: answered while the user is away \(task\.js away\): /);
    assert.equal(entry(root).awayAt, undefined, 'nothing was held, so nothing compacts or asks again');
});

test('after the handover a stage gate its report cannot pre-answer is refused, naming the report', () => {
    const root = seed(Object.assign({ stage: 'verify' }, HANDED));
    const gate = [{ question: 'Verify -> Land | fankeel : t　驗過了，進 land？', header: 'Verify→Land', multiSelect: false, options: [
        { label: 'Go to Land', description: 'a' }, { label: 'Stay in Verify', description: 'b' }, { label: '暫停', description: 'c' }] }];
    const file = path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'verify.md');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, '# verify\n\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: gate, next: 'n' }) + '\n' + TICKS + '\n');
    const out = ask(root, gate).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'deny');
    assert.match(out.permissionDecisionReason, /`json gate` block in .*verify\.md/);
});

test('docs/90-agent/reference/away-stops.md: the 2026-11-16 dispositions — listed deletes, the handover stop hook, stuck, StopFailure', () => {
    const text = fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'away-stops.md'), 'utf8').replace(/\r\n/g, '\n');
    const front = /^---\nstatus: current\nlast_verified: (\d{4}-\d{2}-\d{2})\n/.exec(text);
    assert.ok(front, 'frontmatter stays status: current');
    assert.ok(front[1] >= '2026-11-16', 'last_verified ' + front[1]);
    const rows = text.split('\n').filter((l) => /^\| (hook|gate|ask) \|/.test(l)).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
    const row = (name) => {
        const hit = rows.filter((r) => r[1].startsWith('`' + name + '`'));
        assert.equal(hit.length, 1, name + ' has one row');
        return hit[0];
    };
    const del = row('delete');
    assert.match(del[4], /清單上的路徑放行/);
    assert.match(del[4], /其餘.*排隊/);
    assert.match(del[4], /preanswer\.deletes/);
    assert.match(del[4], /`Delete:`/);
    const idle = row('idle-stage');
    assert.match(idle[4], /交棒中/);
    assert.match(idle[4], /stop_hook_active/);
    assert.match(idle[4], /第 3 次/);
    const stuck = row('stuck');
    assert.equal(stuck[0], 'hook');
    assert.match(stuck[4], /task\.js stuck/);
    assert.match(stuck[4], /收工清單/);
    const failure = row('StopFailure');
    assert.equal(failure[0], 'hook');
    assert.match(failure[4], /hooks\/stop-failure\.js/);
    assert.match(failure[4], /不叫醒/);
    for (const r of [stuck, failure]) {
        assert.match(r[2], /^(\d+|—)$/, r[1] + ' 全部');
        assert.match(r[3], /^(\d+|—)$/, r[1] + ' 交棒/away');
    }
});
