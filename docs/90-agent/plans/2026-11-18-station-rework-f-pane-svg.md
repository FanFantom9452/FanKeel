---
status: design-intent
last_verified: 2026-11-18
---

# Pane ask row, one-row foot and pane-svg type diagnostics Implementation Plan

**Goal:** The Desktop Pane overview opens with one row — what is on you, and a pressable Remote Control chip at its right end — its foot keeps only Open station and EN, the main row no longer carries 遠端, the donuts can skip their sweep once played, and `hooks/pane-svg.ts` comes out of `tsc` with only the four config diagnostics left, each one justified in the file.
**Architecture:** `askSvg` is a new drawing in `hooks/pane-svg.ts`; `paneParts` puts it first on a Client's overview as hit layer `remote` (engine element `hit-remote`) and stops drawing the gate block there, since the ask row carries it. `footSvg` loses its chip row and is exported. `paneParts` takes `more.swept` and `more.remoteOpening` from `hooks/pane.ts` (group G keeps both in its state). Task 2 narrows every `noUncheckedIndexedAccess` index read without changing one drawn character, and a before/after JSON diff proves that. Task 3 takes `· 遠端` off `mainRow` in `hooks/pane-status.ts` and the two foot words nothing draws any more off `hooks/pane-lang.ts`.
**Tech Stack:** TypeScript run by Node's type stripping (node >=22.13, `package.json` engines; v24.21.0 here), tests `node --test`, no dependencies; `tsc` only from `station-ui/node_modules/.bin/tsc` against `.claude-plugin/types/tsconfig.json`.
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md)
**Planned at:** d33c7abd4

## Global Constraints

- `CONTRIBUTING.md` stands in for CLAUDE.md (map.md tree: "it stands in for CLAUDE.md and AGENTS.md, which this repository does not have"). Report only checks you actually ran; a check you could not run goes under `Not run:` with its reason and is not a pass.
- `package.json`: `"engines": { "node": ">=22.13" }`, no `dependencies` and no `devDependencies` — add none.
- `hooks/*.ts` run under Node's type stripping (tests load them with `import(pathToFileURL(...'.ts'))`, `tests/pane-svg.test.js:7`): erasable syntax only — no `enum`, no `namespace`, no parameter properties; imports keep their `.ts` extension.
- No engine call in `hooks/pane-svg.ts`, `hooks/pane-status.ts` or `hooks/pane-lang.ts` (their header comments): all three must import under plain node.
- `SVG_MAX = 131072` (`hooks/pane-svg.ts:16`); one cell is 8px, a Pane of 41 columns is 328px; one Pane row `ROW_PX = 16`, and a drawing a hit layer sits over is a whole number of rows tall (`rowsOf`, `whole`).
- Every word drawn goes through `say()` and exists in both `ZH` and `EN` of `hooks/pane-lang.ts` (`EN: Record<Word, string>`); `BOTH` is derived, never hand-listed except `BOTH_OWN`.
- Tests: `node --test`, one file per module or behaviour (map.md tree, `tests/`); a dispatched implementer runs only its own task's test files, never the full suite.
- Colours already on the Pane only: `WHERE`, `LIT`, `LINE`, `DIM`, `GUARD`, `CONNECTED`, `INK`, `WHERE_HI`, `WHERE_LO`; held down wins over under the pointer (`stateOf`), under the pointer 1px up, held down 1px down (`lift`).
- Tasks run in order 1, 2, 3: Task 2's before/after snapshot reads `statusRows`, which Task 3 changes.
- Release: a code change bumps the version with `node scripts/version.js` from the source repo at land (memory, not this group's task).

## Risks

- `tests/pane-svg.test.js`, `tests/pane-foot-labels.test.js` and `tests/pane.test.js` pin the old two-row foot and an overview without the ask row (`tests/pane-svg.test.js:517,851-874,934-956`, `tests/pane-foot-labels.test.js:22-56`, `tests/pane.test.js:1728-1736`) — Task 1 — step 1 rewrites each to the new shape and step 8 runs the three files whole; a test there that no step names and that turns red gets the same treatment (assert the new shape, drop the old) and is named in the report.
- Once `· 遠端` leaves `mainRow`, a terminal Pane (no Client, so no ask row) shows Remote Control nowhere — Task 3 — accepted (design §4 after-pane `pane-task` reads `主對話 · opus 5.5 · high`), no interface change; the remoteOf tests (`tests/pane.test.js:861-990`, `tests/pane-svg.test.js:749-821`) read the Desktop ask row's chip instead, and `tests/pane.test.js:93-98,525,1282,1340` and `tests/overview-parity.test.js:76-82` drop the mark.
- `tests/pane.test.js:525` counts 23 rows, one of them a lone `遠端` row in the task block (that fixture's main has no model and no spend, so `mainRow` drew the mark alone) — Task 3 — Task 3 sets 22; if the run gives another count, the run's count goes in and the comment names the row that went.
- `$.command.run` opening Remote Control is unmeasured (survey `unknown:`) — Task 1 — Task 1 only emits `{ press: 'remote' }`; what the press does is group G's.
- The TODO says 43 diagnostics; `tsc` at d33c7abd4 prints 90 for `hooks/pane-svg.ts`: 4 TS5097 and 86 index reads, of which 20 sit in the old `footSvg` (lines 786-860) that Task 1 deletes and 66 are mapped one by one to the narrowings in Task 2 step 3 — Task 2 — Task 2 counts again first and works from that list, since Task 1 shifts line numbers.
- The four TS5097 come from `.claude-plugin/types/tsconfig.json` lacking `allowImportingTsExtensions`, a file no group owns; removing the `.ts` extension would break Node's type stripping — Task 2 — Task 2 leaves them with a comment above the imports giving that reason.
- A narrowing that changes a fallback could change a drawing — Task 2 — Task 2 writes a JSON of fixed drawings before its first edit and diffs it after.

## Task 1: The ask row, the one-row foot and the donut `swept` flag

**Flows:** F10

**Files:**
- Modify: `hooks/pane-svg.ts:185-1181` — `Act` gains `{ press: 'remote' }`; new `AskIn`, `askBox`, `askSvg`; `footSvg` one row and exported, `EFFORTS`, `FootIn`, `midPx` deleted; `dnDoc`, `todoSvg`, `spendSvg` take `swept`; `paneParts` takes `more.swept` and `more.remoteOpening`, puts the ask row first on a Client's overview and skips the gate block there
- Modify: `hooks/pane-lang.ts` — `pend.*` words in `ZH` and `EN`
- Read: `hooks/pane-status.ts` — `StatusInput` (`id`, `tab`, `remote`, `opening`), `Row`, `Seg`, `CONNECTED`, `GUARD`; the gate block's rows (`row('gate', ...)`, `:695`)
- Read: `hooks/pane-bar.ts` — `secondsLeft(until, now)`, `DIM`
- Read: `.fankeel/build/2026-11-18-station-rework/mockup-pane.html` — `data-block="pane-ask"` (chip at x 232, 96 wide at 41 columns; gate hit 0–224) and `pane-foot`
- Test: `tests/pane-svg-ask.test.js`
- Test: `tests/pane-svg.test.js` — (`:516-517`, `:851-874`, `:934-956`) the layer ids gain `remote`, the gate is the ask row's second target, the foot test becomes one row
- Test: `tests/pane-foot-labels.test.js` — (`:22-56`) the four foot tests become the one-row foot
- Test: `tests/pane.test.js` — (`:1728-1736`) the Desktop `遠端 ?` foot title becomes the chip's 不明

**Interfaces:**
- Consumes: none
- Produces: `askSvg` — `export function askSvg(a: AskIn, w: number, o?: { lang?: Lang; mark?: Mark }): string` with `export type AskIn = { gate: { label: string; secs: number; whole?: number } | null; remote: 'on' | 'off' | 'unknown' | 'opening' }`: the 共用介面 shape `askSvg(a, w)` plus an optional third argument and an optional `gate.whole` (seconds of the whole wait; `secs < 0` means the wait is unread and no seconds are drawn)
- Produces: `Act` `{ press: 'remote' }` — a new member of the `Act` union; on a Client's overview `parts[0]` is `{ id: 'remote', cells: 2, hits: [chip { press: 'remote' }, gate { press: 'station', to: '#/s/<id>/gate' }?] }` (engine element `hit-remote`)
- Produces: `more.swept` — `paneParts(input, rows, more)` with `more.swept?: boolean`: no donut carries `DN_CSS`; also `todoSvg(..., mark?, swept = false)` and `spendSvg(cats, cols, lang, { ..., swept?: boolean })`
- Produces: `more.remoteOpening` — `paneParts(input, rows, more)` with `more.remoteOpening?: boolean`: the chip reads 開啟中…
- Produces: `footSvg` — `export function footSvg(station: Seg | null, next: Seg | null, idle: string, cols: number, lang?: Lang, mark?: Mark, opening?: boolean): { source: string; hits: Hit[] }`

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing tests.

In `tests/pane-svg-ask.test.js`, write:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name + '.ts')).href);
const NOW = Date.parse('2026-11-18T06:00:00.000Z');
const M = 60000;
const entry = {
    task: 'Pane 遠端 chip 移到 overview', stage: 'design', active: true,
    route: ['survey', 'design', 'plan', 'build', 'verify', 'land'],
    clock: { survey: [NOW - 31 * M, NOW - 19 * M], design: [NOW - 19 * M, null] },
    updated: new Date(NOW - M).toISOString(),
};
const words = (source) => [...source.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
const seg = (text) => ({ text });
const gateRows = [{ block: 'gate', segs: [seg('▌'), seg('gate 在等 · 已等 240 秒')] }, { block: 'gate', segs: [seg(' '), seg('照這 8 張 mockup 做嗎？')] }];
const footRows = [{ block: 'foot', segs: [] }, { block: 'foot', segs: [seg('▌'), { text: '開啟 station', press: 'station', to: '#/s/x' }, seg(' '), { text: '換語言：中→EN', press: 'lang' }] }];
const base = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW, tab: 'overview', station: 'http://127.0.0.1:28888/', remote: true, version: '0.238.2', main: { model: 'opus 5.5', effort: 'high', spend: null } };
const GATE = { until: NOW + 180000, at: NOW - 60000 };
const parts = async (over = {}, more = {}, rows = [...gateRows, ...footRows]) =>
    (await load('pane-svg')).paneParts(Object.assign({}, base, over), rows, Object.assign({ client: true, gate: GATE }, more));

