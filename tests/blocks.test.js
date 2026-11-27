'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const blocks = require('../scripts/blocks.js');
const tmp = require('./tmp.js');
const ROOT = path.join(__dirname, '..');
const SCRIPT = path.join(ROOT, 'scripts', 'blocks.js');

const RENDER = JSON.stringify({ pages: [
  { name: 'home', url: 'http://127.0.0.1:1/#/', src: ['ui/home/**'] },
  { name: 'list', url: 'http://127.0.0.1:1/#/list', src: ['ui/list/**', 'ui/shared.tsx'] },
], roles: [{ name: 'guest' }] });

function write(root, files) {
  for (const [name, body] of Object.entries(files)) {
    const full = path.join(root, name);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, body);
  }
}

function repo(files) {
  const root = tmp('fankeel-blocks-');
  execFileSync('git', ['init', '-q'], { cwd: root });
  write(root, Object.assign({ '.fankeel/render.json': RENDER }, files));
  execFileSync('git', ['add', '-A'], { cwd: root });
  return root;
}

const run = (root, ...args) =>
  spawnSync(process.execPath, [SCRIPT, '--root', root, ...args], { encoding: 'utf8' });

const HOME = [
  "import { usePoll } from '../api';",
  'export function Home() {',
  "  const now = usePoll<NowPayload>('/station/v3/now.json');",
  '  return <main data-block="home">',
  "    <section data-block='gate-card' />",
  '    <div data-block={"quota-bars"} />',
  '    <p data-block={`spend-bars`} />',
  '  </main>;',
  '}',
  '',
].join('\n');

const LIST = [
  'export function List({ id, kind }) {',
  "  void getJson<SessionsPage>('/station/v3/sessions?cursor=&limit=50');",
  "  void fetch('/station/v3/s/' + encodeURIComponent(id) + '/card');",
  '  void getJson(`/station/v3/s/${id}/tab/files`);',
  "  const hit = document.querySelector('[data-block=\"rows\"]');",
  "  if (url.startsWith('/station/v3/')) return null;",
  '  return <ul data-block="rows" data-x={kind}><li data-block={kind} /></ul>;',
  '}',
  '',
].join('\n');

const HOME_TEST = "// covers: home#gate-card, home#quota-bars\n// covers: list#rows\n'use strict';\nconst x = 1;\n// covers: home#spend-bars\n";

test('scanSource reads the four literal data-block forms with their lines', () => {
  const s = blocks.scanSource(HOME);
  assert.deepEqual(s.blocks, [
    { name: 'home', line: 4 },
    { name: 'gate-card', line: 5 },
    { name: 'quota-bars', line: 6 },
    { name: 'spend-bars', line: 7 },
  ]);
  assert.deepEqual(s.routes, [{ route: '/station/v3/now.json', line: 3 }]);
  assert.equal(s.dynamic, 0);
});

test('scanSource takes a /station/ literal passed first to a call, not a selector or a method on a string', () => {
  const s = blocks.scanSource(LIST);
  assert.deepEqual(s.routes, [
    { route: '/station/v3/sessions', line: 2 },
    { route: '/station/v3/s/*', line: 3 },
    { route: '/station/v3/s/*/tab/files', line: 4 },
  ]);
  assert.deepEqual(s.blocks, [{ name: 'rows', line: 7 }]);
  assert.equal(s.dynamic, 1);
});

test('scanSource reads an aliased call, a parenthesised argument and a call split over lines', () => {
  const s = blocks.scanSource([
    'const get = getJson;',
    "get('/station/v3/a');",
    "fetch(('/station/v3/b'));",
    'fetch(',
    "  '/station/v3/c',",
    ');',
    '',
  ].join('\n'));
  assert.deepEqual(s.routes.map((r) => r.route), ['/station/v3/a', '/station/v3/b', '/station/v3/c']);
});

test('coversOf reads covers: lines in the header only', () => {
  assert.deepEqual(blocks.coversOf(HOME_TEST), [
    { item: 'home#gate-card', line: 1 },
    { item: 'home#quota-bars', line: 1 },
    { item: 'list#rows', line: 2 },
  ]);
  assert.deepEqual(blocks.coversOf("/**\n * covers: home#home\n */\nimport x from 'y';\n"), [{ item: 'home#home', line: 2 }]);
});

