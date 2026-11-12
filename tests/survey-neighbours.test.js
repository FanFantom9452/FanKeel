'use strict';
// scripts/survey.js --neighbours: one call lists every finding's direct
// requirers and the skills/agents/guide pages naming it, as `modules:` lines,
// and --check-report refuses a survey report missing one
// (docs/90-agent/plans/2026-11-12-survey-module-miss-design.md §2).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'survey.js');
const CONSIDER = 'considerations: stops=none; away=n; neighbours=none';

function repo(files) {
    const root = tmp('fankeel-neighbours-');
    execFileSync('git', ['init', '-q'], { cwd: root });
    for (const [rel, text] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
        fs.writeFileSync(path.join(root, rel), text);
    }
    return root;
}
const run = (root, ...args) => spawnSync(process.execPath, [SCRIPT, '--root', root, ...args], { encoding: 'utf8' });
const rowsOf = (out) => out.split(/\r?\n/).filter((l) => l.startsWith('- modules: '));

const BASE = {
    'lib/a.js': 'module.exports = 1;\n',
    'lib/b.js': "require('./a.js');\n",
    'lib/c.js': 'module.exports = 3;\n',
    'scripts/d.js': "require('../lib/c.js');\n",
    'tests/a.test.js': "require('../lib/a.js');\n",
    'skills/x/SKILL.md': 'Run a.js first.\n',
    'docs/01-guide/g.md': 'c.js does the rest.\n',
    'docs/other.md': 'a.js is not read here.\n',
};

test('one call lists every file\'s direct requirers and the pages naming it, tests left out', () => {
    const r = run(repo(BASE), '--neighbours', 'lib/a.js', 'lib/c.js');
    assert.equal(r.status, 0);
    assert.deepEqual(rowsOf(r.stdout).sort(), [
        '- modules: docs/01-guide/g.md — not checked',
        '- modules: lib/b.js — not checked',
        '- modules: scripts/d.js — not checked',
        '- modules: skills/x/SKILL.md — not checked',
    ]);
});

test('past twenty rows the rest fold into one +n more line', () => {
    const files = { 'lib/a.js': 'module.exports = 1;\n' };
    for (let i = 1; i <= 23; i++) files['lib/r' + String(i).padStart(2, '0') + '.js'] = "require('./a.js');\n";
    const rows = rowsOf(run(repo(files), '--neighbours', 'lib/a.js').stdout);
    assert.equal(rows.length, 21);
    assert.equal(rows[20], '- modules: +3 more — not checked');
});

test('a name two files share is matched by its directory and name', () => {
    const root = repo({ 'lib/render.js': 'x\n', 'scripts/render.js': 'y\n', 'skills/x/SKILL.md': 'see scripts/render.js\n', 'skills/y/SKILL.md': 'see lib/render.js\n' });
    assert.deepEqual(rowsOf(run(root, '--neighbours', 'lib/render.js').stdout), ['- modules: skills/y/SKILL.md — not checked']);
});

test('--check-report exits 1 naming a neighbour with no modules: line, and 0 once each has one', () => {
    const root = repo(BASE);
    const file = path.join(root, 'survey.md');
    fs.writeFileSync(file, ['- lib/a.js:1 — the one it changes', '- modules: lib/b.js — touched', '', CONSIDER, ''].join('\n'));
    const bad = run(root, '--check-report', file);
    assert.equal(bad.status, 1);
    assert.match(bad.stdout, /modules: lacks skills\/x\/SKILL\.md/);
    fs.appendFileSync(file, '- modules: skills/x/SKILL.md — not touched — names a.js only in passing\n');
    assert.equal(run(root, '--check-report', file).status, 0);
});

const check = (root, lines) => {
    const file = path.join(root, 'survey.md');
    fs.writeFileSync(file, [...lines, '', CONSIDER, ''].join('\n'));
    return run(root, '--check-report', file);
};

test('--check-report wants every neighbour past the twenty --neighbours prints, in any order', () => {
    const files = { 'lib/a.js': 'module.exports = 1;\n' };
    const names = [];
    for (let i = 1; i <= 25; i++) {
        const rel = 'lib/r' + String(i).padStart(2, '0') + '.js';
        files[rel] = "require('./a.js');\n";
        names.push(rel);
    }
    const root = repo(files);
    const short = check(root, ['- lib/a.js:1 — x', ...names.slice(0, 20).map((n) => '- modules: ' + n + ' — not checked')]);
    assert.equal(short.status, 1);
    assert.match(short.stdout, /lacks lib\/r21\.js, lib\/r22\.js, lib\/r23\.js, lib\/r24\.js, lib\/r25\.js —/);
    assert.equal(check(root, ['- lib/a.js:1 — x', ...names.reverse().map((n) => '- modules: ' + n + ' — not checked')]).status, 0);
});

