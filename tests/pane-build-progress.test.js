'use strict';
// pane-38 (handoff-sweep design R19): the ledger keeps when each task went out and came back, and the Pane draws it —
// the tasks tab gives every task its minutes, with no subagent behind any task; the overview's build row is unchanged
// and only guarded here. The overview row itself is hooks/pane-svg.ts stepsOf; planOf's 0/N before a ledger is design §5's.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

// `workflow` and `brief` read the profile; pinned to an empty config directory.
process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-pane-build-progress-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;

const SCRIPT = path.join(__dirname, '..', 'scripts', 'ledger.js');
const PLAN = 'docs/plans/2026-11-29-demo.md';
const TIME = /^Time: Task (\d+) (start|end) (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z)$/;

const task = (n, file) => ['## Task ' + n + ': task ' + n, '', '**Files:**', '- Modify: `' + file + '`', '',
    '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '', '**Dispatch:** implementer, sonnet', ''].join('\n');
const PLAN_TEXT = ['# P', '', '**Goal:** g.', '**Spec:** d.md', '', '## Global Constraints', '', '- none', '',
    task(1, 'lib/a.js'), task(2, 'lib/b.js'), task(3, 'lib/c.js')].join('\n');

function project() {
    const dir = tmp('fankeel-pane-build-progress-');
    execFileSync('git', ['init', '-q'], { cwd: dir, stdio: 'ignore' });
    fs.mkdirSync(path.join(dir, 'docs', 'plans'), { recursive: true });
    fs.writeFileSync(path.join(dir, PLAN), PLAN_TEXT);
    return dir;
}
const ledger = (dir, ...args) => execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', PLAN, ...args], { cwd: dir, encoding: 'utf8' });
const progressFile = (dir) => path.join(dir, '.fankeel', 'build', '2026-11-29-demo', 'progress.md');
const times = (text) => text.split(/\r?\n/).map((l) => TIME.exec(l)).filter(Boolean).map((m) => [Number(m[1]), m[2]]);

test('brief writes a task\'s start once, complete its end after the completion line; a brief before init writes no ledger', () => {
    const dir = project();
    ledger(dir, 'brief', '1');
    assert.equal(fs.existsSync(progressFile(dir)), false, 'no ledger before init');
    ledger(dir, 'init');
    ledger(dir, 'scan');
    ledger(dir, 'brief', '1');
    ledger(dir, 'brief', '1');
    ledger(dir, 'brief', '2');
    ledger(dir, 'complete', '1', 'one landed');
    ledger(dir, 'brief', '1');
    ledger(dir, 'scan'); // a re-scan replaces the groups block and must stop at the Time: lines
    const text = fs.readFileSync(progressFile(dir), 'utf8');
    assert.deepEqual(times(text), [[1, 'start'], [2, 'start'], [1, 'end']]);
    const all = text.split(/\r?\n/);
    const done = all.findIndex((l) => /^Task 1: complete — one landed/.test(l));
    const end = all.findIndex((l) => /^Time: Task 1 end /.test(l));
    assert.ok(done >= 0 && end === done + 1, 'the end line follows its completion line');
    const at = (n, edge) => Date.parse(TIME.exec(all.find((l) => l.startsWith('Time: Task ' + n + ' ' + edge)))[3]);
    assert.ok(at(1, 'start') <= at(1, 'end'));
    assert.match(ledger(dir, 'show'), /done 1 of 3/);
});

test('a brief into a ledger path that cannot be read fails instead of passing as no ledger', () => {
    const dir = project();
    fs.mkdirSync(progressFile(dir), { recursive: true });
    assert.throws(() => ledger(dir, 'brief', '1'));
});
