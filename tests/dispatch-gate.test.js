'use strict';
// dispatch-1: eight Agent calls in one response is the default (four until
// 2026-10-19); the ninth and later in the same assistant message are asked of
// the user, with a figure.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { costOf } = require('../lib/prices.js');
const { positionOf, benchPerDispatch, spentSoFar, decide: decideAt, quotaNote, QUOTA_AT } = require('../hooks/dispatch-gate.js');
// Most tests below are about the fifth call of five, so they pin the limit at 4;
// the default itself is pinned by the tests at the end of the file.
const decide = (p, o) => decideAt(p, { limit: 4, ...o });

const HOOK = path.join(__dirname, '..', 'hooks', 'dispatch-gate.js');
const SID = 'aaaaaaaa-0000-4000-8000-000000000001';

// One transcript line per content block: five Agent calls in one response
// are five assistant lines sharing message.id.
const agentLine = (i, mid) => ({ type: 'assistant', message: { id: mid || 'msg_01', model: 'claude-opus-5-5',
    content: [{ type: 'tool_use', id: 'toolu_' + i, name: 'Agent', input: { subagent_type: 'fankeel:fankeel-reader', description: 'read ' + i, prompt: 'p' } }] } });
const resultLine = (i) => ({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'toolu_' + i, content: 'ok' }] } });
const five = [1, 2, 3, 4, 5].map((i) => agentLine(i));

function transcript(dir, entries) {
    const file = path.join(dir, SID + '.jsonl');
    fs.writeFileSync(file, entries.map((e) => JSON.stringify(e)).join('\n') + '\n');
    return file;
}

function evidence(dir, roleUsd, runs) {
    const batch = path.join(dir, 'evidence', '2026-10-09-haiku-bank-drift', 'role-reader-20261009T033513');
    fs.mkdirSync(batch, { recursive: true });
    fs.writeFileSync(path.join(batch, 'summary.json'), JSON.stringify({ arms: [{ role: 'reader', arm: 'haiku', runs, valid: runs, passed: runs, roleUsd, relayUsd: 0 }] }));
    return path.join(dir, 'evidence');
}

const payload = (file, id) => ({ hook_event_name: 'PreToolUse', session_id: SID, transcript_path: file, tool_name: 'Agent', tool_use_id: id,
    tool_input: { subagent_type: 'fankeel:fankeel-reader', model: 'haiku', description: 'read', prompt: 'p' } });

test('positionOf counts the Agent calls sharing message.id, found by the call\'s own id', () => {
    assert.equal(positionOf(five, 'toolu_5'), 5);
    assert.equal(positionOf(five, 'toolu_4'), 4);
    assert.equal(positionOf([agentLine(9, 'msg_00'), resultLine(9)].concat(five), 'toolu_2'), 2);
});

test('positionOf, with the call not on disk yet, is the next block of an open message or the first of a new one', () => {
    assert.equal(positionOf(five.slice(0, 4), 'toolu_new'), 5);
    assert.equal(positionOf(five.slice(0, 4), undefined), 5);
    assert.equal(positionOf(five.slice(0, 4).concat([resultLine(1)]), 'toolu_new'), 1);
    assert.equal(positionOf([], 'toolu_new'), 1);
});

test('the fifth Agent call in one message is asked, with the bench figure when no spend is recorded', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    const root = evidence(dir, 0.05, 5);
    assert.deepEqual(benchPerDispatch(root, 'reader', 'haiku'), { usd: 0.01, batch: 'role-reader-20261009T033513' });
    const out = decide(payload(transcript(dir, five), 'toolu_5'), { data: null, evidenceRoot: root });
    assert.match(out.reason, /Agent call 5 in one response/);
    assert.match(out.reason, /\$0\.050 for these 5 dispatches/);
});

test('a -high or -xhigh variant is priced as its base role', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    const root = evidence(dir, 0.05, 5);
    const file = transcript(dir, five);
    for (const type of ['fankeel:fankeel-reader-high', 'fankeel:fankeel-reader-xhigh']) {
        const p = payload(file, 'toolu_5');
        p.tool_input.subagent_type = type;
        const out = decide(p, { data: null, evidenceRoot: root });
        assert.match(out.reason, /\$0\.0100 each for reader in role-reader-20261009T033513/);
        assert.doesNotMatch(out.reason, /No figure/);
    }
});

test('four Agent calls in one message produce nothing', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    const file = transcript(dir, five.slice(0, 4));
    for (const id of ['toolu_1', 'toolu_4']) assert.equal(decide(payload(file, id), { data: null, evidenceRoot: evidence(dir, 0.05, 5) }), null);
});