test('a finding line takes its paths through bullets, bold, comma lists and line suffixes', () => {
    const root = repo(BASE);
    for (const line of ['- lib/a.js:12,15 — x', '- lib/a.js:12–20 — x', '- **lib/a.js:3** — x', '* lib/a.js:3 — x', '- lib/a.js:3:5 — x', '- `lib/a.js:3` — x']) {
        const r = check(root, [line]);
        assert.equal(r.status, 1, line);
        assert.match(r.stdout, /lacks lib\/b\.js, skills\/x\/SKILL\.md —/, line);
    }
    const both = check(root, ['- lib/a.js, lib/c.js — x']);
    assert.equal(both.status, 1);
    assert.match(both.stdout, /lacks lib\/b\.js, skills\/x\/SKILL\.md, scripts\/d\.js, docs\/01-guide\/g\.md —/);
    const prose = check(root, ['- The renderer reads a.js later.']);
    assert.equal(prose.status, 0);
    assert.doesNotMatch(prose.stdout, /modules/);
});

test('--check-report exits 1 when no finding is a tracked file under the root', () => {
    const r = check(repo({ 'lib/other.js': 'x\n' }), ['- lib/a.js:1 — x']);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /modules: none of the findings is a tracked file under .* — run from the repository root or pass --root/);
});

test('a page naming a longer file that ends in the name is not a mention', () => {
    const root = repo({ ...BASE, 'skills/y/SKILL.md': 'data.js and a.json live elsewhere.\n' });
    assert.ok(!rowsOf(run(root, '--neighbours', 'lib/a.js').stdout).includes('- modules: skills/y/SKILL.md — not checked'));
});

test('a tracked page gone from disk is skipped, one that cannot be read stops the run', () => {
    const root = repo(BASE);
    fs.writeFileSync(path.join(root, 'skills/y.md'), 'x\n');
    fs.mkdirSync(path.join(root, 'skills/z'));
    fs.writeFileSync(path.join(root, 'skills/z/SKILL.md'), 'a.js\n');
    execFileSync('git', ['add', '-A'], { cwd: root });
    fs.rmSync(path.join(root, 'skills/y.md'));
    assert.equal(run(root, '--neighbours', 'lib/a.js').status, 0);
    fs.rmSync(path.join(root, 'skills/z/SKILL.md'));
    fs.mkdirSync(path.join(root, 'skills/z/SKILL.md'));
    assert.notEqual(run(root, '--neighbours', 'lib/a.js').status, 0);
});

test('a path not tracked is named as skipped', () => {
    assert.match(run(repo(BASE), '--neighbours', 'lib/a.js', 'lib/nope.js').stdout, /^not tracked, skipped: lib\/nope\.js$/m);
});

test('--neighbours with no path says it needs one', () => {
    assert.match(run(repo(BASE), '--neighbours').stdout, /--neighbours needs at least one file/);
});

test('a path found twice in one report, or a neighbour two findings share, is asked for once', () => {
    const root = repo({ ...BASE, 'lib/e.js': 'module.exports = 5;\n', 'lib/b.js': "require('./a.js');\nrequire('./e.js');\n" });
    const r = check(root, ['- lib/a.js:1 — x', '- lib/a.js:9 — y', '- lib/e.js:2 — z']);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /lacks lib\/b\.js, skills\/x\/SKILL\.md —/);
});

test('--check-report passes a report whose bullets open on numbers, not paths', () => {
    const r = check(repo(BASE), ['- 1.5 seconds', '- v1.2 is out', '* 3.14: pi', '- 1.5x faster']);
    assert.equal(r.status, 0, r.stdout);
    assert.match(r.stdout, /report has its considerations row$/m);
});

test('a finding path may end its sentence or clause with . , or ;', () => {
    const root = repo({ ...BASE, 'docs/x.md': 'x\n', 'agents/y.md': 'read x.md first\n' });
    for (const line of ['- lib/a.js, which does X', '- lib/a.js. Then more', '- lib/a.js; and so on']) {
        const r = check(root, [line]);
        assert.equal(r.status, 1, line);
        assert.match(r.stdout, /lacks lib\/b\.js, skills\/x\/SKILL\.md —/, line);
    }
    const md = check(root, ['- docs/x.md.']);
    assert.equal(md.status, 1);
    assert.match(md.stdout, /lacks agents\/y\.md —/);
});

test('a page naming the file with a - or .ext after it is not a mention; one ending a sentence is', () => {
    const root = repo({ ...BASE, 'skills/y/SKILL.md': 'a.js-old and a.js.map live elsewhere.\n', 'skills/z/SKILL.md': 'It ends in a.js.\n', 'agents/w.md': 'a.js, then b.\n' });
    const rows = rowsOf(run(root, '--neighbours', 'lib/a.js').stdout);
    assert.ok(!rows.includes('- modules: skills/y/SKILL.md — not checked'), rows.join('\n'));
    assert.ok(rows.includes('- modules: skills/z/SKILL.md — not checked'));
    assert.ok(rows.includes('- modules: agents/w.md — not checked'));
});
