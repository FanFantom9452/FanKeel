'use strict';
// land-14's done line: base red A, B and this run red A, B → task.js land
// records the integration and prints A and B; this run red A, C → refused, naming C.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const suite = require('../lib/suite.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

// --claude-dir and CLAUDE_CONFIG_DIR both point into the scratch root, as tests/task-control.test.js does.
function run(dir, args) {
    const cfg = path.join(dir, 'cfg');
    try {
        return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', dir, '--claude-dir', cfg], { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: cfg } }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || ''), code: e.status };
    }
}

function repo() {
    const dir = tmp('fankeel-land-base-');
    const git = (args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
    git(['init', '-q', '-b', 'main']);
    git(['commit', '-q', '--allow-empty', '-m', 'base']);
    const base = git(['rev-parse', 'HEAD']);
    git(['commit', '-q', '--allow-empty', '-m', 'head']);
    const head = git(['rev-parse', 'HEAD']);
    assert.equal(run(dir, ['start', '--session', A, '--task', 'ship it']).code, 0);
    return { dir, base, head };
}

const red = (sha, failed) => ({ sha, at: 'now', command: 'node --test', pass: 10, fail: failed.length, failed, ok: false, ms: 1 });

test('base red A, B and this run red A, B: land records the integration and prints A and B', () => {
    const { dir, base, head } = repo();
    const entry = registry.readSession(dir, A);
    suite.record(dir, entry, red(head, ['A', 'B']));
    suite.recordBaseline(dir, entry, red(base, ['A', 'B']));
    const out = run(dir, ['land', 'keep', '--session', A]);
    assert.equal(out.code, 0, out.out);
    assert.match(out.out, new RegExp('^fankeel — land: keep\\nsuite: red at ' + head.slice(0, 8) + ' as at base ' + base.slice(0, 8) + ' — A; B\\n'));
    assert.equal(registry.readSession(dir, A).land.integration, 'keep');
});

test('base red A, B and this run red A, C: land refuses and names C', () => {
    const { dir, base, head } = repo();
    const entry = registry.readSession(dir, A);
    suite.record(dir, entry, red(head, ['A', 'C']));
    suite.recordBaseline(dir, entry, red(base, ['A', 'B']));
    const out = run(dir, ['land', 'keep', '--session', A]);
    assert.equal(out.code, 1, out.out);
    assert.equal(out.out.trim(), 'suite is red at ' + head.slice(0, 8) + ' (2 fail) — land stops — not red at base ' + base.slice(0, 8) + ': C');
    assert.equal(registry.readSession(dir, A).land, undefined);
});

// Judgement 2026-11-10-agent-write-path-rules, step C: a recorded land
// removes the task's scratch/ and says so; its reports stay.
test('a recorded land removes the task\'s scratch directory and names it', () => {
    const { dir, head } = repo();
    const entry = registry.readSession(dir, A);
    suite.record(dir, entry, { sha: head, at: 'now', command: 'node --test', pass: 10, fail: 0, failed: [], ok: true, ms: 1 });
    const scratch = require('../lib/handoff.js').taskScratch(dir, entry);
    require('node:fs').mkdirSync(scratch, { recursive: true });
    require('node:fs').writeFileSync(path.join(scratch, 'a.txt'), 'x');
    require('node:fs').writeFileSync(path.join(scratch, '..', 'build.md'), 'report');
    const out = run(dir, ['land', 'keep', '--session', A]);
    assert.equal(out.code, 0, out.out);
    assert.ok(out.out.includes('\nscratch: removed ' + scratch + ' (1 files)'), out.out);
    assert.equal(require('node:fs').existsSync(scratch), false);
    assert.equal(require('node:fs').existsSync(path.join(scratch, '..', 'build.md')), true);
});