test('with spend recorded the figure is the registry spend priced by lib/prices.js', () => {
    const models = { 'claude-sonnet-5-5': { input: 1000000, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 } };
    const data = { spend: { build: { requests: 0, models: {}, subagents: { requests: 3, models } } } };
    const usd = costOf(models).usd;
    assert.equal(spentSoFar(data), usd);
    assert.equal(spentSoFar({}), null);
    const dir = tmp('fankeel-dispatch-gate-');
    const out = decide(payload(transcript(dir, five), 'toolu_5'), { data, evidenceRoot: evidence(dir, 0.05, 5) });
    assert.ok(out.reason.includes('$' + usd.toFixed(2) + ' so far'), out.reason);
});

test('as a hook: the fifth call prints ask with its reason, the fourth prints nothing, both exit 0', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ 'dispatch.inflight': 4 }));
    const fire = (entries, id) => spawnSync(process.execPath, [HOOK], { input: JSON.stringify(payload(transcript(dir, entries), id)), encoding: 'utf8',
        env: { ...process.env, CLAUDE_PROJECT_DIR: dir } });
    const asked = fire(five, 'toolu_5');
    assert.equal(asked.status, 0);
    const h = JSON.parse(asked.stdout).hookSpecificOutput;
    assert.equal(h.hookEventName, 'PreToolUse');
    assert.equal(h.permissionDecision, 'ask');
    assert.match(h.permissionDecisionReason, /Agent call 5/);
    const quiet = fire(five.slice(0, 4), 'toolu_4');
    assert.equal(quiet.status, 0);
    assert.equal(quiet.stdout, '');
});

test('as a hook, the asked call writes one dispatch-inflight intercept row; a quiet one writes none', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ 'dispatch.inflight': 4 }));
    const fire = (entries, id) => spawnSync(process.execPath, [HOOK], { input: JSON.stringify(payload(transcript(dir, entries), id)), encoding: 'utf8',
        env: { ...process.env, CLAUDE_PROJECT_DIR: dir } });
    const rows = () => require('../lib/intercepts.js').summary(dir).recent;
    fire(five.slice(0, 4), 'toolu_4');
    assert.equal(rows().length, 0);
    assert.equal(JSON.parse(fire(five, 'toolu_5').stdout).hookSpecificOutput.permissionDecision, 'ask');
    const r = rows();
    assert.equal(r.length, 1);
    assert.equal(r[0].hook, 'dispatch-gate');
    assert.equal(r[0].rule, 'dispatch-inflight');
    assert.equal(r[0].decision, 'ask');
    assert.equal(r[0].digest, 'fankeel:fankeel-reader read');
});

const withArms = (dir, arms) => {
    const batch = path.join(dir, 'evidence', '2026-10-09-arms', 'role-reader-20261009T033513');
    fs.mkdirSync(batch, { recursive: true });
    fs.writeFileSync(path.join(batch, 'summary.json'), JSON.stringify({ arms }));
    return path.join(dir, 'evidence');
};

test('the bench figure comes from the arm of the dispatch\'s own model, all arms when none matches', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    const root = withArms(dir, [
        { role: 'reader', arm: 'haiku', runs: 5, roleUsd: 0.05 },
        { role: 'reader', arm: 'sonnet', runs: 5, roleUsd: 0.5 },
    ]);
    assert.equal(benchPerDispatch(root, 'reader', 'haiku').usd, 0.01);
    assert.equal(benchPerDispatch(root, 'reader', 'sonnet').usd, 0.1);
    assert.ok(Math.abs(benchPerDispatch(root, 'reader', 'opus').usd - 0.055) < 1e-9);
});

test('a subagent\'s dispatches are counted in its own transcript, not the session\'s', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    const main = transcript(dir, []);
    const own = path.join(dir, SID, 'subagents');
    fs.mkdirSync(own, { recursive: true });
    fs.writeFileSync(path.join(own, 'agent-abc123.jsonl'), five.map((e) => JSON.stringify(e)).join('\n') + '\n');
    const out = decide({ ...payload(main, 'toolu_5'), agent_id: 'abc123' }, { data: null, evidenceRoot: evidence(dir, 0.05, 5) });
    assert.match(out.reason, /Agent call 5/);
    assert.equal(decide(payload(main, 'toolu_5'), { data: null, evidenceRoot: evidence(dir, 0.05, 5) }), null);
});

