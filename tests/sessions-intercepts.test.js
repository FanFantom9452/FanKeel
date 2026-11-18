'use strict';

// docs/99-archive/2026-11-11-plan-handover-design.md §1: the CLI summary
// of the intercept log, the same summary() the station reads.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const lib = require('../lib/intercepts.js');
const { main, interceptsReport } = require('../scripts/sessions.js');

const A = 'aaaaaaaa-0000-4000-8000-000000000001';
const B = 'bbbbbbbb-0000-4000-8000-000000000002';
function project() {
    const root = tmp('fankeel-sessions-intercepts-');
    fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
    const row = (o) => lib.record(root, Object.assign({ at: '2026-11-11T03:00:00.000Z', session: A, task: 'task-20261111T131810', agent: '', stage: 'build', hook: 'guard', rule: 'delete', decision: 'ask', digest: 'rm -rf src', mode: 'preanswer' }, o));
    row({}); row({ decision: 'queued' }); row({ hook: 'gate', rule: 'plain-unprinted', decision: 'deny', session: B, task: '' });
    return root;
}

test('one line per hook and rule, then the total', async () => {
    const root = project();
    const out = await main(['--intercepts', '--root', root, '--since', '2026-11-11']);
    assert.deepEqual(out.split('\n'), ['guard  delete  2  ask=1,queued=1', 'gate  plain-unprinted  1  deny=1', 'total 3']);
});

test('a rule whose rows name fields prints them under it, and mended fields under the gate rate', () => {
    const root = project();
    const row = (o) => lib.record(root, Object.assign({ at: '2026-11-11T04:00:00.000Z', session: B, task: '', agent: '', stage: 'plan', hook: 'gate', rule: 'gate19-format', decision: 'deny', digest: 'd', mode: 'present' }, o));
    row({ fields: ['questions[0].options[0].description'] });
    row({ rule: 'gate-pass', decision: 'pass', fixed: true, fields: ['questions[0].options[0].label'] });
    const lines = interceptsReport(root, {}).split('\n');
    const at = lines.indexOf('gate  gate19-format  1  deny=1');
    assert.ok(at >= 0, lines.join('\n'));
    assert.equal(lines[at + 1], '    questions[0].options[0].description 1');
    assert.equal(lines[lines.length - 1], '    mended: questions[0].options[0].label 1');
});

test('the total equals the line count of the day file', async () => {
    const root = project();
    const text = fs.readFileSync(path.join(lib.dirFor(root), '2026-11-11.jsonl'), 'utf8');
    const out = await main(['--intercepts', '--root', root]);
    assert.equal(out.split('\n').pop(), 'total ' + text.trim().split('\n').length);
});

test('--session and --task narrow it', () => {
    const root = project();
    assert.equal(interceptsReport(root, { session: A }).split('\n').pop(), 'total 2');
    assert.equal(interceptsReport(root, { task: 'task-20261111T131810' }).split('\n').pop(), 'total 2');
    assert.equal(interceptsReport(root, { task: '' }).split('\n').pop(), 'total 1');
});

test('--until is inclusive; a day before the log is empty', async () => {
    const root = project();
    assert.equal((await main(['--intercepts', '--root', root, '--until', '2026-11-11'])).split('\n').pop(), 'total 3');
    assert.equal(await main(['--intercepts', '--root', root, '--until', '2026-11-10']), '沒有攔截');
});

test('empty prints one line; unreadable says so', async () => {
    const empty = tmp('fankeel-sessions-intercepts-empty-');
    fs.mkdirSync(path.join(empty, '.fankeel'), { recursive: true });
    assert.equal(await main(['--intercepts', '--root', empty]), '沒有攔截');
    fs.mkdirSync(path.join(empty, '.fankeel', 'build'), { recursive: true });
    fs.writeFileSync(path.join(empty, '.fankeel', 'build', 'intercepts'), 'x');
    assert.match(await main(['--intercepts', '--root', empty]), /^攔截日誌讀不到：/);
});

// Log files are named YYYY-MM-DD and summary() compares the flag as a string,
// so a timestamp or 11/11/2026 passed Date.parse and silently printed 沒有攔截.
test('--since and --until take only YYYY-MM-DD with --intercepts', async () => {
    const root = project();
    for (const bad of ['2026-11-11T05:00', '11/11/2026']) {
        await assert.rejects(main(['--intercepts', '--root', root, '--since', bad]), /--since takes a date, YYYY-MM-DD/);
        await assert.rejects(main(['--intercepts', '--root', root, '--until', bad]), /--until takes a date, YYYY-MM-DD/);
    }
});

// strict:false parses a trailing --session or --task as true, which matched no row.
test('--session or --task with no value is refused', async () => {
    const root = project();
    await assert.rejects(main(['--intercepts', '--root', root, '--session']), /--session takes a session id/);
    await assert.rejects(main(['--intercepts', '--root', root, '--task']), /--task takes a task id/);
});

test('the header comment documents --intercepts', () => {
    const head = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'sessions.js'), 'utf8').split('\n').slice(0, 15).join('\n');
    assert.match(head, /--intercepts \[--since --until --session --task --root\]/);
});

// design 2026-11-13 gate-first-try §4: the pass rows a stage gate leaves.
function gated() {
    const root = tmp('fankeel-sessions-intercepts-gates-');
    fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
    const row = (o) => lib.record(root, Object.assign({ at: '2026-11-11T03:00:00.000Z', session: A, task: 'task-20261111T131810', agent: '', stage: 'plan', hook: 'gate', rule: 'gate-pass', decision: 'pass', digest: 'Plan -> Build | fankeel : t', mode: 'present' }, o));
    return { root, row };
}

test('stage gates and first try follow the total; pass rows are not in it', async () => {
    const { root, row } = gated();
    row({ at: '2026-11-11T03:00:00.000Z', rule: 'gate19-format', decision: 'deny' });
    row({ at: '2026-11-11T03:00:01.000Z' });
    row({ at: '2026-11-11T03:00:02.000Z', stage: 'build' });
    row({ at: '2026-11-11T03:00:03.000Z', stage: 'build', hook: 'guard', rule: 'delete', decision: 'ask' });
    row({ at: '2026-11-11T03:00:04.000Z', stage: 'build' });
    row({ at: '2026-11-11T03:00:05.000Z', session: B });
    const out = await main(['--intercepts', '--root', root]);
    assert.deepEqual(out.split('\n'), ['gate  gate19-format  1  deny=1', 'guard  delete  1  ask=1', 'total 2', 'stage gates 4, first try 3 (75%)']);
});

test('only pass rows: the gate line alone, not 沒有攔截', async () => {
    const { root, row } = gated();
    row({});
    assert.equal(await main(['--intercepts', '--root', root]), 'stage gates 1, first try 1 (100%)');
    assert.equal(interceptsReport(root, { session: B }), '沒有攔截');
});