test('askSvg: the gate at the left with its ring, words and seconds, the remote chip at the right end, two rows tall', async () => {
    const { askSvg } = await load('pane-svg');
    const s = askSvg({ gate: { label: 'gate 在等', secs: 180, whole: 240 }, remote: 'on' }, 328);
    assert.match(s, /^<svg [^>]*width="328" height="32"/);
    assert.deepEqual(words(s), ['gate 在等', '還 180 秒', '遠端', '已連']);
    // 180 of 240 seconds left: 0.75 of a ring of 40.8.
    assert.match(s, /stroke="#d7af5f" stroke-width="2\.5" stroke-dasharray="30\.6 40\.8"/);
    assert.match(s, /<rect x="232\.5" y="4\.5" width="95" height="23"/);
    assert.match(s, /<circle cx="[\d.]+" cy="16" r="3" fill="#87af5f"\/>/);
    // The wait unread: a full ring and no seconds.
    const unread = askSvg({ gate: { label: 'gate 在等', secs: -1 }, remote: 'on' }, 328);
    assert.match(unread, /stroke-dasharray="40\.8 40\.8"/);
    assert.deepEqual(words(unread), ['gate 在等', '遠端', '已連']);
});

test('askSvg: nothing on you says so; the chip reads 未連, 不明 and 開啟中… with its own mark; en has no Chinese', async () => {
    const { askSvg } = await load('pane-svg');
    assert.deepEqual(words(askSvg({ gate: null, remote: 'off' }, 328)), ['沒有要你處理的', '遠端', '未連']);
    const unknown = askSvg({ gate: null, remote: 'unknown' }, 328);
    assert.deepEqual(words(unknown).slice(-1), ['不明']);
    assert.match(unknown, /stroke-dasharray="1\.5 1\.5"/);
    assert.deepEqual(words(askSvg({ gate: null, remote: 'opening' }, 328)).slice(-1), ['開啟中…']);
    const en = askSvg({ gate: null, remote: 'on' }, 328, { lang: 'en' });
    assert.deepEqual(words(en), ['Nothing needs you', 'remote', 'on']);
    assert.doesNotMatch(en, /[一-鿿]/);
});

test('paneParts: on a Client overview the ask row is the first part, hit layer remote — the chip at 0, the gate at 1 — and the gate block is not drawn again', async () => {
    const ps = await parts();
    const ask = ps[0];
    assert.equal(ask.id, 'remote');
    assert.equal(ask.cells, 2);
    assert.deepEqual(ask.hits[0].act, { press: 'remote' });
    assert.equal(ask.hits[0].x, 232);
    assert.equal(ask.hits[0].w, 96);
    assert.deepEqual(ask.hits[1].act, { press: 'station', to: '#/s/x/gate' });
    assert.ok(ask.hits[1].x + ask.hits[1].w <= ask.hits[0].x);
    assert.ok(ask.alt.includes('照這 8 張 mockup 做嗎？'), ask.alt);
    assert.equal(ps.filter((p) => 'rows' in p && p.rows.some((r) => r.block === 'gate')).length, 0);
    assert.equal(ps.slice(1).filter((p) => p.source && p.source.includes('gate 在等')).length, 0);
});

test('paneParts: no gate is 沒有要你處理的 and one hit; remote false, null, absent and opening each read their word', async () => {
    const none = (await parts({}, { gate: null }, footRows))[0];
    assert.equal(words(none.source)[0], '沒有要你處理的');
    assert.equal(none.hits.length, 1);
    assert.ok(words((await parts({ remote: false }))[0].source).includes('未連'));
    assert.ok(words((await parts({ remote: null }))[0].source).includes('不明'));
    assert.ok(words((await parts({ remote: undefined }))[0].source).includes('不明'));
    assert.ok(words((await parts({}, { remoteOpening: true }))[0].source).includes('開啟中…'));
});

test('paneParts: the chip lights under the pointer and 1px up; another tab, or no Client, draws no ask row', async () => {
    const lit = (await parts({}, { mark: { hover: { id: 'remote', at: 0 }, down: null } }))[0].source;
    assert.match(lit, /<rect x="232\.5" y="3\.5" width="95" height="23" rx="3\.5" fill="#8a8a8a" fill-opacity="0\.2"/);
    assert.ok(!(await parts({ tab: 'agents' })).some((p) => p.id === 'remote'));
    assert.ok(!(await parts({}, { client: false })).some((p) => p.id === 'remote'));
});

test('footSvg: one row — Open station and EN only; no model, effort, remote or version', async () => {
    const foot = (await parts()).find((p) => p.id === 'foot');
    assert.match(foot.source, /^<svg [^>]*height="32"/);
    assert.equal(foot.cells, 2);
    assert.deepEqual(foot.hits.map((h) => [h.key, h.y, h.h]), [['s', 0, 32], ['l', 0, 32]]);
    assert.ok(!foot.source.includes('class="lv'));
    assert.ok(!foot.source.includes('<title>遠端'));
    assert.ok(!words(foot.source).includes('v0.238.2'));
    assert.equal(foot.source.split('class="solid"').length - 1, 1);
    const at = async (mark, over = {}) => (await parts(over, { mark })).find((p) => p.id === 'foot').source;
    assert.match(await at({ hover: { id: 'foot', at: 0 }, down: null }), /class="solid" x="[\d.]+" y="1" [^>]*fill="#a8a8a8"/);
    assert.match(await at({ hover: null, down: { id: 'foot', at: 0 } }), /class="solid" x="[\d.]+" y="3" [^>]*fill="#767676"/);
    assert.match(await at({ hover: { id: 'foot', at: 0 }, down: null }, { opening: true }), /class="solid" x="[\d.]+" y="2" [^>]*fill="#767676"/);
    const { footSvg } = await load('pane-svg');
    const idle = footSvg(null, { text: '換語言：中→EN', press: 'lang' }, 'station 未啟動', 41);
    assert.deepEqual(idle.hits.map((h) => h.key), ['l']);
    assert.ok(words(idle.source).includes('/fankeel'));
});