test('a workflow agent\'s transcript under subagents/workflows/<run>/ is found', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    const main = transcript(dir, []);
    const wf = path.join(dir, SID, 'subagents', 'workflows', 'run1');
    fs.mkdirSync(wf, { recursive: true });
    fs.writeFileSync(path.join(wf, 'agent-def456.jsonl'), five.map((e) => JSON.stringify(e)).join('\n') + '\n');
    const out = decide({ ...payload(main, 'toolu_5'), agent_id: 'def456' }, { data: null, evidenceRoot: evidence(dir, 0.05, 5) });
    assert.match(out.reason, /Agent call 5/);
});

test('a Task call is gated like an Agent call', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    const out = decide({ ...payload(transcript(dir, five), 'toolu_5'), tool_name: 'Task' }, { data: null, evidenceRoot: evidence(dir, 0.05, 5) });
    assert.match(out.reason, /Agent call 5/);
});

test('an unreadable transcript fails open: nothing is asked', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    const file = transcript(dir, five);
    // A file that is there and cannot be opened (locked, no permission): the
    // reader answers null for it, where a missing file answers [].
    const open = fs.openSync;
    fs.openSync = (p, ...rest) => {
        if (p === file) throw Object.assign(new Error('locked'), { code: 'EACCES' });
        return open(p, ...rest);
    };
    try {
        assert.equal(decide(payload(file, 'toolu_5'), { data: null, evidenceRoot: evidence(dir, 0.05, 5) }), null);
    } finally {
        fs.openSync = open;
    }
});

test('as a hook, a transcript that is not there prints nothing and exits 0', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    const r = spawnSync(process.execPath, [HOOK], { input: JSON.stringify(payload(path.join(dir, 'missing.jsonl'), 'toolu_5')), encoding: 'utf8',
        env: { ...process.env, CLAUDE_PROJECT_DIR: dir } });
    assert.equal(r.status, 0);
    assert.equal(r.stdout, '');
});

test('opts.limit moves the line: with 6 the sixth call is quiet and the seventh names dispatch.inflight (6)', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    const seven = [1, 2, 3, 4, 5, 6, 7].map((i) => agentLine(i));
    const file = transcript(dir, seven);
    const opts = { data: null, evidenceRoot: path.join(dir, 'none'), limit: 6 };
    assert.equal(decide(payload(file, 'toolu_6'), opts), null);
    assert.match(decide(payload(file, 'toolu_7'), opts).reason, /dispatch\.inflight \(6\)/);
});

test('as a hook, the limit is the project profile dispatch.inflight; a bad value falls back to 8', () => {
    const run = (value, count, id) => {
        const dir = tmp('fankeel-dispatch-gate-');
        fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
        fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ 'dispatch.inflight': value }));
        const entries = Array.from({ length: count }, (_, i) => agentLine(i + 1));
        const r = spawnSync(process.execPath, [HOOK], { input: JSON.stringify(payload(transcript(dir, entries), 'toolu_' + id)), encoding: 'utf8',
            env: { ...process.env, CLAUDE_PROJECT_DIR: dir } });
        assert.equal(r.status, 0);
        return r.stdout;
    };
    assert.equal(run('6', 6, 6), '');
    assert.match(run('6', 7, 7), /dispatch\.inflight \(6\)/);
    assert.equal(run(6, 6, 6), '');
    assert.match(run(6, 7, 7), /dispatch\.inflight \(6\)/);
    assert.equal(run('x', 8, 8), '');
    assert.match(run('x', 9, 9), /dispatch\.inflight \(8\)/);
});

test('with dispatch.inflight unlimited the limit is the platform cap minus one, so call 25 is asked', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ 'dispatch.inflight': 'unlimited' }));
    const entries = Array.from({ length: 25 }, (_, i) => agentLine(i + 1));
    const r = spawnSync(process.execPath, [HOOK], { input: JSON.stringify(payload(transcript(dir, entries), 'toolu_25')), encoding: 'utf8',
        env: { ...process.env, CLAUDE_PROJECT_DIR: dir } });
    assert.equal(r.status, 0);
    assert.match(r.stdout, /Agent call 25 in one response, past dispatch\.inflight \(19\)/);
    assert.equal(decideAt(payload(transcript(dir, entries), 'toolu_19'), { data: null, evidenceRoot: path.join(dir, 'none'), limit: 19 }), null);
});

test('with neither spend nor a bench report the reason says there is no figure', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    const out = decide(payload(transcript(dir, five), 'toolu_5'), { data: null, evidenceRoot: path.join(dir, 'none') });
    assert.match(out.reason, /No figure: no stage has recorded spend and no bench ran reader/);
});

