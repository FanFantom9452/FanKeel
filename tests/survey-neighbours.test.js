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
