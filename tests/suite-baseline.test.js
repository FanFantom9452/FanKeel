'use strict';
// land-14: a red run whose every failing test was red at the base too lets
// land through; one red name the base did not have still stops it, by name.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const suite = require('../lib/suite.js');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');

// suite-11: main() takes the machine lock; a scratch one keeps this file off the real one.
process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;

const DATA = { task: 't', stage: 'land', active: true, started: '2026-11-07T03:26:23.000Z' };
const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();

// Two commits, base then head; package.json runs node --test.
function repo() {
    const dir = tmp('fankeel-suite-base-');
    git(dir, ['init', '-q']);
    fs.mkdirSync(path.join(dir, '.fankeel'));
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test' } }));
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'base']);
    const base = git(dir, ['rev-parse', 'HEAD']);
    fs.writeFileSync(path.join(dir, 'a.js'), 'module.exports = 1;\n');
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'head']);
    return { dir, base, head: git(dir, ['rev-parse', 'HEAD']) };
}

const run = (sha, failed, extra = {}) => ({ sha, at: 'now', command: 'node --test', pass: 10, fail: failed.length, failed, ok: failed.length === 0, ms: 1, ...extra });

test('red A, B here and A, B at the base: blocker lets land through, and againstBase names both as inherited', () => {
    const { dir, base, head } = repo();
    suite.record(dir, DATA, run(head, ['A', 'B']));
    suite.recordBaseline(dir, DATA, run(base, ['A', 'B']));
    assert.equal(suite.blocker(dir, DATA, dir), null);
    assert.deepEqual(suite.againstBase(suite.readRecord(dir, DATA), dir), { base, inherited: ['A', 'B'], fresh: [] });
});

test('red A, C here against A, B at the base: land stops and names C', () => {
    const { dir, base, head } = repo();
    suite.record(dir, DATA, run(head, ['A', 'C']));
    suite.recordBaseline(dir, DATA, run(base, ['A', 'B']));
    assert.equal(suite.blocker(dir, DATA, dir), 'suite is red at ' + head.slice(0, 8) + ' (2 fail) — land stops — not red at base ' + base.slice(0, 8) + ': C');
});

test('with no baseline a red record stops land with the line it always had', () => {
    const { dir, head } = repo();
    suite.record(dir, DATA, run(head, ['A', 'B']));
    assert.equal(suite.blocker(dir, DATA, dir), 'suite is red at ' + head.slice(0, 8) + ' (2 fail) — land stops');
});

test('a baseline is not used where the command differs, the base is not an ancestor, the run is a tier, or the names do not add up to fail', () => {
    const { dir, base, head } = repo();
    const cases = [
        [run(head, ['A']), { ...run(base, ['A']), command: 'node --test x' }],
        [run(base, ['A']), run(head, ['A'])],
        [run(head, ['A'], { tier: 'daily' }), run(base, ['A'])],
        [run(head, ['A'], { fail: 2 }), run(base, ['A'])],
    ];
    for (const [r, b] of cases) {
        const rec = { ...r, baseline: b };
        assert.equal(suite.againstBase(rec, dir), null, JSON.stringify(rec));
    }
});

test('a later run keeps the baseline out of runs, and a baseline with no run yet reads as no record', () => {
    const { dir, base, head } = repo();
    suite.recordBaseline(dir, DATA, { ...run(base, ['A']), stdout: 'tap' });
    assert.equal(suite.blocker(dir, DATA, dir), 'no suite record — run `node scripts/suite.js --session <id>` first');
    suite.record(dir, DATA, run(head, ['A']));
    suite.record(dir, DATA, { ...run(head, ['A']), baseline: { sha: 'leak' } });
    const rec = suite.readRecord(dir, DATA);
    assert.deepEqual(rec.baseline, { sha: base, at: 'now', command: 'node --test', pass: 10, fail: 1, failed: ['A'], ok: false, ms: 1 });
    assert.equal(rec.runs.length, 2);
    assert.equal(rec.runs[1].baseline, undefined);
});

test('a base run that went green only on its retry keeps no names to inherit', () => {
    const { dir, base } = repo();
    suite.recordBaseline(dir, DATA, { ...run(base, ['flaky']), ok: true, retried: ['flaky'], retriedFile: 'a.test.js' });
    assert.deepEqual(suite.readRecord(dir, DATA).baseline.failed, []);
});

// suite-11: a test that skips without ui/node_modules — as tests/station-v2-ui.test.js:13
// skips without station-ui/node_modules — and is red where it runs.
const UI_ID = 'abcdef0111';
const UI_DATA = { task: 't', stage: 'build', active: true, started: '2026-11-07T03:26:23.000Z' };
const UI_TEST = "const fs = require('node:fs');\nconst path = require('node:path');\n"
    + "require('node:test')('ui', { skip: !fs.existsSync(path.join(__dirname, 'ui', 'node_modules', 'marker', 'index.js')) && 'ui/node_modules is not installed' }, () => { throw new Error('red at main too'); });\n";