test('with no limit given the line is dispatch.inflight 8: the eighth call is quiet, the ninth is asked', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    const nine = Array.from({ length: 9 }, (_, i) => agentLine(i + 1));
    const file = transcript(dir, nine);
    const opts = { data: null, evidenceRoot: path.join(dir, 'none') };
    assert.equal(decideAt(payload(file, 'toolu_8'), opts), null);
    assert.match(decideAt(payload(file, 'toolu_9'), opts).reason, /Agent call 9 in one response, past dispatch\.inflight \(8\)/);
});

// Headless `claude -p`: the hook runs before the message's assistant line is
// written, so the transcript tail holds the prompt and no tool_use.
const headless = (dir, extra) => transcript(dir, [{ type: 'user', uuid: 'u1', message: { content: 'go' } }, { type: 'attachment' }, { type: 'api-request' }].concat(extra || []));
const withTmp = (dir, fn) => {
    const keys = ['TMPDIR', 'TEMP', 'TMP'];
    const saved = keys.map((k) => process.env[k]);
    keys.forEach((k) => { process.env[k] = dir; });
    try { return fn(); } finally { keys.forEach((k, i) => { if (saved[i] === undefined) delete process.env[k]; else process.env[k] = saved[i]; }); }
};
const gate = (file, id, sid) => decideAt({ ...payload(file, id), session_id: sid || 'S1' }, { limit: 1, data: null, evidenceRoot: '' });
const CALL2 = /^fankeel: this is Agent call 2 in one response, past dispatch\.inflight \(1\)/;

test('headless, with no assistant line yet, the marker file counts the second call of a response', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    withTmp(path.join(dir, 'm'), () => {
        const file = headless(dir);
        assert.equal(gate(file, 'toolu_a'), null);
        assert.match(gate(file, 'toolu_b').reason, CALL2);
    });
});

test('headless, the same call decided twice is still the same position', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    withTmp(path.join(dir, 'm'), () => {
        const file = headless(dir);
        gate(file, 'toolu_a');
        assert.match(gate(file, 'toolu_b').reason, CALL2);
        assert.match(gate(file, 'toolu_b').reason, CALL2);
        assert.equal(gate(file, 'toolu_a'), null);
    });
});

test('headless, a new user line starts the count again', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    withTmp(path.join(dir, 'm'), () => {
        gate(headless(dir), 'toolu_a');
        assert.match(gate(headless(dir), 'toolu_b').reason, CALL2);
        const next = headless(dir, [{ type: 'user', uuid: 'u2', message: { content: [{ type: 'tool_result', tool_use_id: 'toolu_a', content: 'ok' }] } }]);
        assert.equal(gate(next, 'toolu_c'), null);
    });
});

test('headless, an attachment line between two calls does not reset the count', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    withTmp(path.join(dir, 'm'), () => {
        gate(headless(dir), 'toolu_a');
        const file = headless(dir, [{ type: 'attachment' }, { type: 'api-request' }]);
        assert.match(gate(file, 'toolu_b').reason, CALL2);
    });
});

test('headless, an unwritable marker dir counts every call as the first and does not throw', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    const blocker = path.join(dir, 'file');
    fs.writeFileSync(blocker, 'x');
    withTmp(blocker, () => {
        const file = headless(dir);
        assert.equal(gate(file, 'toolu_a'), null);
        assert.equal(gate(file, 'toolu_b'), null);
    });
});

test('headless, a call decided again before a later one does not take a later place', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    withTmp(path.join(dir, 'm'), () => {
        const file = headless(dir);
        assert.equal(gate(file, 'toolu_a'), null);
        assert.equal(gate(file, 'toolu_a'), null);
        assert.match(gate(file, 'toolu_b').reason, CALL2);
    });
});

test('headless, a subagent of the same session has its own marker: its first call is call 1', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    withTmp(path.join(dir, 'm'), () => {
        const main = headless(dir);
        gate(main, 'toolu_a');
        assert.match(gate(main, 'toolu_b').reason, CALL2);
        const own = path.join(dir, SID, 'subagents');
        fs.mkdirSync(own, { recursive: true });
        fs.writeFileSync(path.join(own, 'agent-sub1.jsonl'), JSON.stringify({ type: 'user', uuid: 'u1', message: { content: 'go' } }) + '\n');
        const sub = { ...payload(main, 'toolu_c'), session_id: 'S1', agent_id: 'sub1' };
        assert.equal(decideAt(sub, { limit: 1, data: null, evidenceRoot: '' }), null);
    });
});

test('headless, a payload without session_id counts every call as the first', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    withTmp(path.join(dir, 'm'), () => {
        const file = headless(dir);
        const bare = (id) => { const p = { ...payload(file, id) }; delete p.session_id; return decideAt(p, { limit: 1, data: null, evidenceRoot: '' }); };
        assert.equal(bare('toolu_a'), null);
        assert.equal(bare('toolu_b'), null);
    });
});

