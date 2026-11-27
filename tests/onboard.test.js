'use strict';

// docs/90-agent/plans/2026-09-30-init-design.md §1: three checks that read
// files and never a page's body.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const onboard = require('../lib/onboard.js');
const docs = require('../lib/docs.js');
const tmp = require('./tmp.js');

const TICKS = '`'.repeat(3);
const tree = (last) => ['# fixture', '', '## Layout', '', TICKS + 'text',
  '├── docs/     the pages a person reads',
  '├── lib/      the logic, tested directly',
  '└── tests/' + (last ? '    ' + last : ''), TICKS, ''].join('\n');

function project(files) {
  const root = tmp('fankeel-onboard-');
  for (const [rel, body] of Object.entries(files)) {
    const full = path.join(root, rel.split('/').join(path.sep));
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, body);
  }
  return root;
}
const cfg = () => tmp('fankeel-onboard-cfg-');
const filed = () => project({ 'README.md': tree('one file per module'), 'docs/guide.md': '# guide\n', 'lib/a.js': '\n', 'tests/a.test.js': '\n' });

test('a project with no docs.json fails the docs.json check', () => {
  const r = onboard.cheap(filed(), cfg());
  assert.equal(r.docsJson.pass, false);
  assert.match(r.failing.join('\n'), /^docs\.json — /m);
});

test('an unparsable docs.json fails with the reader\'s own error as evidence', () => {
  const root = filed();
  fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'docs.json'), '{ not json');
  const err = docs.read(root).error;
  assert.equal(typeof err, 'string');
  assert.notEqual(err, '');
  const r = onboard.cheap(root, cfg());
  assert.equal(r.docsJson.pass, false);
  assert.equal(r.docsJson.evidence, err);
  assert.notEqual(r.docsJson.evidence, '.fankeel/docs.json missing');
});

test('docs.json, a filled tree and no unfiled page pass all three', () => {
  const root = filed();
  docs.write(root, { buckets: [{ path: 'docs', role: 'reference' }] });
  const r = onboard.cheap(root, cfg());
  assert.deepEqual(r.failing, []);
  assert.equal(r.tree.pass, true);
  assert.match(r.tree.evidence, /README\.md: 3 rows, 0 with no responsibility/);
  assert.equal(r.unfiled.pass, true);
});

test('a row with no responsibility fails the tree check, and a page in no bucket fails unfiled', () => {
  const root = project({ 'README.md': tree(''), 'docs/guide.md': '# guide\n', 'notes/loose.md': '# loose\n', 'lib/a.js': '\n', 'tests/a.test.js': '\n' });
  docs.write(root, { buckets: [{ path: 'docs', role: 'reference' }] });
  const r = onboard.cheap(root, cfg());
  assert.equal(r.tree.pass, false);
  assert.match(r.tree.evidence, /1 with no responsibility/);
  assert.equal(r.unfiled.pass, false);
  assert.match(r.unfiled.evidence, /^1 markdown file/);
});

test('a data bucket keeps its pages out of the unfiled count', () => {
  const root = project({ 'README.md': tree('one file per module'), 'docs/guide.md': '# guide\n', 'raw/2024/minutes.md': '# minutes\n', 'lib/a.js': '\n', 'tests/a.test.js': '\n' });
  docs.write(root, { buckets: [{ path: 'docs', role: 'reference' }, { path: 'raw', role: 'data' }] });
  assert.equal(onboard.cheap(root, cfg()).unfiled.pass, true);
});

test('init.skip: skipped, nothing checked; force checks anyway', () => {
  const root = project({ 'README.md': '# bare\n' });
  fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'init.skip': true }));
  const r = onboard.cheap(root, cfg());
  assert.equal(r.skipped, true);
  assert.equal(r.docsJson, null);
  assert.deepEqual(r.failing, []);
  const forced = onboard.cheap(root, cfg(), { force: true });
  assert.equal(forced.skip, true);
  assert.equal(forced.docsJson.pass, false);
});

test('no docs.json and no error: the evidence says the file is missing', () => {
  const root = filed();
  assert.equal(docs.read(root).error, null);
  const r = onboard.cheap(root, cfg());
  assert.equal(r.docsJson.evidence, '.fankeel/docs.json missing');
  assert.ok(r.failing.includes('docs.json — .fankeel/docs.json missing'));
});

test('a root with nothing to list fails unfiled, saying nothing could be listed', () => {
  const root = tmp('fankeel-onboard-empty-');
  assert.equal(docs.unfiledCount(root), null);
  const r = onboard.cheap(root, cfg());
  assert.equal(r.unfiled.pass, false);
  assert.equal(r.unfiled.evidence, 'nothing under ' + root + ' could be listed');
});

test('a project with no directory tree fails the tree check, saying so', () => {
  const root = project({ 'README.md': '# bare\n\nno tree here\n', 'docs/guide.md': '# guide\n' });
  docs.write(root, { buckets: [{ path: 'docs', role: 'reference' }] });
  const r = onboard.cheap(root, cfg());
  assert.equal(r.tree.pass, false);
  assert.equal(r.tree.evidence, 'no directory tree of 3 rows or more in CLAUDE.md, AGENTS.md or README.md');
});

test('a passing docs.json check names its bucket count', () => {
  const root = filed();
  docs.write(root, { buckets: [{ path: 'docs', role: 'reference' }] });
  assert.equal(onboard.cheap(root, cfg()).docsJson.evidence, '.fankeel/docs.json, 1 buckets');
});

// init-5: onboard.js drafts the task tier from a project's own lint,
// typecheck and check:* scripts; --write-task merges only the task key.
const { spawnSync } = require('node:child_process');
const cli = require('../scripts/onboard.js');
const SUITE = path.join(__dirname, '..', 'scripts', 'suite.js');

