---
status: design-intent
task: task-20261127T011637
---

# Station v3 group L — page ↔ block ↔ route ↔ test table Implementation Plan

**Goal:** `scripts/blocks.js` generates the page ↔ block ↔ route ↔ test table from source, `--affected <page>` names the tests that guard a block the page no longer has, and verify runs it on every changed page.
**Architecture:** One script with no dependencies. Pages are `.fankeel/render.json` pages with `src` (read by `loadTargets`, `lib/shots.js:193`); their files are the tracked files (`trackedFiles`, `lib/tracked.js:375`) the `src` globs match, read for literal `data-block` attributes and for `/station/…` literals passed as a call's first argument (`fetch`, `getJson`, `usePoll`); tests are tracked `*.test.*` / `*.spec.*` files whose header carries `// covers: <page>#<block>`. `--range <a>..<b>` picks the pages the way `scripts/verify-map.js:162` does (`git diff --name-only --relative`, then `pagesTouched`, `lib/shots.js:181`).
**Tech Stack:** Node `>=22.13` (package.json `engines`), CommonJS, `node:test`, `path.posix.matchesGlob` (as lib/shots.js:185 uses), `node:util` `parseArgs` through `parseArgsOrExit` (lib/cli.js:11). No new dependency.
**Spec:** [2026-11-27-station-v3-design.md](2026-11-27-station-v3-design.md) §10
**Planned at:** cb1e47a67

## Global Constraints