// foreign-model-6: the newest 7-day reading at or over QUOTA_AT gives one
// reminder line, before the inflight return, never a block.
const NOW = Date.parse('2026-11-25T10:00:00Z');
const reading = (pct, resetsInH) => ({ at: NOW / 1000 - 60, pct, resetsAt: NOW / 1000 + resetsInH * 3600 });

test('quotaNote: at or over the threshold names the percent and the reset; under it, or past its reset, is null', () => {
    assert.equal(QUOTA_AT, 80);
    const note = quotaNote(reading(86, 40), NOW);
    assert.match(note, /^fankeel: the 7-day quota is at 86% \(reminder at 80%\), resetting \d{4}-\d{2}-\d{2} \d{2}:\d{2}\./);
    assert.match(note, /nothing is blocked/);
    assert.match(quotaNote(reading(80, 40), NOW), /at 80%/);
    assert.equal(quotaNote(reading(79, 40), NOW), null);
    assert.equal(quotaNote(reading(95, -1), NOW), null);
    assert.equal(quotaNote(null, NOW), null);
    assert.equal(quotaNote({ pct: '90', resetsAt: 1 }, NOW), null);
});

test('within the inflight limit a high reading gives a note once per session and window; a low one gives nothing', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    withTmp(path.join(dir, 'm'), () => {
        const file = transcript(dir, five.slice(0, 1));
        const opts = { data: null, evidenceRoot: '', limit: 4, now: NOW };
        assert.equal(decideAt(payload(file, 'toolu_1'), { ...opts, quota: reading(50, 40) }), null);
        const first = decideAt(payload(file, 'toolu_1'), { ...opts, quota: reading(86, 40) });
        assert.deepEqual(Object.keys(first), ['note']);
        assert.match(first.note, /7-day quota is at 86%/);
        assert.equal(decideAt(payload(file, 'toolu_1'), { ...opts, quota: reading(88, 40) }), null);
        const other = decideAt({ ...payload(file, 'toolu_1'), session_id: 'S2' }, { ...opts, quota: reading(88, 40) });
        assert.match(other.note, /at 88%/);
    });
});

test('the note comes even with no transcript, and rides on the ask past the limit', () => {
    const dir = tmp('fankeel-dispatch-gate-');
    withTmp(path.join(dir, 'm'), () => {
        const none = decideAt({ ...payload('', 'toolu_1'), transcript_path: undefined, session_id: 'S3' },
            { data: null, evidenceRoot: '', now: NOW, quota: reading(90, 40) });
        assert.match(none.note, /at 90%/);
        const past = decideAt({ ...payload(transcript(dir, five), 'toolu_5'), session_id: 'S4' },
            { data: null, evidenceRoot: path.join(dir, 'none'), limit: 4, now: NOW, quota: reading(90, 40) });
        assert.match(past.reason, /Agent call 5/);
        assert.match(past.note, /at 90%/);
    });
});

test('as a hook: a limits row at 86% prints systemMessage and additionalContext with no permission decision; 50% prints nothing', () => {
    const fire = (pct) => {
        const dir = tmp('fankeel-dispatch-gate-');
        const limits = path.join(dir, '.fankeel', 'build', 'limits');
        fs.mkdirSync(limits, { recursive: true });
        const now = Date.now();
        fs.writeFileSync(path.join(limits, SID + '.jsonl'), JSON.stringify({
            at: new Date(now - 60000).toISOString(), seven: pct, sevenResets: new Date(now + 40 * 3600e3).toISOString(),
        }) + '\n');
        const m = path.join(dir, 'm');
        return spawnSync(process.execPath, [HOOK], { input: JSON.stringify(payload(transcript(dir, five.slice(0, 1)), 'toolu_1')), encoding: 'utf8',
            env: { ...process.env, CLAUDE_PROJECT_DIR: dir, TMPDIR: m, TEMP: m, TMP: m } });
    };
    const high = fire(86);
    assert.equal(high.status, 0);
    const out = JSON.parse(high.stdout);
    assert.match(out.systemMessage, /7-day quota is at 86%/);
    assert.equal(out.hookSpecificOutput.hookEventName, 'PreToolUse');
    assert.match(out.hookSpecificOutput.additionalContext, /7-day quota is at 86%/);
    assert.equal(out.hookSpecificOutput.permissionDecision, undefined);
    const low = fire(50);
    assert.equal(low.status, 0);
    assert.equal(low.stdout, '');
});
