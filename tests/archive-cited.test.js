'use strict';

// land.archivePlan = cited: scripts/archive.js `refs` counts what still points
// at a landed plan, and `--cited` moves, removes or lists by that count.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { rulesFor } = require('../lib/stages.js');
const { KEYS } = require('../lib/profile.js');
const { page, stringsLeft } = require('./station-module.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'archive.js');
const DOCS_JSON = JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 },
    { path: 'docs/plans', role: 'plan' },
    { path: 'docs/decisions', role: 'decision' },
    { path: 'docs/reports', role: 'report' },
    { path: 'docs/archive', role: 'archive' },
] });
const PAGE = '---\nstatus: design-intent\n---\n\n# X\n';
const CODE = 'docs/plans/2026-11-01-in-code.md';
const DECIDED = 'docs/plans/2026-11-02-in-decision.md';
const NOBODY = 'docs/plans/2026-11-03-nobody.md';

function repo() {
    const root = tmp('fankeel-cited-');
    const git = (...a) => execFileSync('git', a, { cwd: root, stdio: 'ignore' });
    git('init', '-q');
    git('config', 'user.email', 'test@example.invalid');
    git('config', 'user.name', 'Test');
    const files = [
        ['.fankeel/docs.json', DOCS_JSON], [CODE, PAGE], [DECIDED, PAGE], [NOBODY, PAGE], ['docs/archive/.keep', ''],
        ['src/a.js', '// shaped by ' + CODE + '\nmodule.exports = 1;\n'],
        ['docs/decisions/2026-11-02-why.md', '# Why\n\nSee ' + DECIDED + ' for the plan.\n'],
        ['docs/reports/2026-11-03-report.md', '# Report\n\nMentions ' + NOBODY + '.\n'],
    ];
    for (const [rel, body] of files) {
        fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
        fs.writeFileSync(path.join(root, rel), body);
    }
    git('add', '-A');
    git('commit', '-qm', 'base');
    return root;
}

const run = (root, ...args) => spawnSync(process.execPath, [SCRIPT, '--root', root, ...args], { encoding: 'utf8' });
const status = (root) => execFileSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' });

test('refs names each page promote, archive or delete with its path:line, and changes nothing', () => {
    const root = repo();
    const before = status(root);
    const r = run(root, 'refs', CODE, DECIDED, NOBODY);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, new RegExp('promote ' + CODE + '\\n  src/a\\.js:1\\n'));
    assert.match(r.stdout, new RegExp('archive ' + DECIDED + '\\n  docs/decisions/2026-11-02-why\\.md:3\\n'));
    assert.match(r.stdout, new RegExp('delete ' + NOBODY + '(\\n|$)'));
    assert.doesNotMatch(r.stdout, /reports/, 'a report page does not count');
    assert.equal(status(root), before);
    assert.ok(fs.existsSync(path.join(root, NOBODY)));
});

test('--cited archives the cited, removes the unreferenced and lists the promote page @slow', () => {
    const root = repo();
    const r = run(root, 'refs', '--cited', CODE, DECIDED, NOBODY);
    assert.equal(r.status, 0, r.stderr);
    for (const p of [CODE, DECIDED]) {
        assert.equal(fs.existsSync(path.join(root, p)), false, p + ' left in plans');
        assert.ok(fs.existsSync(path.join(root, 'docs/archive', path.basename(p))), p + ' not in the archive');
    }
    assert.equal(fs.existsSync(path.join(root, NOBODY)), false);
    assert.equal(fs.existsSync(path.join(root, 'docs/archive', path.basename(NOBODY))), false);
    const [, promoted] = r.stdout.split('should be promoted to a proper page:');
    assert.match(promoted, new RegExp(CODE));
    assert.doesNotMatch(promoted, /in-decision|nobody/);
});

test('after a move, a code comment still naming the old path is printed', () => {
    const root = repo();
    const r = run(root, 'refs', '--cited', CODE);
    assert.match(r.stdout, new RegExp('src/a\\.js:1: // shaped by ' + CODE.replace(/\./g, '\\.')));
});

test('land.archivePlan true and false keep their rules; cited carries its own and neither of theirs', () => {
    const on = rulesFor('land', null, { 'land.archivePlan': true }).join('\n');
    const off = rulesFor('land', null, { 'land.archivePlan': false }).join('\n');
    const cited = rulesFor('land', null, { 'land.archivePlan': 'cited' }).join('\n');
    assert.match(on, /archived; the profile said so, no question/);
    assert.doesNotMatch(on, /after asking|--cited/);
    assert.match(off, /then is archived, after asking/);
    assert.doesNotMatch(off, /profile said so|--cited/);
    assert.match(cited, /archive\.js --cited/);
    assert.match(cited, /promote list goes in the gate/);
    assert.doesNotMatch(cited, /profile said so|after asking/);
});

test('the profile takes cited, and its page text says unset asks and false asks first', () => {
    assert.deepEqual(KEYS['land.archivePlan'].values, ['true', 'false', 'cited']);
    assert.equal(KEYS['land.archivePlan'].builtin, null);
    const guide = fs.readFileSync(path.join(__dirname, '..', 'docs', '01-guide', 'profile.md'), 'utf8');
    const row = guide.split('\n').find((l) => l.startsWith('| `land.archivePlan`'));
    assert.match(row, /未設（先問）/);
    assert.match(row, /false 收尾時先問再封存/);
});

test('the settings step says false asks at land, and offers cited', () => {
    const p = page(['settings-steps.js']);
    const T = p.M['settings-steps.js'];
    const step = JSON.parse(JSON.stringify(T.steps())).find((s) => s.id === 'archive');
    const byId = Object.fromEntries(step.opts.map((o) => [o.o, o]));
    assert.match(JSON.stringify(byId.false), /先留著，收尾再問封存/);
    assert.doesNotMatch(JSON.stringify(step), /plans\//);
    assert.deepEqual(byId.cited.w, { 'land.archivePlan': 'cited' });
    assert.deepEqual(stringsLeft('settings-steps.js', JSON.parse(JSON.stringify(T.EN))), []);
});