test('swept: a donut drawn once more carries no sweep style, through todoSvg, spendSvg and paneParts', async () => {
    const { todoSvg, spendSvg } = await load('pane-svg');
    const todos = [{ state: 'ready' }, { state: 'blocked' }];
    assert.ok(todoSvg(todos, 'p', true, 41).source.includes('dn-sweep'));
    assert.ok(!todoSvg(todos, 'p', true, 41, 'zh', undefined, true).source.includes('dn-sweep'));
    const cats = { main: { usd: 1.25, share: 100 }, foreground: null, background: null, workflow: null };
    assert.ok(spendSvg(cats, 41, 'zh').source.includes('dn-sweep'));
    assert.ok(!spendSvg(cats, 41, 'zh', { swept: true }).source.includes('dn-sweep'));
    const todoRows = [{ block: 'todo', segs: [seg('▌'), seg('待辦')] }];
    const sweeps = (ps) => ps.some((p) => p.source && p.source.includes('dn-sweep'));
    assert.ok(sweeps(await parts({ todos }, {}, todoRows)));
    assert.ok(!sweeps(await parts({ todos }, { swept: true }, todoRows)));
});
```

Then move the tests that pin the old foot and overview to the new shape.

In `tests/pane-foot-labels.test.js`, replace the four foot tests — from `test('the foot is two rows: 模型 思考 遠端` through the closing `});` of `test('at 232px a long model name is cut in its middle` — with:

```js
test('design §4: the foot is one row, 監控站 and EN, its hits on it; no 模型, 思考, 遠端 or version', async () => {
    const f = await foot({});
    assert.match(f.source, /^<svg [^>]*height="32"/);
    assert.equal(f.cells, 2);
    for (const w of ['監控站', 'EN']) assert.ok(words(f.source).includes(w), w);
    for (const w of ['模型', 'opus 5.5', '思考', '遠端', 'v0.240.0']) assert.ok(!words(f.source).includes(w), w);
    assert.deepEqual(f.hits.map((h) => [h.key, h.y, h.h]), [['s', 0, 32], ['l', 0, 32]]);
    assert.ok(!f.source.includes('class="lv'));
});

test('no station is a dashed slot that says /fankeel', async () => {
    const off = await foot({ station: null });
    assert.deepEqual(off.hits.map((h) => h.key), ['l']);
    assert.ok(words(off.source).includes('/fankeel'));
});

test('at 232px a long model name changes nothing in the foot: EN stays and no width is negative', async () => {
    const f = await foot({ cols: 29, main: { model: 'claude-opus-5-5[1m]', effort: 'xhigh', spend: null } });
    assert.ok(words(f.source).includes('EN'));
    assert.ok(!/width="-/.test(f.source));
});
```

In `tests/pane-svg.test.js`, in `test('every Client hit layer lies over its Svg row for row`, replace the `// F12: the overview counts the plan steps` comment and the `assert.deepEqual(found.map(...` line under it with:

```js
    // F12: the overview counts the plan steps in the summary row, so its tasks block and that fold head are gone.
    // design §4: the ask row, hit layer remote, is the overview's first part, under the tab bar.
    assert.deepEqual(found.map((l) => l.client.props.id), ['tabs', 'remote', 'jump-task', 'jump-limits', 'cards', 'foot']);
```

In `tests/pane-svg.test.js`, in the test that starts `test('F2, F5-F8: an overview block with a jump`, replace its first line with:

```js
test('F2, F5-F8: an overview block with a jump is one drawing with its › and one target, a tab; on a Client the gate is the ask row\'s second target; the clash has none', async () => {
```

In `tests/pane-svg.test.js`, in the same test, replace the line `assert.deepEqual(by('jump-gate').hits[0].act, { press: 'station', to: '#/s/abc/gate' });` with:

```js
    assert.deepEqual(by('remote').hits[1].act, { press: 'station', to: '#/s/abc/gate' });
    assert.ok(!by('jump-gate'), 'a Client overview draws the gate in the ask row only');
```

In `tests/pane-svg.test.js`, in the same test, replace `for (const id of ['jump-gate', 'jump-away', 'jump-task']) {` with:

```js
    for (const id of ['jump-away', 'jump-task']) {
```

In `tests/pane-svg.test.js`, replace the test that starts `test('§4 foot: two rows — the model chip` (through its closing `});`) with:

```js
test('§4 foot: one row — the two buttons only; no model chip, effort bar, remote chip or version', async () => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const base = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW, station: 'http://127.0.0.1:28888/', version: '0.238.2', main: { model: 'opus 5.5', effort: 'medium', spend: null }, remote: true };
    const foot = (over, mark) => {
        const input = Object.assign({}, base, over);
        return paneParts(input, statusRows(input), { client: true, mark }).find((p) => p.id === 'foot');
    };
    const rest = foot({});
    assert.match(rest.source, /^<svg [^>]*height="32"/);
    assert.deepEqual(rest.hits.map((h) => [h.key, h.y]), [['s', 0], ['l', 0]]);
    assert.ok(!rest.source.includes('class="lv'));
    assert.ok(!words(rest.source).includes('v0.238.2'));
    assert.ok(!rest.source.includes('<title>遠端'));
    assert.equal(rest.source.split('class="solid"').length - 1, 1);
    assert.match(foot({}, { hover: { id: 'foot', at: 0 }, down: null }).source, /class="solid" x="[\d.]+" y="1" [^>]*fill="#a8a8a8"/);
    assert.match(foot({}, { hover: null, down: { id: 'foot', at: 0 } }).source, /class="solid" x="[\d.]+" y="3" [^>]*fill="#767676"/);
    assert.match(foot({ opening: true }, { hover: { id: 'foot', at: 0 }, down: null }).source, /class="solid" x="[\d.]+" y="2" [^>]*fill="#767676"/);
    assert.match(foot({}, { hover: { id: 'foot', at: 1 }, down: null }).source, /fill-opacity="0.2" stroke="#8a8a8a" stroke-width="1"/);
});
```

In `tests/pane.test.js`, replace the test that starts `test('§4: remoteOf with no config directory to read is null, and the Desktop foot draws 遠端 ?` (through its closing `});`) with:

```js
test('§4: remoteOf with no config directory to read is null, and the Desktop ask row\'s chip reads 遠端 不明, not 未連', async () => {
    const hooks = await wired();
    const { $, log } = fake({ files: entryFile(live) });
    desktop($);
    await hooks['session.start']($, {}, async () => ({}));
    await log.ticks[0].fn();
    const svg = nodes(await hooks['ui.render']($, DESK)).find((n) => n.tag === 'Svg' && n.props.source.includes('>遠端</text>'));
    assert.ok(svg && svg.props.source.includes('>不明</text>') && !svg.props.source.includes('>未連</text>'), svg && svg.props.source);
});
```

2. Run them and watch them fail.

```sh
node --test tests/pane-svg-ask.test.js tests/pane-svg.test.js tests/pane-foot-labels.test.js tests/pane.test.js
```

Expected: every test in `tests/pane-svg-ask.test.js` fails — `askSvg` and `footSvg` are not exported, `pend.*` words do not exist. In the other three files the rewritten one-row foot tests, the layer-id test, the F2/F5-F8 test and the 不明 chip test fail (the foot is still 64px, there is no `remote` layer, the gate is still `jump-gate`); the `/fankeel` slot and 232px tests and every test no step touched pass.

3. Add the words.

In `hooks/pane-lang.ts`, in `ZH`, after the `'spend.nobody'` line, add:

```ts
  // hooks/pane-svg.ts askSvg (design §4, F10): the overview's first row — nothing on you, the remote chip's states,
  // and what its two targets say to a reader.
  'pend.none': '沒有要你處理的',
  'pend.on': '已連',
  'pend.off': '未連',
  'pend.remoteSay': '遠端{s}。按一下開 Remote Control',
  'pend.gateSay': '{w}，還 {n} 秒。打開 station 的關卡頁',
```

In `hooks/pane-lang.ts`, in `EN`, after the `'spend.nobody'` line, add:

```ts
    'pend.none': 'Nothing needs you',
    'pend.on': 'on',
    'pend.off': 'off',
    'pend.remoteSay': 'Remote {s}. Press to open Remote Control',
    'pend.gateSay': '{w}, {n}s left. Open the gate page in the station',
```

4. Add the press.

In `hooks/pane-svg.ts`, replace the `export type Act = ...` line with:

```ts
export type Act = { press: 'fold'; fold: Fold } | { press: 'lang' } | { press: 'station'; to: string } | { press: 'tab'; tab: Tab } | { press: 'agent'; id: string } | { press: 'spend'; cat: string | null } | { press: 'remote' }
```

5. Let a donut skip its sweep.

In `hooks/pane-svg.ts`, replace the `const dnDoc = ...` line with:

```ts
// `swept` (hooks/pane.ts remembers a donut it has drawn) leaves the sweep out: the arcs are drawn at rest.
const dnDoc = (W: number, h: number, b: string, swept = false): string => svgDoc(W, rowsOf(h) * ROW_PX, (SWEEP && !swept ? DN_CSS : '') + b)
```

In `hooks/pane-svg.ts`, change the `todoSvg` signature to end in `mark?: Mark, swept = false)`, and its two `dnDoc(W, DN_H, b)` / `dnDoc(W, h, b)` calls to:

```ts
    return { source: dnDoc(W, DN_H, b, swept), alt: `TODO ${none}`, hits }
```

In `hooks/pane-svg.ts`, the second:

```ts
  return { source: dnDoc(W, h, b, swept), alt: `TODO ${todoCount(total, lang)}：${said.join('、')}`, hits }
```

In `hooks/pane-svg.ts`, change the `spendSvg` options type to `o: { pick?: boolean; sel?: string | null; mark?: Mark; swept?: boolean } = {}`, and its return line to:

```ts
  return { source: dnDoc(W, h, b, !!o.swept), alt: `${say(lang, 'spend.head')} ${head}：${said.join('；')}`, head, hits }
```

6. Replace the foot. In `hooks/pane-svg.ts`, delete `midPx`, the foot comment, `EFFORTS`, `FootIn` and `footSvg` (from `// \`s\` cut in its middle` down to the `}` before `// What a pill says after its name`) and put in their place:

```ts
// design §4, F10 (mockup-pane.html data-block pane-ask): the overview's first row, two rows tall. At the left what
// is on you: the gate — a GUARD rail, gateSvg's ring (full where the whole wait is unknown), the words, the seconds
// left (none where `secs` is below 0, the wait unread) and a › since a press opens its station page — or
// 沒有要你處理的 in grey. At the right end the Remote Control chip, a press: its icon, 遠端, a CONNECTED dot while
// connected, a hollow ring not or while opening, a dashed ring unread, and the state's word. `o.mark` lights the
// targets of the `remote` hit layer (the engine's element hit-remote): the chip at 0, the gate at 1.
export type AskIn = { gate: { label: string; secs: number; whole?: number } | null; remote: 'on' | 'off' | 'unknown' | 'opening' }
const ASK_H = 2 * ROW_PX
// The chip's place at the right end of `w` px and its state's word.
function askBox(a: AskIn, w: number, lang?: Lang): { chipX: number; chipW: number; word: string } {
  const word = a.remote === 'opening' ? say(lang, 'foot.opening') : a.remote === 'unknown' ? say(lang, 'band.remoteUnknown') : say(lang, a.remote === 'on' ? 'pend.on' : 'pend.off')
  const chipW = 8 + 16 + px(say(lang, 'band.remote')) + 6 + 6 + 4 + px(word) + 8
  return { chipX: w - chipW, chipW, word }
}
export function askSvg(a: AskIn, w: number, o: { lang?: Lang; mark?: Mark } = {}): string {
  const { lang, mark } = o
  const { chipX, chipW, word } = askBox(a, w, lang)
  const room = chipX - 8
  let b = ''
  const g = a.gate
  if (g) {
    const gs = stateOf(mark, 'remote', 1)
    if (gs) b += `<rect x="0" y="2" width="${r1(room)}" height="28" rx="3" fill="${WHERE}" fill-opacity="${tintOf(gs, 0)}"/>`
    const share = g.whole !== undefined && g.whole > 0 && g.secs >= 0 ? Math.min(1, g.secs / g.whole) : 1
    const r = 6.5
    const c = 2 * Math.PI * r
    b += `<rect x="0" y="6" width="3" height="20" fill="${GUARD}"/>`
    b += `<circle cx="18" cy="16" r="${r}" fill="none" stroke="${DIM}" stroke-width="2.5"/>`
    b += `<circle cx="18" cy="16" r="${r}" fill="none" stroke="${GUARD}" stroke-width="2.5" stroke-dasharray="${r1(c * share)} ${r1(c)}" transform="rotate(-90 18 16)"/>`
    const end = room - GO_PX
    const secs = g.secs >= 0 ? say(lang, 'band.left', { n: g.secs }) : ''
    const label = fitPx(g.label, Math.max(12, (end - 32) * (12 / 13)))
    b += `<text x="32" y="20.5" fill="${GUARD}" font-size="13" font-weight="700">${label !== g.label ? `<title>${esc(g.label)}</title>` : ''}${esc(label)}</text>`
    if (secs && 32 + px(label, 13) + 8 + px(secs) <= end) b += text(end - px(secs), 20.5, secs, { fill: GUARD, bold: true })
    b += `<polyline points="${r1(room - 10)},12 ${r1(room - 6)},16 ${r1(room - 10)},20" fill="none" stroke="${gs ? LIT : WHERE}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>`
  } else b += text(10, 20.5, fitPx(say(lang, 'pend.none'), Math.max(12, room - 10)))
  const rs = stateOf(mark, 'remote', 0)
  const dy = lift(rs)
  const ink = rs ? LIT : WHERE
  b += `<rect x="${r1(chipX + 0.5)}" y="${4.5 + dy}" width="${r1(chipW - 1)}" height="23" rx="3.5" fill="${WHERE}" fill-opacity="${tintOf(rs, 0)}" stroke="${edgeOf(rs, LINE)}" stroke-width="1"/>`
  let x = chipX + 8
  b += icon('remote', x, 10 + dy, ink, 12)
  x += 16
  const wR = say(lang, 'band.remote')
  b += text(x, 20.5 + dy, wR, { fill: ink })
  x += px(wR) + 6
  const cy = 16 + dy
  b += a.remote === 'on'
    ? `<circle cx="${r1(x + 3)}" cy="${cy}" r="3" fill="${CONNECTED}"/>`
    : a.remote === 'unknown'
      ? `<circle cx="${r1(x + 3)}" cy="${cy}" r="3" fill="none" stroke="${WHERE}" stroke-width="1" stroke-dasharray="1.5 1.5"/>`
      : `<circle cx="${r1(x + 3)}" cy="${cy}" r="3" fill="none" stroke="${WHERE}" stroke-width="1.5"/>`
  x += 10
  b += text(x, 20.5 + dy, word, { fill: a.remote === 'on' || rs ? LIT : WHERE })
  return svgDoc(w, ASK_H, b)
}

// The foot (design §4, mockup-pane.html data-block pane-foot): one 32px row, the two buttons at the right end — Open
// station, the Pane's one solid fill, its globe and 監控站 (開啟中… with a still bar while it opens, `opening`, and no
// hover), or with no station a dashed slot saying /fankeel opens it; then the language, a LINE outline with its icon
// and EN. Model, effort and version are not drawn (Claude Desktop shows the model and effort); Remote Control is the
// ask row's chip. Under the pointer a button is lit and 1px higher, held down darker and 1px lower. Short of room EN
// drops, then the slot's 輸入.
export function footSvg(station: Seg | null, next: Seg | null, idle: string, cols: number, lang?: Lang, mark?: Mark, opening = false): { source: string; hits: Hit[] } {
  const W = paneW(cols)
  const hits: Hit[] = []
  const live = !!station && station.to !== undefined
  const stWord = say(lang, opening ? 'foot.opening' : 'foot.short')
  const btnW = 2 + 7 + 14 + 4 + px(stWord) + 8 + 2
  const hintW = (full: boolean): number => 2 + 7 + 14 + 6 + px(say(lang, full ? 'foot.idleLong' : 'foot.idleShort')) + 8 + 2
  const langW = (en: boolean): number => (en ? 2 + 7 + 14 + 4 + px(say(lang, 'foot.langShort')) + 7 + 2 : 32)
  const opts = live ? [{ en: true, full: true }, { en: false, full: true }] : [{ en: true, full: true }, { en: false, full: true }, { en: false, full: false }]
  const leftW = (o: { full: boolean }): number => (live ? btnW : idle ? hintW(o.full) : 0)
  const rightW = (o: { en: boolean }): number => (next ? langW(o.en) : 0)
  const g = opts.find((o) => leftW(o) + 4 + rightW(o) <= W) ?? { en: false, full: false }
  const lw = rightW(g)
  const lx = W - lw
  const sx = lx - (next ? 4 : 0) - leftW(g)
  let b = ''
  if (live && station) {
    const state = opening ? null : stateOf(mark, 'foot', hits.length)
    const dy = lift(state)
    const fill = opening || state === 'down' ? WHERE_LO : state === 'hover' ? WHERE_HI : WHERE
    b += `<rect class="solid" x="${r1(sx + 2)}" y="${2 + dy}" width="${r1(btnW - 4)}" height="28" rx="5" fill="${fill}"><title>${esc(station.text)}</title></rect>`
    b += icon('globe', sx + 9, 9 + dy, INK) + text(sx + 27, 20 + dy, stWord, { fill: INK, bold: true })
    if (opening) b += `<rect x="${r1(sx + 6)}" y="26" width="${r1((btnW - 12) * 0.4)}" height="2" fill="${INK}" opacity="0.6"/>`
    hits.push({ x: sx, y: 0, w: btnW, h: 32, act: { press: 'station', to: station.to as string }, name: `${say(lang, 'foot.stationSay')}（s）`, key: 's' })
  } else if (idle) {
    const t = say(lang, g.full ? 'foot.idleLong' : 'foot.idleShort')
    const at = t.indexOf('/fankeel')
    b += `<g><title>${esc(idle)}</title><rect x="${r1(sx + 2.5)}" y="2.5" width="${r1(hintW(g.full) - 5)}" height="27" rx="4.5" fill="none" stroke="${LINE}" stroke-width="1" stroke-dasharray="3 3"/>`
      + icon('globe', sx + 9, 9, DIM) + text(sx + 29, 20, t.slice(0, at)) + text(sx + 29 + px(t.slice(0, at)), 20, t.slice(at), { fill: LIT }) + '</g>'
  }
  if (next) {
    const state = stateOf(mark, 'foot', hits.length)
    const dy = lift(state)
    const ink = state ? LIT : WHERE
    b += `<rect x="${r1(lx + 2.5)}" y="${2.5 + dy}" width="${r1(lw - 5)}" height="27" rx="4.5" fill="${WHERE}" fill-opacity="${tintOf(state, 0)}" stroke="${edgeOf(state, LINE)}" stroke-width="1"><title>${esc(next.text)}</title></rect>` + icon('lang', lx + 9, 9 + dy, ink)
    if (g.en) b += text(lx + 27, 20 + dy, say(lang, 'foot.langShort'), { fill: ink, bold: true })
    hits.push({ x: lx, y: 0, w: lw, h: 32, act: { press: 'lang' }, name: `${say(lang, 'foot.langSay')}（l）`, key: 'l' })
  }
  return { source: svgDoc(W, 2 * ROW_PX, b), hits }
}
```

7. Wire it into `paneParts`. In `hooks/pane-svg.ts`, in the `paneParts` signature, extend `more` with `swept?: boolean; remoteOpening?: boolean` and add to its comment:

```ts
// more.swept (hooks/pane.ts) draws every donut at rest, its sweep already played; more.remoteOpening reads the
// remote chip 開啟中… while a press on it is opening Remote Control.
```

In `hooks/pane-svg.ts`, inside `paneParts`, replace the lines `const main = input.main` and `const f = footSvg({ model: ... }, ...)` with:

```ts
    const f = footSvg(segs.find((s) => s.press === 'station') ?? null, segs.find((s) => s.press === 'lang') ?? null, idle, cols, lang, more.mark, !!input.opening)
```

In `hooks/pane-svg.ts`, inside `paneParts`, right after the `const cats = ...` line, add:

```ts
  // design §4, F10: on a Client's overview the first part is the ask row. Its hit layer is `remote`: the chip at 0,
  // the gate at 1. The gate block's rows are its alt and are not drawn again below.
  const overview = client && !!entry && input.tab === 'overview'
  if (overview) {
    const gateRows = rows.filter((r) => r.block === 'gate' && r.segs.length)
    const g = more.gate
      ? { label: say(lang, 'svg.gate'), secs: secondsLeft(more.gate.until, now), ...(more.gate.at !== null && more.gate.until > more.gate.at ? { whole: Math.round((more.gate.until - more.gate.at) / 1000) } : {}) }
      : gateRows.length ? { label: say(lang, 'svg.gate'), secs: -1 } : null
    const a: AskIn = { gate: g, remote: more.remoteOpening ? 'opening' : input.remote === true ? 'on' : input.remote === false ? 'off' : 'unknown' }
    const W = paneW(cols)
    const box = askBox(a, W, lang)
    const chip: Hit = { x: box.chipX, y: 0, w: box.chipW, h: ASK_H, act: { press: 'remote' }, name: say(lang, 'pend.remoteSay', { s: box.word }) }
    const hits: Hit[] = [chip]
    if (g) hits.push({ x: 0, y: 0, w: box.chipX - 8, h: ASK_H, act: jumpAct('gate', input.id), name: g.secs >= 0 ? say(lang, 'pend.gateSay', { w: g.label, n: g.secs }) : g.label })
    const said = gateRows.length ? altOf(gateRows.map((r) => r.segs)) : say(lang, 'pend.none')
    parts.push({ source: askSvg(a, W, { lang, mark: more.mark }), alt: `${said}\n${chip.name}`, id: 'remote', cells: ASK_H / ROW_PX, hits })
  }
```

In `hooks/pane-svg.ts`, inside the `for (const block of blocks)` loop, right after `const name = body[0].block`, add:

```ts
    if (overview && name === 'gate') continue
```

In `hooks/pane-svg.ts`, inside `paneParts`, pass the flag to the three donut calls. The jump branch's spend:

```ts
      else if (name === 'spend' && cats) src = spendSvg(cats, cols, lang, { swept: !!more.swept }).source
```

In `hooks/pane-svg.ts`, the spend block's own call:

```ts
      const s = spendSvg(cats, cols, lang, { pick: client, sel: more.spendSel ?? null, mark: more.mark, swept: !!more.swept })
```

In `hooks/pane-svg.ts`, the spend drawn before the foot:

```ts
      const s = spendSvg(cats, cols, lang, { swept: !!more.swept })
```

In `hooks/pane-svg.ts`, the TODO donut:

```ts
      const t = todoSvg(input.todos ?? [], input.pkey ?? '', !!input.station, cols, lang, more.mark, !!more.swept)
```

8. Run them and watch them pass.

```sh
node --test tests/pane-svg-ask.test.js tests/pane-svg.test.js tests/pane-foot-labels.test.js tests/pane.test.js
```

Expected: 0 fail (`tests/pane-svg-ask.test.js` 7 pass). Then check nothing else in the file still names the deleted pieces:

```sh
grep -nE "midPx|EFFORTS|FootIn|foot\.model|foot\.think" hooks/pane-svg.ts
```

Expected: no output.

9. Commit `hooks/pane-svg.ts`, `hooks/pane-lang.ts`, `tests/pane-svg-ask.test.js`, `tests/pane-svg.test.js`, `tests/pane-foot-labels.test.js`, `tests/pane.test.js`.

## Task 2: pane-svg.ts type diagnostics to the four config ones

**Files:**
- Modify: `hooks/pane-svg.ts` — narrow every index read `noUncheckedIndexedAccess` flags; one comment over the imports saying why TS5097 stays; `RAILS` and `RAMP` it imports are `Record<string, string>`, so their reads take `?? WHERE`
- Read: `.claude-plugin/types/tsconfig.json` — `strict`, `noUncheckedIndexedAccess: true`, no `allowImportingTsExtensions`

**Interfaces:**
- Consumes: `askSvg`, `footSvg`, `AskIn` from Task 1 (already in the file; their code must stay diagnostic-free)
- Produces: none — no exported name or drawing changes

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus a before/after diff.

1. Count and snapshot before any edit.

```sh
mkdir -p .fankeel/build/task-20261118T051205/scratch
station-ui/node_modules/.bin/tsc -p .claude-plugin/types/tsconfig.json | grep "^hooks/pane-svg.ts" > .fankeel/build/task-20261118T051205/scratch/f-tsc-before.txt; wc -l < .fankeel/build/task-20261118T051205/scratch/f-tsc-before.txt
```

Expected: 70 — 90 at d33c7abd4 less the 20 inside the old `footSvg` Task 1 deleted. The 70, by the function they sit in at d33c7abd4 and the narrowing in step 2 or 3 that clears them:

| d33c7abd4 lines | count | function | cleared by |
|---|---|---|---|
| 6, 8, 10, 12 (TS5097) | 4 | imports | kept, step 2 comment |
| 281 | 1 | `headOf` | `RAILS.notes ?? WHERE` |
| 324, 329, 330, 333, 334, 338, 339 | 9 | `routeSvg` | `xOf`, `cur`, `done` |
| 409 | 1 | `agentsSvg` | `segs[m]?.color` |
| 523, 526, 527 | 3 | `cardsSvg` | `big >= 0`, `wj` |
| 575, 579, 581, 583 | 4 | `dnArcs` | `big >= 0`, `li` |
| 622, 633 | 2 | `todoSvg` | `todoInk` |
| 651, 674, 688 | 5 | `SPEND_INK`, `spendSvg` | `RAMP.* ?? WHERE`, `spendInk` |
| 892, 902, 905, 906 | 6 | `tabPills` | `labels[i] ?? ''`, `tries[0] ?? []`, `icons[i] ?? false` |
| 925–932 | 21 | `tabsSvg` | `label`, `p` fallbacks |
| 1004, 1008, 1010 | 3 | `routeSpan` | `isRoute(r: Row \| undefined)` |
| 1054 | 2 | `paneParts` `foot` | `prev` |
| 1068, 1071, 1073, 1075 | 4 | `paneParts` blocks | `last`, `first`, `top` |
| 1095, 1107, 1108, 1138 | 5 | `paneParts` loop body | `top` |

Write the fixed drawings to diff against:

```bash
cat > .fankeel/build/task-20261118T051205/scratch/f-same.mjs <<'EOF'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
const at = (n) => import(pathToFileURL(path.resolve('hooks', n + '.ts')).href)
const s = await at('pane-svg')
const st = await at('pane-status')
const NOW = Date.parse('2026-11-18T06:00:00.000Z'), M = 60000
const entry = { task: 'same', stage: 'build', active: true, route: ['survey', 'design', 'plan', 'build', 'verify', 'land'], clock: { survey: [NOW - 90 * M, NOW - 80 * M], design: [NOW - 80 * M, NOW - 50 * M], plan: [NOW - 50 * M, NOW - 30 * M], build: [NOW - 30 * M, null] }, waited: { design: 5 * M }, claims: ['a.js'], notes: ['n1', 'n2'], updated: new Date(NOW - M).toISOString() }
const others = [{ id: 'y', entry: { task: 'o', stage: 'plan', claims: ['a.js'], updated: new Date(NOW - 2 * M).toISOString() } }]
const input = { id: 'x', entry, others, plan: null, cols: 41, room: 60, now: NOW, tab: 'overview', station: 'http://127.0.0.1:28888/', remote: true, agents: [], shells: [] }
const cats = { main: { usd: 1.25, share: 60 }, foreground: { usd: 0.8, share: 40 }, background: null, workflow: null }
const out = {
  route: s.routeSvg(entry, NOW, 41), clash: s.clashSvg(entry, others, NOW, 41),
  tabs: [s.tabsSvg('overview', 41), s.tabsSvg('agents', 20, 'both', undefined, { agents: '3' })],
  todo: s.todoSvg([{ state: 'ready' }, { state: 'blocked' }], 'p', true, 41),
  spend: s.spendSvg(cats, 41, 'zh', { pick: true, sel: 'main' }),
  parts: s.paneParts(input, st.statusRows(input), { client: true, spend: cats, gate: { until: NOW + 60000, at: NOW - 60000 } }),
  agentsTab: s.paneParts({ ...input, tab: 'agents' }, st.statusRows({ ...input, tab: 'agents' }), { client: true }),
}
process.stdout.write(JSON.stringify(out))
EOF
node .fankeel/build/task-20261118T051205/scratch/f-same.mjs > .fankeel/build/task-20261118T051205/scratch/f-before.json
```

If one key throws on this input, delete that key from `out` and rerun before editing anything.

2. Say why the four TS5097 stay. In `hooks/pane-svg.ts`, put above the first `import` line:

```ts
// tsc under .claude-plugin/types/tsconfig.json reports TS5097 on each import below: that config lacks
// allowImportingTsExtensions, and Node's type stripping needs the .ts extension to load these files. It is the
// config's diagnostic, not this file's; every other diagnostic here is fixed (docs/90-agent/todo/pane-svg-1.md).
```

3. Narrow the reads, function by function. Each replacement keeps the value the old code drew whenever the index was in range.

In `hooks/pane-svg.ts`, in `headOf`, the notes return becomes:

```ts
  if (r.block === 'notes') return { label: s0.text, count: rest, ink: WHERE, rail: RAILS.notes ?? WHERE, folded: null, flag: false }
```

In `hooks/pane-svg.ts`, in `routeSvg`, from `const xs = ...` to the end of the labels loop becomes:

```ts
  const xs = stops.map((_, i) => (n > 1 ? 12 + (i * (W - 24)) / (n - 1) : W / 2))
  const xOf = (i: number): number => xs[i] ?? W / 2
  const rad = (i: number): number => (i === at ? 7 : 4)
  const mins = (s: Stop): string => say(lang, 'route.min', { n: s.work + s.wait })
  let b = ''
  for (let i = 0; i + 1 < n; i++) {
    b += `<line x1="${r1(xOf(i) + rad(i) + 2)}" y1="${Y}" x2="${r1(xOf(i + 1) - rad(i + 1) - 2)}" y2="${Y}" stroke="${i < at ? DONE : DIM}" stroke-width="2"/>`
  }
  stops.forEach((s, i) => {
    const tip = s.state === 'ahead' ? s.name : `${s.name} · ${mins(s)}${s.wait ? ` · ${say(lang, 'route.wait', { n: s.wait })}` : ''}`
    const mark = s.state === 'ahead'
      ? `<circle cx="${r1(xOf(i))}" cy="${Y}" r="4" fill="none" stroke="${TODO}" stroke-width="1.5"/>`
      : `<circle cx="${r1(xOf(i))}" cy="${Y}" r="${rad(i)}" fill="${stageColor(s.name)}"/>`
    b += `<g class="stop"><title>${esc(tip)}</title>${mark}</g>`
  })
  const cur = stops[at]
  if (!cur) return ''
  const here = `${cur.name} ${mins(cur)}`
  const hx = Math.max(2, Math.min(W - 2 - px(here), xOf(at) - px(here) / 2))
  let labels = text(hx, 38, here, { fill: LIT, bold: true })
  let left = hx
  for (let i = at - 1; i >= 0; i--) {
    const done = stops[i]
    if (!done) break
    const t = mins(done)
    const x = Math.max(2, xOf(i) - px(t) / 2)
    if (x + px(t) > left - 6) break
    labels = text(x, 38, t) + labels
    left = x
  }
```

In `hooks/pane-svg.ts`, in `agentsSvg`, the `running` line becomes:

```ts
    const running = m >= 0 && segs[m]?.color === OUT && !a.stalled
```

In `hooks/pane-svg.ts`, in `cardsSvg`, from `if (ws.length) ws[...] -= ...` to the end of `live.forEach` becomes:

```ts
        const big = ws.indexOf(Math.max(...ws))
        if (big >= 0) ws[big] = (ws[big] ?? 0) - (ws.reduce((n, v) => n + v, 0) - avail)
        let x0 = bx
        live.forEach(([, col], j) => {
          const wj = ws[j] ?? 0
          b += `<rect x="${r1(x0)}" y="${by}" width="${r1(wj)}" height="5" rx="1" fill="${col}"/>`
          x0 += wj + 2
        })
```

In `hooks/pane-svg.ts`, in `dnArcs`, from `const ls = ...` to the end of `parts.forEach` becomes:

```ts
  const ls = parts.map(([, v]) => Math.max(3, (avail * v) / total))
  const big = ls.indexOf(Math.max(...ls))
  if (big >= 0) ls[big] = (ls[big] ?? 0) - (ls.reduce((s, v) => s + v, 0) - avail)
  const out: Record<string, string> = {}
  let at = gap / 2
  parts.forEach(([k, , ink], i) => {
    const li = ls[i] ?? 0
    const L = r1(li)
    const t0 = Math.round(DN_MS * dnT(at / C))
    const t1 = Math.round(DN_MS * dnT((at + li) / C))
    out[k] = `<circle cx="${DN_CX}" cy="${DN_CY}" r="${DN_R}" stroke-width="${DN_SW}" fill="none" stroke="${ink}" class="dn-arc" stroke-dasharray="${L} ${r1(C)}" transform="rotate(${r1(-90 + (360 * at) / C)} ${DN_CX} ${DN_CY})" style="--len: ${L}; --d: ${t0}ms; --t: ${Math.max(60, t1 - t0)}ms"/>`
    at += li + gap
  })
```

In `hooks/pane-svg.ts`, under `const TODO_INK = ...`, add the reader:

```ts
const todoInk = (k: string): string => TODO_INK[k] ?? WHERE
```

In `hooks/pane-svg.ts`, in `todoSvg`, the arcs line and the square line become:

```ts
  const arcs = dnArcs(TODO_STATES.filter(([k]) => n(k) > 0).map(([k]): [string, number, string] => [k, n(k), todoInk(k)]))
```

In `hooks/pane-svg.ts`, the square:

```ts
    c += v ? dnSq(y, todoInk(k)) : dnNone(y)
```

In `hooks/pane-svg.ts`, replace `const SPEND_INK = ...` with:

```ts
const SPEND_INK: Record<string, string> = { main: RAMP.land ?? WHERE, foreground: OUT, background: RAMP.audit ?? WHERE, workflow: RAMP.design ?? WHERE }
const spendInk = (k: string): string => SPEND_INK[k] ?? WHERE
```

In `hooks/pane-svg.ts`, in `spendSvg`, the arcs line and the square line become (and `SPEND_INK[sel]`, where read, becomes `spendInk(sel)`):

```ts
  const arcs = live.length ? dnArcs(live.map(([k]): [string, number, string] => [k, (cats[k] as SpendCat).usd, spendInk(k)])) : {}
```

In `hooks/pane-svg.ts`, the square:

```ts
    c += v && v.usd > 0 ? dnSq(y, spendInk(k)) : dnNone(y)
```

In `hooks/pane-svg.ts`, in `tabPills`, the `span` line becomes:

```ts
  const span = (idx: number[], icons: boolean[]): number => idx.reduce((n, i) => n + px(labels[i] ?? '') + PADX + (icons[i] ? ICON_W : 0), 0) + GAP * (idx.length - 1)
```

In `hooks/pane-svg.ts`, the icons:

```ts
  const icons = fit ?? tries[0] ?? []
```

In `hooks/pane-svg.ts`, each pill:

```ts
      const w = px(labels[i] ?? '') + PADX + (icons[i] ? ICON_W : 0) + slack
      pills[i] = { x, y: (fit ? 8 : 6) + r * 36, w, h, icon: icons[i] ?? false }
```

In `hooks/pane-svg.ts`, in `tabsSvg`, the two reads at the top of the `TABS.map` callback become:

```ts
    const label = labels[i] ?? name
    const p = pills[i] ?? { x: 0, y: 0, w: 0, h: 0, icon: false }
```

In `hooks/pane-svg.ts`, in `routeSpan`, `isRoute` becomes:

```ts
  const isRoute = (r: Row | undefined): boolean => !!r && r.segs.length > 1 && r.segs.slice(1).every((seg) => route.includes(seg.text) || seg.text === ' › ')
```

In `hooks/pane-svg.ts`, in `paneParts`'s `foot`, the `before` line becomes:

```ts
    const prev = at > 0 ? rs[at - 1] : undefined
    const before = prev ? prev.segs[prev.segs.length - 1] : undefined
```

In `hooks/pane-svg.ts`, in `paneParts`, the block split and the loop's head become:

```ts
  for (const r of rows) {
    const last = blocks[blocks.length - 1]
    if (!r.segs.length || !last) blocks.push([r])
    else last.push(r)
  }
  for (const block of blocks) {
    const first = block[0]
    if (!first) continue
    const lead = first.segs.length ? [] : [first]
    const body = block.slice(lead.length)
    keep(lead)
    const top = body[0]
    if (!top) continue
    const name = top.block
```

In `hooks/pane-svg.ts`, in the jump branch, the `draw(goOver(...))` line becomes:

```ts
        draw(goOver(src, cols, stateOf(more.mark, id, 0)), body, { id, cells, hits: [{ x: 0, y: 0, w: paneW(cols), h: cells * ROW_PX, act: jumpAct(jump, input.id), name: `${altOf([top.segs])}。${to}` }] })
```

In `hooks/pane-svg.ts`, in the spend branch, the fold head becomes:

```ts
      if (top.segs[1]?.press === 'fold') {
        if (!head(top, true)) keep([top])
        open = body.slice(1)
      }
```

In `hooks/pane-svg.ts`, the `rest` line becomes:

```ts
    const rest = head(top, true) ? body.slice(1) : body
```

4. Count again and diff the drawings.

```sh
station-ui/node_modules/.bin/tsc -p .claude-plugin/types/tsconfig.json | grep "^hooks/pane-svg.ts" > .fankeel/build/task-20261118T051205/scratch/f-tsc-after.txt; grep -vc TS5097 .fankeel/build/task-20261118T051205/scratch/f-tsc-after.txt; grep -c TS5097 .fankeel/build/task-20261118T051205/scratch/f-tsc-after.txt
node .fankeel/build/task-20261118T051205/scratch/f-same.mjs > .fankeel/build/task-20261118T051205/scratch/f-after.json && cmp .fankeel/build/task-20261118T051205/scratch/f-before.json .fankeel/build/task-20261118T051205/scratch/f-after.json && echo same
node --test tests/pane-svg-ask.test.js
```

Expected: `0`, then `4`, then `same`, then 7 pass. A line left in `f-tsc-after.txt` that is not TS5097 gets the same kind of narrowing as step 3 — a `?? <the value the in-range path drew>` or an early `continue`/`return` where the old code could not go on — before this step is done; none may be left with only a reason.

5. Commit `hooks/pane-svg.ts`.

## Task 3: The main row without 遠端, and the foot words nothing draws

**Files:**
- Modify: `hooks/pane-status.ts` — (`:340-367`, `:774`) delete `remoteSegs`; `mainRow` loses its `remote` parameter and draws no 遠端; its call passes no `input.remote`
- Modify: `hooks/pane-lang.ts` — (`:133-134`, `:265-266`) delete `foot.model` and `foot.think` from `ZH` and `EN`
- Test: `tests/pane-status.test.js` — (`:958-970`) the F12 main-row test becomes the no-遠端 test
- Test: `tests/pane-todo-donut.test.js` — (`:16-27`) the word list drops `foot.model` / `foot.think`, adds `pend.*`, and asserts the two are gone
- Test: `tests/pane.test.js` — (`:93-98`, `:525-526`, `:861-990`, `:1282`, `:1340`) no terminal 遠端 row; the Remote Control tests read the Desktop chip through `chipText`
- Test: `tests/pane-svg.test.js` — (`:749-821`) `remoteRig` renders the Desktop Pane and reads the chip
- Test: `tests/overview-parity.test.js` — (`:76-82`) the task block carries no 遠端
- Read: `.fankeel/build/2026-11-18-station-rework/mockup-pane.html` — `data-block="pane-task"` reads `主對話 · opus 5.5 · high`

**Interfaces:**
- Consumes: the ask row from Task 1 (`askSvg`, the chip carries 遠端 on a Client's overview), `pend.*` words from Task 1
- Produces: none — `StatusInput.remote` stays (Task 1's `paneParts` reads it); `CONNECTED` stays exported

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing tests.

In `tests/pane-status.test.js`, replace the test that starts `test('F12: the main row ends in 遠端 ✓` (through its closing `});`) with:

```js
test('design §4: the main row carries no 遠端 — Remote Control is the overview ask row (hooks/pane-svg.ts askSvg)', async () => {
    const m = await load();
    const main = { model: 'opus 5.5', effort: 'medium', spend: null };
    const last = (over) => drawn(status(m, { main, cols: 60, ...over }), 'task').pop();
    for (const remote of [true, false, null, undefined]) assert.equal(line(last({ remote })).slice(1), '主對話 · opus 5.5 · medium', String(remote));
    for (const remote of [true, false, null]) assert.ok(!drawn(status(m, { main: undefined, remote, cols: 60 }), 'task').some((r) => line(r).includes('遠端')), String(remote));
});
```

In `tests/pane-todo-donut.test.js`, replace the test `'the new words exist in Chinese and English, and both keeps todos.* Chinese'` with:

```js
test('the new words exist in Chinese and English, and both keeps todos.* Chinese; the foot\'s model and effort words are gone', async () => {
    const { say, STRINGS } = await load('pane-lang');
    for (const k of ['todos.word', 'todos.aside', 'todos.none', 'todos.hint', 'todos.open', 'fold.agRun', 'fold.agDone', 'fold.agWf', 'agents.total', 'spend.aside', 'spend.pick', 'spend.close', 'spend.nobody', 'foot.short', 'foot.stationSay', 'foot.idleLong', 'foot.idleShort', 'foot.langShort', 'foot.langSay', 'pend.none', 'pend.on', 'pend.off', 'pend.remoteSay', 'pend.gateSay']) {
        assert.equal(typeof STRINGS.zh[k], 'string', k);
        assert.equal(typeof STRINGS.en[k], 'string', k);
    }
    // design §4: the foot no longer draws the model or the effort (Claude Desktop shows both).
    for (const k of ['foot.model', 'foot.think']) {
        assert.equal(STRINGS.zh[k], undefined, k);
        assert.equal(STRINGS.en[k], undefined, k);
    }
    assert.equal(say('both', 'todos.word'), '條');
    assert.equal(say('zh', 'foot.langShort'), 'EN');
    assert.equal(say('both', 'fold.agWf'), 'Workflow 步驟(Workflow steps)');
    assert.equal(say('zh', 'agents.total', { v: '1.16' }), '共 $1.16');
    assert.equal(say('en', 'agents.total', { v: '1.16' }), 'total $1.16');
});
```

In `tests/overview-parity.test.js`, replace the first line of `test('the overview carries what the band carried` with:

```js
test('the overview carries what the band carried but Remote Control: stage, gate seconds, away, ctx/5h/7d, model · effort and the version', async () => {
```

In `tests/overview-parity.test.js`, in the same test, replace the `assert.ok(task.includes('build') && ...` line with:

```js
    // design §4: Remote Control is the Desktop ask row's chip (hooks/pane-svg.ts askSvg), not on the main row.
    assert.ok(task.includes('build') && task.includes('opus 5.5 · medium') && !task.includes('遠端'), task);
```

In `tests/pane.test.js`, replace the `// F12: the terminal Pane carries the band's ctx row and its 遠端 mark now` comment and `sansBand` under it with:

```js
// F12: the terminal Pane carries the band's ctx row; the tests that pin the other rows read them without. Its 遠端 mark went with design §4.
const sansBand = (lines) => {
    const at = lines.findIndex((l) => l.startsWith('▌ctx '));
    return at < 0 ? lines : [...lines.slice(0, at), ...lines.slice(at + 2)];
};
```

In `tests/pane.test.js`, in `test('the Pane is laid out in its own body columns and rows`, replace the `// 23 rows in all:` comment and the `assert.equal(tree.children.length, 23);` line with:

```js
    // 22 rows in all: the task 6 (the route's head among them), the clash 5, ctx 1, notes 2, the foot 4 (the session, the version, the station, the language), and four blank rows between; design §4 took the lone 遠端 row off the task block.
    assert.equal(tree.children.length, 22);
```

In `tests/pane.test.js`, in `test('the main row prices the main transcript`, replace the `assert.ok(row && row.endsWith(...` line with:

```js
    assert.ok(row && row.endsWith('主對話 · ? · ctx 100k · $0.50'), String(row));
```

In `tests/pane.test.js`, in `test('a main transcript that cannot be read again keeps the label`, replace the `assert.ok(row && row.endsWith(...` line with:

```js
    assert.ok(row && row.endsWith('ctx 100k · $0.50'), String(row));
```

In `tests/pane.test.js`, right above `const CLAUDE = 'F:/cfg/sessions/';`, add:

```js
// design §4: Remote Control is the Desktop overview ask row's chip (hooks/pane-svg.ts askSvg) — 遠端 then 已連, 未連
// or 不明 — and no longer a mark in the terminal Pane; the Remote Control tests read the chip's words.
const chipText = async (hooks, $) => {
    $.ui.resolve = () => ({ Box: 'Box', Text: 'Text', Button: 'Button', Svg: 'Svg', Client: 'Client' });
    const all = (n) => [n, ...(n.children || []).filter((c) => c && c.tag).flatMap(all)];
    const tree = await hooks['ui.render']($, { surface: 'desktop', props: { bodyColumns: 41, scroll: { bodyRows: 80 } } });
    const chip = all(tree).find((n) => n.tag === 'Svg' && n.props.source.includes('>遠端</text>'));
    return chip ? [...chip.props.source.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).join(' ') : '';
};
```

In `tests/pane-svg.test.js`, replace the comment `// remoteOf through the Pane, which carries 遠端 now the band is gone, ...` with:

```js
// remoteOf through the Desktop overview's ask row, whose chip carries 遠端 (design §4), on a fake engine with just what the tick touches.
```

In `tests/pane-svg.test.js`, in `remoteRig`, replace the `ui:` line with:

```js
        ui: { open: async () => ({ isPlaced: true }), close: async () => {}, panes: async () => [], toast() {}, invalidate() {}, log() {}, resolve: () => ({ Box: 'Box', Text: 'Text', Button: 'Button', Svg: 'Svg', Client: 'Client' }) },
```

In `tests/pane-svg.test.js`, in `remoteRig`, replace `const tick = async () => { ... };` with:

```js
    const tick = async () => {
        await ticks[0]();
        const tree = await hooks['ui.render']($, { surface: 'desktop', props: { bodyColumns: 41, scroll: { bodyRows: 80 } } });
        const chip = flatten(tree).find((n) => n.tag === 'Svg' && n.props.source.includes('>遠端</text>'));
        return chip ? words(chip.props.source).join(' ') : '';
    };
```

Then turn the Remote Control tests' ✓ and ✗ into the chip's 已連 and 未連, and their terminal reads into `chipText`, with this script:

```bash
cat > .fankeel/build/task-20261118T051205/scratch/f-remote-words.js <<'EOF'
// F Task 3: Remote Control reads 已連 / 未連 on the Desktop ask row's chip, not ✓ / ✗ on the terminal main row.
const fs = require('node:fs');
const swap = (file, from, to, fix) => {
    const L = fs.readFileSync(file, 'utf8').split('\n');
    const a = L.findIndex((l) => l.startsWith(from));
    const b = L.findIndex((l, i) => i > a && l.startsWith(to));
    if (a < 0 || b < 0) throw new Error(`${file}: ${from} … ${to} not found`);
    for (let i = a; i < b; i++) L[i] = fix(L[i]);
    fs.writeFileSync(file, L.join('\n'));
};
const said = (l) => l.replace(/遠端 \[✓✗\]/g, '遠端 (已連|未連)').replace(/遠端 ✓/g, '遠端 已連').replace(/遠端 ✗/g, '遠端 未連');
swap('tests/pane-svg.test.js', "test('remoteOf finds", "test('§1: six pills", said);
swap('tests/pane.test.js', 'async function remoteWith', "test('turn.complete is hooked", (l) => said(l).replace(/paneText\(/g, 'chipText('));
EOF
node .fankeel/build/task-20261118T051205/scratch/f-remote-words.js
grep -nE "遠端 [✓✗]" tests/pane.test.js tests/pane-svg.test.js tests/overview-parity.test.js
```

Expected: the script prints nothing and the `grep` prints no line.

2. Run them and watch them fail.

```sh
node --test tests/pane-status.test.js tests/pane-todo-donut.test.js tests/pane.test.js tests/overview-parity.test.js tests/pane-svg.test.js
```

Expected: the two replaced tests fail — the main row still ends in `· 遠端 ✓`, and `foot.model` is still a string — and so do the 22-row count, the two `mainLine` tests and the overview-parity test, the 遠端 row and mark still being drawn. The Remote Control tests already pass: Task 1 drew the chip they now read.

3. Take 遠端 off the main row. In `hooks/pane-status.ts`, delete `remoteSegs` with its comment (from `// F12: 遠端 ✓ in CONNECTED` through its closing `}`), and replace `mainRow` with its comment by:

```ts
// spend-7: the main session's row, last in the task block — `main · opus 5.5 · medium · ctx 214k · $2.50` — ending
// in the label an agent row ends with (spendLabel), so the main session and its agents read alike. Remote Control is
// not on it (design §4): a Client's overview draws it as the ask row's chip (hooks/pane-svg.ts askSvg).
function mainRow(main: StatusInput['main'], inner: number, lang?: Lang): Row[] {
  if (!main || (!main.model && !main.spend)) return []
  const room = Math.max(4, inner)
  const m = say(lang, 'status.main')
  const model = main.model || '?'
  const tail = main.spend ? spendLabel(main.spend) : ''
  const full = `${m} · ${model}${main.effort ? ` · ${main.effort}` : ''}${tail}`
  if (width(full) <= room) return [row('task', dim(full))]
  // Short of room the effort goes, then the model name is cut; `ctx` and `$` in the tail stay. Only a tail wider than the row is itself cut.
  const bare = `${m} · ${model}${tail}`
  const text = width(bare) <= room ? bare : width(`${m} · …${tail}`) <= room ? `${m} · ${cut(model, room - width(`${m} · ${tail}`))}${tail}` : cut(bare, room)
  return [row('task', { ...dim(text), title: full })]
}
```

In `hooks/pane-status.ts`, the task block line in `statusRows` becomes:

```ts
  const blocks: Row[][] = [[...taskBlock(entry, inner, folded, lang), ...(folded.task ? [] : mainRow(main, inner, lang))]]
```

4. Drop the two foot words. In `hooks/pane-lang.ts`, in `ZH`, replace the comment and the two lines above `'foot.short'`:

```ts
  // hooks/pane-svg.ts footSvg's short labels and what its two buttons say to a reader
  'foot.short': '監控站',
```

In `hooks/pane-lang.ts`, in `EN`, delete the `'foot.model': 'model',` and `'foot.think': 'effort',` lines, so `'spend.nobody'` and the `pend.*` lines are followed by:

```ts
    'foot.short': 'Station',
```

Then check no hook still names them:

```sh
grep -rnE "foot\.(model|think)|remoteSegs" hooks/
```

Expected: no output.

5. Run them and watch them pass.

```sh
node --test tests/pane-status.test.js tests/pane-todo-donut.test.js tests/pane-svg-ask.test.js tests/pane.test.js tests/overview-parity.test.js tests/pane-svg.test.js tests/pane-foot-labels.test.js
```

Expected: 0 fail.

6. Commit `hooks/pane-status.ts`, `hooks/pane-lang.ts`, `tests/pane-status.test.js`, `tests/pane-todo-donut.test.js`, `tests/pane.test.js`, `tests/pane-svg.test.js`, `tests/overview-parity.test.js`.

## Coverage

| promise | task |
|---|---|
| `footSvg`（`hooks/pane-svg.ts:762`）第一列拿掉：模型、思考與版本號不畫（Desktop 已顯示模型與 effort）；foot 只剩監控站按鈕與 EN。 | Task 1 (the drawing); Task 3 (`foot.model`, `foot.think` words) |
| 遠端 chip 移到 overview 第一列，可點：`press: 'remote'`，未連上時 `$.command.run` 開 Remote Control。 | Task 1 (the chip, its hit layer `remote` and `{ press: 'remote' }`; the press itself is group G's, `hooks/pane.ts`); Task 3 (the main row's `· 遠端` removed) |
| 圓盤 `DN_CSS` 只在第一次畫時帶（`hooks/pane.ts` state 記住已播過的圓盤）。 | Task 1 (`paneParts` `more.swept`, `todoSvg`/`spendSvg` `swept`; the state is group G's) |
| survey pane-svg-1 `pane-svg.ts`｜43 個型別診斷 — 逐一補上空值判斷或型別收窄，或寫明為什麼可以忽略 | Task 1 (20 deleted with the old `footSvg`); Task 2 (66 narrowed, 4 TS5097 with a written reason) |
| F10 看遠端並打開：遠端 chip 在 overview 第一列；`data-action="remote"` | Task 1 |