const PKG = ['{',
  '  "name": "fixture-frontend",',
  '  "private": true,',
  '  "scripts": {',
  '    "dev": "node --version",',
  '    "build": "node --version",',
  '    "test": "node --version",',
  '    "lint": "node --version",',
  '    "typecheck": "node --version",',
  '    "check:tokens": "node --version",',
  '    "format": "node --version",',
  '    "check:format": "node --version",',
  '    "lint:fix": "node --version"',
  '  }',
  '}', ''].join('\n');
const DAILY = ['{',
  '  "clean": false,',
  '  "daily": [',
  '    { "dir": "frontend", "run": "npx vitest run" }',
  '  ]',
  '}', ''].join('\n');
const draftLines = (text) => text.split('\n').filter((l) => l.startsWith('suite task '));

test('a frontend with lint, typecheck and check:tokens drafts exactly those three, no test or build', () => {
  const root = project({ 'frontend/package.json': PKG, '.fankeel/suite.json': DAILY });
  assert.deepEqual(draftLines(cli.main(['--root', root]).text), [
    'suite task frontend — npm run lint — frontend/package.json:8',
    'suite task frontend — npm run typecheck — frontend/package.json:9',
    'suite task frontend — npm run check:tokens — frontend/package.json:10',
  ]);
});

test('--write-task adds only the task key; --task-baseline then finds a task tier and daily is unchanged', () => {
  const root = project({ 'frontend/package.json': PKG, '.fankeel/suite.json': DAILY, 'plan.md': '# plan\n' });
  const w = cli.main(['--root', root, '--write-task']);
  assert.equal(w.code, 0, w.text);
  assert.equal(w.text, 'suite task: wrote 3 entries to .fankeel/suite.json; no other key changed');
  const after = fs.readFileSync(path.join(root, '.fankeel', 'suite.json'), 'utf8');
  assert.ok(after.startsWith(DAILY.slice(0, DAILY.lastIndexOf('\n  ]') + 4)), after);
  const parsed = JSON.parse(after);
  assert.equal(parsed.clean, false);
  assert.deepEqual(parsed.daily, [{ dir: 'frontend', run: 'npx vitest run' }]);
  assert.deepEqual(parsed.task, [
    { dir: 'frontend', run: 'npm run lint' },
    { dir: 'frontend', run: 'npm run typecheck' },
    { dir: 'frontend', run: 'npm run check:tokens' },
  ]);
  const r = spawnSync(process.execPath, [SUITE, '--task-baseline', '--plan', 'plan.md', '--root', root, '--tree', root],
    { cwd: root, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /task-check: no task tier/);
  assert.match(r.stdout, /task-check baseline: 3 entries/);
  assert.deepEqual(draftLines(cli.main(['--root', root]).text), [], 'a non-empty task tier drafts nothing');
});

test('a project that already has a task tier drafts none — a fixture and fankeel itself', () => {
  const root = project({ 'frontend/package.json': PKG,
    '.fankeel/suite.json': JSON.stringify({ task: [{ dir: '.', run: 'node --version' }] }) });
  assert.deepEqual(onboard.taskCandidates(root), []);
  assert.deepEqual(onboard.taskCandidates(path.join(__dirname, '..')), []);
  const w = cli.main(['--root', root, '--write-task']);
  assert.equal(w.code, 1);
  assert.match(w.text, /^suite task: nothing to write — /);
});

test('a root package.json drafts dir ., an empty task list is filled in place, and no suite.json gets one holding only task', () => {
  const rootPkg = project({ 'package.json': PKG, '.fankeel/suite.json': '{\n  "daily": [],\n  "task": []\n}\n' });
  assert.equal(onboard.candidateLine(onboard.taskCandidates(rootPkg)[0]), 'suite task . — npm run lint — package.json:8');
  assert.equal(cli.main(['--root', rootPkg, '--write-task']).code, 0);
  const filled = fs.readFileSync(path.join(rootPkg, '.fankeel', 'suite.json'), 'utf8');
  assert.ok(filled.startsWith('{\n  "daily": [],\n  "task": [\n'), filled);
  assert.equal(JSON.parse(filled).task.length, 3);
  const bare = project({ 'frontend/package.json': PKG });
  assert.equal(cli.main(['--root', bare, '--write-task']).code, 0);
  assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(path.join(bare, '.fankeel', 'suite.json'), 'utf8'))), ['task']);
});

test('a package.json that does not parse is reported by name, not skipped silently', () => {
  const root = project({ 'broken/package.json': '{ "scripts": ', 'frontend/package.json': PKG });
  const text = cli.main(['--root', root]).text;
  assert.match(text, /^suite task: skipped broken\/package\.json — it does not parse as JSON$/m);
  assert.equal(draftLines(text).length, 3);
});

// init-5 要做 2–3: the scout copies onboard.js's suite task lines into its
// suite.json draft, and init says what approving them writes.
test('the init scout drafts suite task lines and init names --write-task', () => {
  const flat = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').replace(/\s+/g, ' ');
  const scout = flat('agents/fankeel-init-scout.md');
  const init = flat('skills/fankeel-init/SKILL.md');
  assert.match(scout, /`suite task <dir> — npm run <name> — <path:line>` for each such line `onboard\.js` printed/);
  assert.match(scout, /"nightly": \[\.\.\.\], "task": \[\.\.\.\] \}`, which this scout never writes/);
  assert.match(init, /`suite task` lines go in by `node <plugin>\/scripts\/onboard\.js --root <project> --write-task`, the `task` key alone/);
  assert.match(init, /write `\.fankeel\/suite\.json` only after the user approves it; `suite task` lines go in by/);
});
