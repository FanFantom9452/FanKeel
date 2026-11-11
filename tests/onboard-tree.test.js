'use strict';

// onboard.js --full: the three tree checks (buckets that exist, undeclared
// records/judgements directories, the README tree against tracked entries)
// and the info row for tracked non-markdown files in a docs bucket.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const docs = require('../lib/docs.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'onboard.js');
const TICKS = '`'.repeat(3);
const TREE = ['# fixture', '', '## Layout', '', TICKS + 'text',
  '├── docs/     the pages a person reads',
  '├── lib/      the logic, tested directly',
  '└── tests/    one file per module', TICKS, ''].join('\n');

function project(buckets, extra) {
  const root = tmp('fankeel-onboard-tree-');
  const files = Object.assign({ 'README.md': TREE, 'docs/guide.md': '---\nstatus: current\n---\n# guide\n', 'lib/a.js': '\n', 'tests/a.test.js': '\n' }, extra);
  for (const [rel, body] of Object.entries(files)) {
    const full = path.join(root, rel.split('/').join(path.sep));
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, body);
  }
  docs.write(root, { buckets });
  return root;
}

// Makes the fixture a repository with everything tracked.
function tracked(root) {
  const git = (...a) => execFileSync('git', a, { cwd: root, stdio: 'ignore' });
  git('init', '-q');
  git('add', '-A', '-f');
  return root;
}

function run(root) {
  const env = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-onboard-cfg-') });
  try {
    return { out: execFileSync(process.execPath, [SCRIPT, '--full', '--root', root], { encoding: 'utf8', env }), code: 0 };
  } catch (e) {
    return { out: String(e.stdout || ''), code: e.status };
  }
}

const DOCS = [{ path: 'docs', role: 'reference' }];

test('a declared bucket with no directory: one fail row, exit 1', () => {
  const r = run(project(DOCS.concat([{ path: 'docs/specs', role: 'reference' }])));
  assert.equal(r.code, 1);
  assert.match(r.out, /^fail buckets-exist · .*docs\/specs/m);
  assert.equal(r.out.split('\n').filter((l) => l.startsWith('fail buckets-exist')).length, 1);
});

test('records directory on disk and not declared: fail undeclared-dirs', () => {
  const r = run(project(DOCS, { 'docs/records/a.md': '# r\n' }));
  assert.equal(r.code, 1);
  assert.match(r.out, /^fail undeclared-dirs · .*docs\/records/m);
  assert.match(run(project(DOCS)).out, /^pass undeclared-dirs · /m);
});

test('a tracked top-level entry the README tree does not list: fail tree-listing', () => {
  const r = run(tracked(project(DOCS, { 'extra/x.js': '\n' })));
  assert.equal(r.code, 1);
  assert.match(r.out, /^fail tree-listing · .*: extra$/m);
  assert.match(run(tracked(project(DOCS))).out, /^pass tree-listing · /m);
});

test('a tracked entry listed past the 50th tree row still passes tree-listing', () => {
  const names = Array.from({ length: 55 }, (_, i) => 'f' + String(i).padStart(2, '0') + '.js');
  const rows = ['docs/', 'lib/', 'tests/'].concat(names).map((n, i, a) => (i === a.length - 1 ? '└── ' : '├── ') + n.padEnd(10) + ' a file that is here');
  const extra = { 'README.md': ['# fixture', '', '## Layout', '', TICKS + 'text'].concat(rows, [TICKS, '']).join('\n') };
  for (const n of names) extra[n] = '\n';
  assert.match(run(tracked(project(DOCS, extra))).out, /^pass tree-listing · /m);
});

test('a tracked non-markdown file in a docs bucket is an info row and does not fail', () => {
  const r = run(tracked(project(DOCS, { 'docs/diagram.png': 'x' })));
  assert.match(r.out, /^info non-markdown · .*docs\/diagram\.png/m);
  assert.doesNotMatch(r.out, /^fail /m);
  assert.equal(r.code, 0, r.out);
});
