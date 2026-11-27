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