- No dependency may be added: package.json has no `dependencies` and the script uses only `node:` modules and `lib/`.
- `engines.node` is `>=22.13` (package.json:8); `path.posix.matchesGlob` is already relied on at lib/shots.js:185.
- Scripts open `#!/usr/bin/env node`, `'use strict';`, a header comment naming every form of the command, 4-space indentation, and end `if (require.main === module) …; module.exports = { … };` (scripts/verify-map.js:1-21, :178-180).
- Unknown flags exit 2 with `<prog>: unknown argument <flag>` through `parseArgsOrExit` (lib/cli.js:11-19).
- Tests: `node:test` + `node:assert/strict`, 2-space indentation, scratch directories only from `tests/tmp.js` (`tmp(prefix)`), a fixture git repository built with `git init -q` + `git add -A` as tests/survey-affected.test.js:13-23 does.
- Test commands: `npm test` is `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`; `test:fast` adds `--test-skip-pattern=@slow` (package.json:11-12). An implementer runs only `node --test tests/blocks.test.js`.
- `skills/fankeel-verify/SKILL.md` is capped at 20600 bytes (tests/skill-size.test.js:24) and measures 20519 at cb1e47a67: 81 bytes of room. That cap is owned by group J's file; this group stays under it rather than raising it.
- The render.json `src` globs are relative to the directory holding `.fankeel/` (lib/shots.js:178-180); a `\` in a path reads as `/`.
- The v3 render page names are group M's: `v3-home`, `v3-home-extreme`, `v3-list`, `v3-task`, `v3-gate`, `v3-review`, `v3-spend` (index ## 共用介面, `v3 render pages`).

## Risks

- The verify SKILL.md cap leaves 81 bytes and the new sentence is longer — Task 2 — the task trims the cost-figure paragraph (lines 63-67, asserted by no test: tests/skills.test.js:1226-1231 asserts the table row above it) and measures 20571 bytes before committing; `node --test tests/skill-size.test.js` is its last check.
- Bundles hold the same strings as their source (`assets/station-v2/app.js` is 805,099 B, `review.js` 222,975 B, and a v3 page's `src` will name `assets/station-v3/**`) — Task 1 — a file with any line over 2000 characters is skipped and listed on a `skipped:` line, so a bundle neither adds blocks nor hides silently; the table test carries one such file.
- `scripts/station.js` sits in most pages' `src` and names `/station/…` paths it serves rather than fetches (`url.startsWith('/station/v3/')`) — Task 1 — a route counts only as the first argument of a call whose callee is not a method (`(?<![.\w$])`), and the route test carries a `startsWith` line that must not count.
- A `data-block={name}` value built at run time cannot be read — Task 1 — each file with one gets a `warn:` line with the count, so an empty row is never a silent miss.
- No v3 test carries a `// covers:` header yet (groups E–H own those files), so on this repository `--affected v3-home` prints every block as `unguarded` and nothing as `gone` — Task 2 — the repository test asserts only that `v3-home` has blocks and exit 0; it needs group M's render.json page and group F's home, which the build order (`L 等 M`) lands first.

## Task 1: blocks.js scanner and the table

**Files:**
- Modify: `scripts/blocks.js` — new: `load`, `scanSource`, `coversOf`, `table`, the table text, `--json`
- Read: `lib/shots.js` — `loadTargets(file)` (:193) and its `targets.src` Map of page → globs (:86, :99)
- Read: `lib/tracked.js` — `trackedFiles(root)` (:375) → `{ files }`
- Read: `lib/cli.js` — `parseArgsOrExit(prog, argv, options)` (:11)
- Read: `scripts/verify-map.js` — the script shape copied here
- Read: `tests/tmp.js` — `tmp(prefix)`
- Test: `tests/blocks.test.js`

**Interfaces:**
- Consumes: `loadTargets(file) → { targets } | { refusal } | null` and `targets.src: Map<string, string[]>` (lib/shots.js); `trackedFiles(root) → { files: string[] } | null` (lib/tracked.js)
- Produces: `load(root) → { targets } | { refusal: string } | null`; `scanSource(text) → { blocks: { name: string, line: number }[], routes: { route: string, line: number }[], dynamic: number }`; `coversOf(text) → { item: string, line: number }[]`; `table(root, targets) → { pages: { page: string, blocks: { block: string, where: string[], routes: string[], tests: string[] }[], routes: { route: string, where: string[] }[], covers: { block: string, test: string }[] }[], warnings: string[], skipped: string[] }`; `main(argv) → { text: string, code: number }`; `GENERATED_LINE = 2000`

**Flows:** none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/blocks.test.js`:

In `tests/blocks.test.js`, the whole file:

```js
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

const commit = (root, msg) =>
  execFileSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-qam', msg], { cwd: root });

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
```

2. Run it and watch it fail:

```sh
node --test tests/blocks.test.js
```

Expected: `Cannot find module '../scripts/blocks.js'`.

3. Write the minimal implementation.

In `scripts/blocks.js`, the whole file:

```js
#!/usr/bin/env node
'use strict';
// scripts/blocks.js: the page ↔ block ↔ route ↔ test table, generated from
// the source rather than written by hand (design 2026-11-27-station-v3 §10).
//
//   node scripts/blocks.js [--root <dir>] [--json]
//
// A page is a `.fankeel/render.json` page with `src`. Its blocks are the
// literal `data-block` attributes in the tracked files its `src` globs match;
// its routes are the `/station/…` literals passed as the first argument of a
// call (`fetch`, `getJson`, `usePoll`) in those files, and a block's routes
// are the ones named in the file that renders it. Its tests are the tracked
// test files whose header — the leading comments, blank lines and
// 'use strict' — carries `// covers: <page>#<block>`. A file with a line over
// GENERATED_LINE characters is a bundle and is not read; it is listed.
const fs = require('node:fs');
const path = require('node:path');
const { parseArgsOrExit } = require('../lib/cli.js');
const { loadTargets } = require('../lib/shots.js');
const { trackedFiles } = require('../lib/tracked.js');

const SOURCE = /\.(?:[cm]?[jt]sx?|html|vue|svelte)$/i;
const TEST = /\.(?:test|spec)\.[cm]?[jt]sx?$/i;
const GENERATED_LINE = 2000;
// `data-block="x"`, `='x'`, `={"x"}`, `={'x'}`, `={`x`}`; not `[data-block=…]`,
// which is a selector naming a block rather than rendering one.
const BLOCK = /(?<![[\w-])data-block=(?:"([^"]+)"|'([^']+)'|\{\s*(?:"([^"]+)"|'([^']+)'|`([^`$]+)`)\s*\})/g;
const BRACE = /(?<![[\w-])data-block=\{/g;
// A call — not a method, so `url.startsWith('/station/…')` in a server is not
// a fetch — whose first argument is a `/station/` literal.
const ROUTE = /(?<![.\w$])[A-Za-z_$][\w$]*\s*(?:<[^<>()]*>)?\(\s*(?:"(\/station\/[^"\n]*)"|'(\/station\/[^'\n]*)'|`(\/station\/[^`]*)`)(\s*\+)?/g;
const COVERS = /^\s*(?:\/\/|\/\*+|\*|#)\s*covers:\s*(.*?)\s*(?:\*\/)?\s*$/;
const HEADER = /^\s*(?:$|\/\/|\/\*|\*|#!|['"]use strict['"];?\s*$)/;
const ITEM = /^([A-Za-z0-9_-]+)#([^#]+)$/;

const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');
const lineAt = (text, i) => text.slice(0, i).split('\n').length;

function load(root) {
    return loadTargets(path.join(root, '.fankeel', 'render.json'));
}

function readText(root, rel) {
    try {
        return fs.readFileSync(path.join(root, rel), 'utf8');
    } catch (e) {
        if (e.code === 'ENOENT') return null;
        throw e;
    }
}

function scanSource(text) {
    const blocks = [];
    const routes = [];
    let braced = 0;
    for (const m of text.matchAll(BLOCK)) {
        if (m[3] || m[4] || m[5]) braced++;
        blocks.push({ name: m[1] || m[2] || m[3] || m[4] || m[5], line: lineAt(text, m.index) });
    }
    const dynamic = [...text.matchAll(BRACE)].length - braced;
    for (const m of text.matchAll(ROUTE)) {
        let route = (m[1] || m[2] || m[3]).replace(/\$\{[^}]*\}/g, '*');
        const q = route.indexOf('?');
        if (q >= 0) route = route.slice(0, q);
        else if (m[4] && route.endsWith('/')) route += '*';
        routes.push({ route, line: lineAt(text, m.index) });
    }
    return { blocks, routes, dynamic };
}

function coversOf(text) {
    const out = [];
    const lines = String(text).split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
        const m = COVERS.exec(lines[i]);
        if (m) {
            for (const item of m[1].split(/[\s,]+/).filter(Boolean)) out.push({ item, line: i + 1 });
            continue;
        }
        if (!HEADER.test(lines[i])) break;
    }
    return out;
}

function table(root, targets) {
    const found = trackedFiles(root);
    const files = found ? found.files.map((f) => String(f).replace(/\\/g, '/')) : [];
    const warnings = [];
    const skipped = [];
    const scans = new Map();
    const scanOf = (rel) => {
        if (scans.has(rel)) return scans.get(rel);
        const text = readText(root, rel);
        let s = null;
        if (text !== null && text.split('\n').some((l) => l.length > GENERATED_LINE)) {
            skipped.push(rel);
        } else if (text !== null) {
            s = scanSource(text);
            if (s.dynamic) warnings.push(rel + ': ' + s.dynamic + ' data-block value' + (s.dynamic === 1 ? '' : 's') + ' built at run time, not read');
        }
        scans.set(rel, s);
        return s;
    };
    // One match per distinct glob: render.json repeats the same globs on
    // most pages, and matchesGlob compiles its pattern on every call.
    const sources = files.filter((f) => SOURCE.test(f) && !TEST.test(f));
    const hits = new Map();
    const hitsOf = (g) => {
        if (!hits.has(g)) hits.set(g, new Set(sources.filter((f) => path.posix.matchesGlob(f, g))));
        return hits.get(g);
    };
    const pages = [];
    for (const [name, globs] of targets.src) {
        const page = { page: name, blocks: [], routes: [], covers: [] };
        const byBlock = new Map();
        const byRoute = new Map();
        for (const rel of sources) {
            if (!globs.some((g) => hitsOf(g).has(rel))) continue;
            const s = scanOf(rel);
            if (!s) continue;
            for (const r of s.routes) {
                if (!byRoute.has(r.route)) {
                    byRoute.set(r.route, { route: r.route, where: [] });
                    page.routes.push(byRoute.get(r.route));
                }
                byRoute.get(r.route).where.push(rel + ':' + r.line);
            }
            const here = [...new Set(s.routes.map((r) => r.route))];
            for (const b of s.blocks) {
                if (!byBlock.has(b.name)) {
                    byBlock.set(b.name, { block: b.name, where: [], routes: [], tests: [] });
                    page.blocks.push(byBlock.get(b.name));
                }
                const row = byBlock.get(b.name);
                row.where.push(rel + ':' + b.line);
                for (const r of here) if (!row.routes.includes(r)) row.routes.push(r);
            }
        }
        pages.push(page);
    }
    const byName = new Map(pages.map((p) => [p.page, p]));
    for (const rel of files) {
        if (!TEST.test(rel)) continue;
        const text = readText(root, rel);
        if (text === null) continue;
        for (const c of coversOf(text)) {
            const at = rel + ':' + c.line;
            const m = ITEM.exec(c.item);
            if (!m) {
                warnings.push(at + ': covers "' + c.item + '" is not <page>#<block>');
                continue;
            }
            const page = byName.get(m[1]);
            if (!page) {
                warnings.push(at + ': covers names page "' + m[1] + '", which has no src in render.json');
                continue;
            }
            page.covers.push({ block: m[2], test: at });
            const row = page.blocks.find((b) => b.block === m[2]);
            if (row) row.tests.push(at);
        }
    }
    return { pages, warnings, skipped };
}

function tableText(model) {
    const sum = (key) => model.pages.reduce((n, p) => n + p[key].length, 0);
    const cell = (list) => (list.length ? list.join(', ') : '—');
    const out = ['fankeel blocks — ' + plural(model.pages.length, 'page') + ', ' + plural(sum('blocks'), 'block')
        + ', ' + plural(sum('routes'), 'route') + ', ' + plural(sum('covers'), 'cover')];
    out.push('| page | block | where | routes | tests |', '|---|---|---|---|---|');
    for (const p of model.pages) {
        if (!p.blocks.length) out.push('| ' + p.page + ' | — | — | ' + cell(p.routes.map((r) => r.route)) + ' | — |');
        for (const b of p.blocks) out.push('| ' + p.page + ' | ' + b.block + ' | ' + cell(b.where) + ' | ' + cell(b.routes) + ' | ' + cell(b.tests) + ' |');
    }
    for (const w of model.warnings) out.push('warn: ' + w);
    if (model.skipped.length) {
        out.push('skipped: ' + plural(model.skipped.length, 'generated file') + ' (a line over ' + GENERATED_LINE + ' characters): ' + model.skipped.join(', '));
    }
    return out.join('\n');
}

function main(argv) {
    const { values } = parseArgsOrExit('blocks', argv, { root: { type: 'string' }, json: { type: 'boolean' } });
    const root = path.resolve(values.root || process.cwd());
    const loaded = load(root);
    if (!loaded) return { text: 'fankeel blocks: no .fankeel/render.json under ' + root + ', so there are no pages to read.', code: 0 };
    if (loaded.refusal) return { text: 'fankeel blocks: ' + loaded.refusal, code: 2 };
    const model = table(root, loaded.targets);
    if (values.json) return { text: JSON.stringify(model, null, 2), code: 0 };
    return { text: tableText(model), code: 0 };
}

if (require.main === module) {
    const r = main(process.argv.slice(2));
    process.stdout.write(r.text + '\n');
    process.exitCode = r.code;
}

module.exports = { load, scanSource, coversOf, table, tableText, main, GENERATED_LINE };
```

4. Run it and watch it pass:

```sh
node --test tests/blocks.test.js
```

Expected: 7 tests, 0 failures.

5. Commit:

```sh
git add scripts/blocks.js tests/blocks.test.js
git commit -m "feat: blocks.js — page, data-block, route and covers: table from source"
```

## Task 2: --affected, --range, and verify runs it on changed pages

**Files:**
- Modify: `scripts/blocks.js` — add `affected`, `affectedText`; `main` takes `--affected <page>` and `--range <a>..<b>`
- Read: `lib/shots.js` — `pagesTouched(targets, paths)` (:181)
- Read: `scripts/verify-map.js` — the `git diff --name-only --relative` call at :162-163, copied
- Modify: `skills/fankeel-verify/SKILL.md` — one sentence after `Leave it off a change with no screen behind it.`; the cost-figure paragraph under the claims table shortened to pay for it
- Read: `.fankeel/render.json` — group M's `v3-home` page, for the repository test
- Read: `tests/skill-size.test.js` — the 20600-byte `fankeel-verify` cap (:24), kept
- Read: `tests/skills.test.js` — :1226-1231 asserts the claims-table row, not the paragraph this shortens
- Read: `tests/stage-registry.test.js` — checks the stage skills against `skills/registry.json`; run after the SKILL.md edit
- Test: `tests/blocks.test.js`

**Interfaces:**
- Consumes: `table(root, targets)`, `load(root)`, `tableText(model)` from Task 1; `pagesTouched(targets, paths) → string[]` (lib/shots.js); `v3 render pages` from group M (`.fankeel/render.json` page `v3-home`)
- Produces: `affected(model, page) → { page: string, gone: { block: string, test: string }[], guards: { block: string, test: string }[], unguarded: string[] } | null`; `affectedText(a) → string`, first line `fankeel blocks --affected <page> — <n> gone, <n> guarded, <n> unguarded`, then `gone: <page>#<block> — <test>:<line>` lines; `blocks.js --affected <page>` and `blocks.js --range <a>..<b>` exit 1 when a `gone:` line is printed, 2 on an unknown page or an unreadable range, 0 otherwise

**Flows:** none

**Dispatch:** implementer, sonnet — the plan carries the code and the skill text; transcription plus tests.

1. Write the failing tests.

In `tests/blocks.test.js`, append:

```js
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
```

In `tests/blocks.test.js`, append as well:

```js
test('fankeel-verify runs blocks.js over the range and reads gone: as a defeated row', () => {
  const flat = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-verify', 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');
  assert.match(flat, /Leave it off a change with no screen behind it\. Each changed page: `node <plugin>\/scripts\/blocks\.js --range <base>\.\.HEAD` lists tests guarding a removed block; a `gone:` line is a defeated row\./);
});
```

2. Run them and watch them fail:

```sh
node --test tests/blocks.test.js
```

Expected: the six new script tests fail on `blocks: unknown argument --affected` / `--range` (the repository one on `--affected`), and the fankeel-verify test fails on the missing sentence.

3. Write the implementation.

In `scripts/blocks.js`, extend the header comment's command list with the two new forms:

```js
//   node scripts/blocks.js [--root <dir>] [--json]
//   node scripts/blocks.js [--root <dir>] --affected <page>
//   node scripts/blocks.js [--root <dir>] --range <a>..<b>
//
// `--affected` prints the page's covers whose block its source no longer has
// (`gone:`): a test guarding a removed or renamed block. It exits 1 when there
// is one. `--range` does that for every page whose `src` the range's changed
// paths reach (`pagesTouched`, lib/shots.js), as verify-map.js picks features.
```

In `scripts/blocks.js`, change the requires to:

```js
const { execFileSync } = require('node:child_process');
const { loadTargets, pagesTouched } = require('../lib/shots.js');
```

In `scripts/blocks.js`, add above `main`:

```js
function affected(model, page) {
    const p = model.pages.find((x) => x.page === page);
    if (!p) return null;
    const have = new Set(p.blocks.map((b) => b.block));
    return {
        page,
        gone: p.covers.filter((c) => !have.has(c.block)),
        guards: p.covers.filter((c) => have.has(c.block)),
        unguarded: p.blocks.filter((b) => !b.tests.length).map((b) => b.block),
    };
}

function affectedText(a) {
    const out = ['fankeel blocks --affected ' + a.page + ' — ' + a.gone.length + ' gone, ' + a.guards.length + ' guarded, ' + a.unguarded.length + ' unguarded'];
    for (const c of a.gone) out.push('gone: ' + a.page + '#' + c.block + ' — ' + c.test);
    for (const c of a.guards) out.push('guards: ' + a.page + '#' + c.block + ' — ' + c.test);
    if (a.unguarded.length) out.push('unguarded: ' + a.unguarded.map((b) => a.page + '#' + b).join(', '));
    if (a.gone.length) out.push('', 'A gone: test covers a block this page no longer renders: point its covers: line at the new name, or retire the test.');
    return out.join('\n');
}
```

In `scripts/blocks.js`, replace `main` with:

```js
function main(argv) {
    const { values } = parseArgsOrExit('blocks', argv, {
        root: { type: 'string' }, json: { type: 'boolean' }, affected: { type: 'string' }, range: { type: 'string' },
    });
    const root = path.resolve(values.root || process.cwd());
    const asked = values.affected !== undefined || values.range !== undefined;
    const loaded = load(root);
    if (!loaded) return { text: 'fankeel blocks: no .fankeel/render.json under ' + root + ', so there are no pages to read.', code: asked ? 2 : 0 };
    if (loaded.refusal) return { text: 'fankeel blocks: ' + loaded.refusal, code: 2 };
    const model = table(root, loaded.targets);
    if (values.affected !== undefined) {
        const a = affected(model, values.affected);
        if (!a) return { text: 'fankeel blocks: render.json has no page "' + values.affected + '" with a src; it has ' + model.pages.map((p) => p.page).join(', '), code: 2 };
        return { text: affectedText(a), code: a.gone.length ? 1 : 0 };
    }
    if (values.range !== undefined) {
        let changed;
        try {
            changed = execFileSync('git', ['diff', '--name-only', '--relative', values.range],
                { windowsHide: true, cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split(/\r?\n/).filter(Boolean);
        } catch (e) {
            return { text: 'fankeel blocks: git could not read ' + values.range, code: 2 };
        }
        const pages = pagesTouched(loaded.targets, changed);
        if (!pages.length) return { text: 'fankeel blocks --range ' + values.range + " — no render.json page's src reaches the changed paths", code: 0 };
        const all = pages.map((p) => affected(model, p));
        return { text: all.map(affectedText).join('\n\n'), code: all.some((a) => a.gone.length) ? 1 : 0 };
    }
    if (values.json) return { text: JSON.stringify(model, null, 2), code: 0 };
    return { text: tableText(model), code: 0 };
}
```

In `scripts/blocks.js`, replace the exports line with:

```js
module.exports = { load, scanSource, coversOf, table, tableText, affected, affectedText, main, GENERATED_LINE };
```

In `skills/fankeel-verify/SKILL.md`, replace the paragraph that begins `A figure here has broken three ways` (lines 63-67) with:

```md
A figure here has broken three ways on this repository alone: a report's own
number cut to ten by a piped `head`, a regex that miscounted twice, and a
number retyped from memory. The row above stops all three: the evidence cell
is the command's own output.
```

In `skills/fankeel-verify/SKILL.md`, under `## The adversary`, replace the line `Leave it off a change with no screen behind it.` (line 288) with:

```md
Leave it off a change with no screen behind it.
Each changed page: `node <plugin>/scripts/blocks.js --range <base>..HEAD` lists
tests guarding a removed block; a `gone:` line is a defeated row.
```

4. Run them and watch them pass, then the size cap:

```sh
node --test tests/blocks.test.js tests/skill-size.test.js tests/skills.test.js tests/stage-registry.test.js
node -e "console.log(require('fs').statSync('skills/fankeel-verify/SKILL.md').size)"
```

Expected: 14 tests in tests/blocks.test.js, 0 failures in all three files, and a size of 20571 (cap 20600). If the repository test fails on `render.json gives v3-home a src`, group M has not landed: stop and report it rather than editing render.json. Over the size cap means a line was added elsewhere: stop and report it; do not edit tests/skill-size.test.js, which group J owns.

5. Commit:

```sh
git add scripts/blocks.js skills/fankeel-verify/SKILL.md tests/blocks.test.js
git commit -m "feat: blocks.js --affected and --range name tests guarding a gone block; verify runs it"
```

## Coverage

| promise | task |
|---|---|
| `scripts/blocks.js` builds the table from three sources: page `data-block`, component `fetch('/station/…')`, and a test-file `// covers: <page>#<block>` header. | Task 1 |
| `blocks.js --affected <page>` lists the tests that guard a removed or renamed block. | Task 2 |
| `skills/fankeel-verify/SKILL.md` runs it on changed pages. | Task 2 |
| Removing a `data-block` makes `blocks.js --affected` name the test that covers it | Task 2 — `removing a data-block makes --affected name the test that covers it, and exit 1` |