const MARKER = (dir) => path.join(dir, 'ui', 'node_modules', 'marker', 'index.js');

function uiRepo() {
    const dir = tmp('fankeel-suite-ui-');
    git(dir, ['init', '-q']);
    fs.mkdirSync(path.join(dir, '.fankeel'));
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
    fs.writeFileSync(path.join(dir, '.gitignore'), 'node_modules/\nnode_modules\n');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test --test-concurrency=1' } }));
    fs.mkdirSync(path.join(dir, 'ui'));
    fs.writeFileSync(path.join(dir, 'ui', 'package.json'), JSON.stringify({ name: 'ui' }));
    fs.writeFileSync(path.join(dir, 'ui.test.js'), UI_TEST);
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'base']);
    const base = git(dir, ['rev-parse', 'HEAD']);
    fs.mkdirSync(path.dirname(MARKER(dir)), { recursive: true });
    fs.writeFileSync(MARKER(dir), 'module.exports = 1;\n');
    fs.writeFileSync(path.join(dir, 'c.js'), 'module.exports = 1;\n');
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'head']);
    registry.writeSession(dir, UI_ID, UI_DATA);
    return { dir, base, head: git(dir, ['rev-parse', 'HEAD']) };
}

test('suite-11: linkModules links only beside a package.json the checkout holds, and unlinkModules leaves the packages whole', () => {
    const { linkModules, unlinkModules } = require('../scripts/suite.js');
    const tree = tmp('fankeel-links-tree-');
    const dir = tmp('fankeel-links-dir-');
    for (const sub of ['', 'ui', 'other']) {
        fs.mkdirSync(path.join(tree, sub, 'node_modules', 'm'), { recursive: true });
        fs.writeFileSync(path.join(tree, sub, 'node_modules', 'm', 'index.js'), '1');
    }
    fs.writeFileSync(path.join(dir, 'package.json'), '{}');
    fs.mkdirSync(path.join(dir, 'ui'));
    fs.writeFileSync(path.join(dir, 'ui', 'package.json'), '{}');
    fs.mkdirSync(path.join(dir, 'other'));
    const links = linkModules(tree, dir);
    assert.deepEqual(links.map((l) => path.relative(dir, l)).sort(), ['node_modules', path.join('ui', 'node_modules')].sort());
    assert.ok(fs.existsSync(path.join(dir, 'ui', 'node_modules', 'm', 'index.js')));
    assert.equal(fs.existsSync(path.join(dir, 'other', 'node_modules')), false);
    assert.deepEqual(unlinkModules(links), []);
    assert.equal(fs.existsSync(path.join(dir, 'ui', 'node_modules')), false);
    assert.ok(fs.existsSync(path.join(tree, 'ui', 'node_modules', 'm', 'index.js')));
    assert.ok(fs.existsSync(path.join(tree, 'node_modules', 'm', 'index.js')));
});

test('suite-11: linkModules says on stderr when it cannot read the checkout directory', () => {
    const { linkModules } = require('../scripts/suite.js');
    const gone = path.join(tmp('fankeel-links-gone-'), 'missing');
    const orig = process.stderr.write;
    let out = '';
    process.stderr.write = (c) => { out += c; return true; };
    let links;
    try { links = linkModules(tmp('fankeel-links-tree-'), gone); } finally { process.stderr.write = orig; }
    assert.deepEqual(links, []);
    assert.match(out, /could not read .*missing/);
});

test('suite-11: with ui/node_modules installed here, the base runs the ui test red, --check stands on it, and the packages survive both clean checkouts @slow', () => {
    const { main } = require('../scripts/suite.js');
    const { dir, base, head } = uiRepo();
    const b = main(['--session', UI_ID, '--root', dir, '--baseline', base]);
    assert.equal(b.ok, true, b.text);
    assert.match(b.text, / — red at base: ui — in /);
    assert.ok(fs.existsSync(MARKER(dir)), 'the base checkout removed the packages its link pointed at');
    const r = main(['--session', UI_ID, '--root', dir]);
    assert.equal(r.ok, false, r.text);
    assert.match(r.text, /1 fail @ /);
    assert.ok(fs.existsSync(MARKER(dir)), 'the clean run removed the packages its link pointed at');
    const trees = git(dir, ['worktree', 'list', '--porcelain']).split('\n').filter((l) => l.startsWith('worktree '));
    assert.equal(trees.length, 1, trees.join('\n'));
    const check = main(['--session', UI_ID, '--root', dir, '--check']);
    assert.equal(check.ok, true, check.text);
    assert.equal(check.text, 'suite: record stands @ ' + head.slice(0, 8) + ' — red as at base ' + base.slice(0, 8) + ': ui');
});