test('blocks.js prints one row per block with its routes and tests, and warns what it could not read', () => {
  const root = repo({
    'ui/home/Home.tsx': HOME,
    'ui/list/List.tsx': LIST,
    'ui/home/bundle.js': 'x'.repeat(2001) + ' data-block="ghost"\n',
    'tests/home.test.js': HOME_TEST,
    'tests/bad.test.js': '// covers: nowhere#x, home\n',
  });
  const r = run(root);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^fankeel blocks — 2 pages, 5 blocks, 4 routes, 3 covers\n/);
  assert.match(r.stdout, /\n\| home \| gate-card \| ui\/home\/Home\.tsx:5 \| \/station\/v3\/now\.json \| tests\/home\.test\.js:1 \|\n/);
  assert.match(r.stdout, /\n\| home \| spend-bars \| ui\/home\/Home\.tsx:7 \| \/station\/v3\/now\.json \| — \|\n/);
  assert.match(r.stdout, /\n\| list \| rows \| ui\/list\/List\.tsx:7 \| \/station\/v3\/sessions, \/station\/v3\/s\/\*, \/station\/v3\/s\/\*\/tab\/files \| tests\/home\.test\.js:2 \|\n/);
  assert.doesNotMatch(r.stdout, /ghost/);
  assert.match(r.stdout, /\nwarn: ui\/list\/List\.tsx: 1 data-block value built at run time, not read\n/);
  assert.match(r.stdout, /\nwarn: tests\/bad\.test\.js:1: covers names page "nowhere", which has no src in render\.json\n/);
  assert.match(r.stdout, /\nwarn: tests\/bad\.test\.js:1: covers "home" is not <page>#<block>\n/);
  assert.match(r.stdout, /\nskipped: 1 generated file \(a line over 2000 characters\): ui\/home\/bundle\.js\n/);
});

test('blocks.js --json gives the model table() builds', () => {
  const root = repo({ 'ui/home/Home.tsx': HOME, 'tests/home.test.js': HOME_TEST });
  const r = run(root, '--json');
  assert.equal(r.status, 0, r.stderr);
  const got = JSON.parse(r.stdout);
  const home = got.pages.find((p) => p.page === 'home');
  assert.deepEqual(home.blocks.map((b) => b.block), ['home', 'gate-card', 'quota-bars', 'spend-bars']);
  assert.deepEqual(home.blocks[1], { block: 'gate-card', where: ['ui/home/Home.tsx:5'], routes: ['/station/v3/now.json'], tests: ['tests/home.test.js:1'] });
  assert.deepEqual(home.routes, [{ route: '/station/v3/now.json', where: ['ui/home/Home.tsx:3'] }]);
  assert.deepEqual(got.pages.find((p) => p.page === 'list').covers, [{ block: 'rows', test: 'tests/home.test.js:2' }]);
});

test('blocks.js with no render.json says there is nothing to read', () => {
  const r = run(tmp('fankeel-blocks-none-'));
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^fankeel blocks: no \.fankeel\/render\.json under .+, so there are no pages to read\.\n/);
});

test('blocks.js refuses an unknown flag with exit 2', () => {
  const r = run(repo({}), '--nope');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /^blocks: unknown argument --nope/);
});

const commit = (root, msg) => {
  execFileSync('git', ['add', '-A'], { cwd: root });
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', msg], { cwd: root });
};

test('removing a data-block makes --affected name the test that covers it, and exit 1', () => {
  const root = repo({ 'ui/home/Home.tsx': HOME, 'tests/home.test.js': HOME_TEST });
  const before = run(root, '--affected', 'home');
  assert.equal(before.status, 0, before.stdout);
  assert.match(before.stdout, /^fankeel blocks --affected home — 0 gone, 2 guarded, 2 unguarded\n/);
  write(root, { 'ui/home/Home.tsx': HOME.replace('    <div data-block={"quota-bars"} />\n', '') });
  const after = run(root, '--affected', 'home');
  assert.equal(after.status, 1, after.stdout);
  assert.match(after.stdout, /^fankeel blocks --affected home — 1 gone, 1 guarded, 2 unguarded\n/);
  assert.match(after.stdout, /\ngone: home#quota-bars — tests\/home\.test\.js:1\n/);
  assert.match(after.stdout, /\nguards: home#gate-card — tests\/home\.test\.js:1\n/);
  assert.match(after.stdout, /\nunguarded: home#home, home#spend-bars\n/);
});

test('a renamed block reads as gone under its old name and unguarded under its new one', () => {
  const root = repo({ 'ui/home/Home.tsx': HOME.replace("data-block='gate-card'", "data-block='gate'"), 'tests/home.test.js': HOME_TEST });
  const r = run(root, '--affected', 'home');
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /\ngone: home#gate-card — tests\/home\.test\.js:1\n/);
  assert.match(r.stdout, /\nunguarded: home#home, home#gate, home#spend-bars\n/);
});

test('--affected on a page with no src in render.json exits 2 and names the pages it has', () => {
  const r = run(repo({}), '--affected', 'nope');
  assert.equal(r.status, 2);
  assert.match(r.stdout, /^fankeel blocks: render\.json has no page "nope" with a src; it has home, list\n/);
});

test('--range checks every page the changed paths reach and only those', () => {
  const root = repo({ 'ui/home/Home.tsx': HOME, 'ui/list/List.tsx': LIST, 'tests/home.test.js': HOME_TEST });
  commit(root, 'one');
  write(root, { 'ui/list/List.tsx': LIST.replace('<ul data-block="rows"', '<ul data-block="items"') });
  commit(root, 'two');
  const r = run(root, '--range', 'HEAD~1..HEAD');
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /^fankeel blocks --affected list — 1 gone, 0 guarded, 1 unguarded\n/);
  assert.match(r.stdout, /\ngone: list#rows — tests\/home\.test\.js:2\n/);
  assert.doesNotMatch(r.stdout, /--affected home/);
});

test('--range that reaches no page says so and exits 0; one git cannot read exits 2', () => {
  const root = repo({ 'ui/home/Home.tsx': HOME, 'README.md': 'a\n' });
  commit(root, 'one');
  write(root, { 'README.md': 'b\n' });
  commit(root, 'two');
  const r = run(root, '--range', 'HEAD~1..HEAD');
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /^fankeel blocks --range HEAD~1\.\.HEAD — no render\.json page's src reaches the changed paths\n/);
  const bad = run(root, '--range', 'nope..HEAD');
  assert.equal(bad.status, 2);
  assert.match(bad.stdout, /^fankeel blocks: git could not read nope\.\.HEAD\n/);
});

test('on this repository the v3 home page has blocks and none of its covers is gone', () => {
  const loaded = blocks.load(ROOT);
  assert.ok(loaded && loaded.targets, 'this repository has a readable .fankeel/render.json');
  const home = blocks.table(ROOT, loaded.targets).pages.find((p) => p.page === 'v3-home');
  assert.ok(home, 'render.json gives v3-home a src');
  assert.ok(home.blocks.length > 0, 'v3-home has no data-block in its src');
  const r = run(ROOT, '--affected', 'v3-home');
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /^fankeel blocks --affected v3-home — 0 gone, /);
});

// Round 3 of the v3 build: Tabs.tsx wrote data-block={'card-' + tab}, which the
// scanner cannot read, so six covers: lines guarded nothing.
test('on this repository no v3 cover is gone, v3-spend is guarded, and Tabs.tsx writes its card blocks as literals', () => {
  const tabs = blocks.scanSource(fs.readFileSync(path.join(ROOT, 'station-ui', 'src', 'v3', 'task', 'Tabs.tsx'), 'utf8'));
  assert.equal(tabs.dynamic, 0, 'Tabs.tsx builds a data-block at run time, which blocks.js cannot read');
  for (const t of ['trail', 'files', 'diff', 'chat', 'dispatch', 'spend']) {
    assert.ok(tabs.blocks.some((b) => b.name === 'card-' + t), 'Tabs.tsx has no literal data-block="card-' + t + '"');
  }
  const pages = blocks.table(ROOT, blocks.load(ROOT).targets).pages.filter((p) => p.page.startsWith('v3-'));
  const gone = pages.flatMap((p) => p.covers.filter((c) => !p.blocks.some((b) => b.block === c.block)).map((c) => p.page + '#' + c.block + ' ' + c.test));
  assert.deepEqual(gone, []);
  const spend = pages.find((p) => p.page === 'v3-spend');
  assert.ok(spend && spend.blocks.some((b) => b.tests.length), 'no test covers a v3-spend block');
});

test('fankeel-verify runs blocks.js over the range and reads gone: as a defeated row', () => {
  const flat = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-verify', 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');
  assert.match(flat, /Leave it off a change with no screen behind it\. Each changed page: `node <plugin>\/scripts\/blocks\.js --range <base>\.\.HEAD` lists tests guarding a removed block; a `gone:` line is a defeated row\./);
});

const withTracked = (fake, fn) => {
  const tracked = require('../lib/tracked.js');
  const real = tracked.trackedFiles;
  const key = require.resolve('../scripts/blocks.js');
  tracked.trackedFiles = fake;
  delete require.cache[key];
  try { return fn(require('../scripts/blocks.js')); } finally { tracked.trackedFiles = real; delete require.cache[key]; }
};
const targets = { src: new Map([['home', ['ui/home/**']]]) };

test('table warns when the file list cannot be read at all', () => {
  const w = withTracked(() => null, (b) => b.table('/x', targets).warnings);
  assert.ok(w.some((x) => /could not list the tracked files/.test(x)), w.join('\n'));
});

test('table warns when the file list was truncated or had unlistable directories', () => {
  const w = withTracked(() => ({ files: [], truncated: true, unlistable: 2 }), (b) => b.table('/x', targets).warnings);
  assert.ok(w.some((x) => /cut short/.test(x)), w.join('\n'));
  assert.ok(w.some((x) => /2 directories could not be listed/.test(x)), w.join('\n'));
});

test('table warns about a tracked file that is not on disk', () => {
  const root = repo({ 'ui/home/Home.tsx': HOME, 'tests/home.test.js': HOME_TEST });
  fs.rmSync(path.join(root, 'ui/home/Home.tsx'));
  fs.rmSync(path.join(root, 'tests/home.test.js'));
  const r = run(root);
  assert.match(r.stdout, /\nwarn: tracked file not on disk: ui\/home\/Home\.tsx\n/);
  assert.match(r.stdout, /\nwarn: tracked file not on disk: tests\/home\.test\.js\n/);
});
