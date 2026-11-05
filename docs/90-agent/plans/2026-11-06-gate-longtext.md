---
status: design-intent
last_verified: 2026-11-06
---

# gate 頁長文看得全，新機器自動設 compact 視窗 Implementation Plan

**Goal:** gate 頁的 mermaid 圖框跟著圖長高、報告其餘預設展開、任務標題最多三行，且 `task.js start` 在 settings.json 沒有 `CLAUDE_CODE_AUTO_COMPACT_WINDOW` 時寫入 350000。
**Architecture:** 保留 pele，只改它的框：`diagram.css` 拿掉 85vh 上限並加收合與全螢幕樣式，`diagram.js` 加收合與全螢幕按鈕（全螢幕是 `<body>` 上的 modal `dialog`，圖在裡面重畫），`gate-tab.js` 讓報告其餘一律 `open`，`gate-frame.js/css` 讓標題三行加「看完整標題」。compact 這邊 `compact-window.js` 的 `sync` 多一個 `keep` 選項，`task.js start` 在 `compact.at` 來源是 builtin 時帶 `keep: true`。mobile-web 審查的 9 項分散在各 station task 內修。
**Tech Stack:** Node >= 22.13（`package.json` engines）、`node:test`、無相依套件；station 的檔是 ES5 風格的 IIFE（`var`、`function`），縮排 4 空格。
**Spec:** [../../../.fankeel/build/task-20261105T145652/design.md](../../../.fankeel/build/task-20261105T145652/design.md)

## Global Constraints

Generated with `node F:/ymlab/fankeel-dist/scripts/map.js` (HEAD 43a4373a), from `.fankeel/map.md`, `CONTRIBUTING.md` (this repository has no `CLAUDE.md`), `package.json` and the existing tests.

- Repo of record is `F:/ymlab/fankeel` (registry root; its `package.json` names `fankeel`; `F:/ymlab/fankeel-dist` is a downstream clone whose `origin` is `F:/ymlab/fankeel`); every path below is relative to `F:/ymlab/fankeel`. Never edit code in `F:/ymlab/fankeel-dist`.
- `package.json`: `"engines": { "node": ">=22.13" }`, `"private": true`, no `dependencies` block — add none. Tests run with `node --test` (`npm test`; `npm run test:fast` skips `@slow`).
- CONTRIBUTING.md, Tests: "Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it." — this plan adds no exported name, and Tasks 6 and 8 each create a test file that must be `git add`ed.
- CONTRIBUTING.md, Version numbers: "Run it [`scripts/version.js`] to move the number … hand-editing any one of them is how they stop agreeing." — no task edits a version.
- CONTRIBUTING.md, Generated station output: never hand-edit a file `station.js serve` writes; edit `assets/station/*` only.
- `READ_CAP` is 1500 lines (`lib/plantasks.js`): `scripts/task.js` (1965 lines) and `assets/station/station.css` are written here as `path:a-b` ranges.
- `tests/station-module.js` `stringsLeft`: every CJK literal in a `loc()` call of `diagram.js` / `gate-frame.js` needs an `EN` entry with no CJK, and every `EN` entry must be used — Tasks 6, 8 and 4 add strings and the existing "has English for every Chinese string" tests in `tests/station-diagram.test.js` and `tests/station-gate-frame.test.js` guard it.
- Station assets are written with `var`/`function`, single quotes, 4-space indent; tests use `'use strict'`, `node:test`, `node:assert/strict`, 2-space indent in `compact-window.test.js` and `task.test.js`, 4-space in `station-*.test.js`. Match the file you edit.
- CSS in `assets/station/*.css` is minified one-rule-per-line (`selector{prop:value;…}`); tests assert it with regexes on that shape, so keep `selector{` with no space before `{` and no space after `:`.
- Touch rules from the design (mobile-web review): hover only inside `@media (hover:hover) and (pointer:fine)`; every tappable has `:active` and `touch-action:manipulation`; targets are at least 44px under `(pointer:coarse)`; a full-viewport dialog keeps `env(safe-area-inset-*)` on the bottom and both sides; `prefers-reduced-motion` turns transitions off.
- `tests/task.test.js` runs `task.js` with `--claude-dir <tmp>/cfg` and `CLAUDE_CONFIG_DIR`; no test may write the real `~/.claude/settings.json`.
- Dispatch: the profile floor is `implementer, sonnet`; implementers run only their own test file, never the full suite.

## Risks

- Task 2 makes every `task.js start` on a machine with no profile choice print a `compact window: 350000 written …` line and create `<cfg>/settings.json` — Task 2 — it greps `tests/*.test.js` for `start` runs that assert an exact output or the absence of `settings.json` and runs `tests/task.test.js` and `tests/compact-window.test.js` first.
- A test that starts a task without `--claude-dir`/`CLAUDE_CONFIG_DIR` would now write the developer's real `settings.json` — Task 2 — it lists every `task.js` `start` invocation under `tests/` and confirms each one sets a config dir before changing `task.js`.
- `keepOpen` in `assets/station/focus-page.js:306` rewrites `<details class="… " data-gv="k" open>` by regex, so `data-block` on the rest fold must come after `open`, never between `data-gv` and `open` — Task 3 — it writes the attribute order exactly as the code fence shows.
- `.gt-frame .dg-pan` loses its upper bound, so a very long drawing makes a very tall page; `收合` (70svh) is the escape — Task 5 — the test asserts both the missing `85vh` and the folded rule.
- `dialog` and `showModal` do not exist in the vm fakes the tests use — Task 8 — its test builds its own `document` with a fake `dialog` and loads `diagram.js` through `vm`, not through `page()`.
- The design's unverified line: whether 85vh was the only cause of truncation in the page the user saw — not decidable by a task here; verify takes a render screenshot of 7 nodes of 300 characters on the real gate page.

## Task 1: compact-window `sync` keeps an existing value on request

**Files:**
- Modify: `scripts/compact-window.js` — `sync(configDir, at, opts)` returns `same` when `opts.keep` is set and a window already exists
- Test: `tests/compact-window.test.js`

**Interfaces:**
- Consumes: none
- Produces: `sync(configDir: string, at: string, opts?: { keep?: boolean }) → { state: 'off' | 'declined' | 'failed' | 'same' | 'changed', from?, to, file?, reason?, backup? }` — with `opts.keep` true and a positive `CLAUDE_CODE_AUTO_COMPACT_WINDOW` already under `env` in settings.json it returns `{ state: 'same', from: '<had>', to: '<had>', file }` and writes nothing; with the key absent it behaves as before.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing test**

At the end of `tests/compact-window.test.js`, add:

```js
test('sync with keep writes the window where there is none and never over an existing one', () => {
  const cfg = tmp('fankeel-cw-');
  const { sync } = require('../scripts/compact-window.js');
  const first = sync(cfg, '350000', { keep: true });
  assert.deepEqual([first.state, first.from, first.to], ['changed', 'unset', '350000']);
  assert.equal(JSON.parse(fs.readFileSync(settings(cfg), 'utf8')).env[WINDOW], '350000');
  fs.writeFileSync(settings(cfg), JSON.stringify({ model: 'x', env: { [WINDOW]: '1000000', OTHER: '1' } }));
  const kept = sync(cfg, '350000', { keep: true });
  assert.deepEqual([kept.state, kept.from, kept.to], ['same', '1000000', '1000000']);
  const after = JSON.parse(fs.readFileSync(settings(cfg), 'utf8'));
  assert.equal(after.env[WINDOW], '1000000');
  assert.equal(after.env.OTHER, '1');
  assert.equal(after.model, 'x');
  assert.equal(sync(cfg, '350000').state, 'changed', 'without keep the old rule still overwrites');
});
```

- [ ] **Step 2: Run it and watch it fail**

```
node --test tests/compact-window.test.js
```

Expected: the new test fails on `kept.state` (`changed`, not `same`).

- [ ] **Step 3: Write the minimal implementation**

In `scripts/compact-window.js`, replace the `sync` signature and the `had` lines so the function reads:

```js
function sync(configDir, at, opts) {
    if (at === 'off') return { state: 'off', to: at };
    if (!AT.includes(at)) return { state: 'failed', to: at, reason: 'sync <at>: 350000, 450000, 600000, 1000000 or off' };
    if (fs.existsSync(declinedFile(configDir))) return { state: 'declined', to: at };
    const file = settingsFile(configDir);
    const had = windowOf(((readSettings(file).values || {}).env));
    if (opts && opts.keep && had) return { state: 'same', from: String(had), to: String(had), file };
    if (had === Number(at)) return { state: 'same', from: String(had), to: at, file };
```

and in the header comment of `scripts/compact-window.js`, after the sentence ending `and does nothing for \`off\` or a decline marker.`, add:

```js
// With `{ keep: true }` it also does nothing where a window already exists:
// the built-in default fills a gap and never overwrites a value someone set.
```

- [ ] **Step 4: Run it and watch it pass**

```
node --test tests/compact-window.test.js
```

- [ ] **Step 5: Commit**

```
git add scripts/compact-window.js tests/compact-window.test.js
git commit -m "compact-window: sync can keep an existing window"
```

## Task 2: `task.js start` fills a missing window from the built-in tier

**Files:**
- Modify: `scripts/task.js:765-775` — the `win` line in the `start` output builder
- Test: `tests/task.test.js`

**Interfaces:**
- Consumes: `compactWindow.sync(configDir, at, { keep })` from Task 1 (already `require`d in `scripts/task.js` as `compactWindow`)
- Produces: `start` prints `compact window: 350000 written to <file> — ask the user to restart Claude Desktop; …` on a config dir with no window, and nothing when a value exists.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing test**

In `tests/task.test.js`, directly after the test `start with compact.at unset leaves an existing window alone` (it uses `windowOf`, `root`, `run`, `A`, `B`), add:

```js
test('start with compact.at unset writes 350000 where there is no window, once', () => {
  const dir = root();
  const first = run(dir, ['start', '--session', A, '--task', 'x']);
  assert.equal(first.code, 0);
  assert.match(first.out, /compact window: 350000 written to .*settings\.json — ask the user to restart Claude Desktop/);
  assert.equal(windowOf(dir), '350000');
  const second = run(dir, ['start', '--session', B, '--task', 'y']);
  assert.equal(second.code, 0);
  assert.doesNotMatch(second.out, /compact window:/);
});

test('start with compact.at unset keeps a smaller existing window too', () => {
  const dir = root();
  fs.mkdirSync(path.join(dir, 'cfg'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'cfg', 'settings.json'), JSON.stringify({ env: { CLAUDE_CODE_AUTO_COMPACT_WINDOW: '120000' } }));
  const { out, code } = run(dir, ['start', '--session', A, '--task', 'x']);
  assert.equal(code, 0);
  assert.doesNotMatch(out, /compact window:/);
  assert.equal(windowOf(dir), '120000');
});
```

- [ ] **Step 2: Run it and watch it fail**

```
node --test tests/task.test.js
```

Expected: `start with compact.at unset writes 350000 …` fails — no `compact window:` line, `windowOf` is `null`.

- [ ] **Step 3: Write the minimal implementation**

In `scripts/task.js`, replace the comment and the `const win = …` statement (three lines of ternary) at about line 771 with:

```js
    // An explicit project or machine choice overwrites the window; the built-in tier only fills one in where the key is absent.
    const builtinAt = !prof.sources['compact.at'] || prof.sources['compact.at'] === 'builtin';
    const win = cfgForWindow && prof.values['compact.at']
        ? compactWindow.sync(cfgForWindow, prof.values['compact.at'], { keep: builtinAt })
        : { state: 'off' };
```

- [ ] **Step 4: Run it and watch it pass**

```
node --test tests/task.test.js
```

Expected: all `start …` window tests pass, including the pre-existing `start leaves the window alone when compact.at is off` and the declined-machine one.

- [ ] **Step 5: Commit**

```
git add scripts/task.js tests/task.test.js
git commit -m "task start: fill a missing compact window from the built-in tier"
```

## Task 3: gate-rest — the report rest is always open, and its summary is touch-ready

**Files:**
- Modify: `assets/station/gate-tab.js` — `gateRest()` drops the mermaid-only `open` and always writes it
- Modify: `assets/station/gate-frame.css` — the `gate-rest` rules, with the `<summary>` fixes (`:active`, `touch-action`, 44px under `(pointer:coarse)`)
- Test: `tests/station-gate-tab.test.js`
- Test: `tests/station-focus-page.test.js`

**Interfaces:**
- Consumes: none
- Produces: `gateRest(rest)` markup `<details class="gv-more" data-gv="rest" open data-block="gate-rest"><summary>…` for any non-empty rest (order matters: `keepOpen` in `focus-page.js` matches `data-gv="…"( open)?`).

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing tests**

In `tests/station-gate-tab.test.js`, replace the assertion at line 78 (`assert.match(html, /<details class="gv-more" data-gv="rest"><summary>報告其餘…`) with:

```js
    assert.match(html, /<details class="gv-more" data-gv="rest" open data-block="gate-rest"><summary>報告其餘<small>\d+ 行<\/small><\/summary><pre class="gv-rest">[\s\S]*## 盤點（patrol）/);
```

and, in `tests/station-gate-tab.test.js`, replace the whole test starting `a mermaid fence in the report rest is a data-mermaid figure and opens the fold; …` (about lines 275-286) with:

```js
test('the report rest is open whether or not it holds a mermaid fence, and a fence in it is a data-mermaid figure', () => {
    const rest = ['before', '```mermaid', 'flowchart TD', 'A-->B', '```', 'after'];
    global.window.FK_DIAGRAM = require('../assets/station/diagram.js');
    try {
        const html = V.gateTabHtml({ stage: 'build' }, report('build', BUILD, { rest }), PLAN);
        assert.match(html, /<details class="gv-more" data-gv="rest" open data-block="gate-rest">/);
        assert.match(html, /<pre class="gv-rest">before<\/pre><figure class="dg" data-mermaid data-l="2"/);
        assert.ok(html.includes('<code>flowchart TD\nA--&gt;B</code>'));
        assert.match(html, /<\/figure><pre class="gv-rest">after<\/pre><\/details>/);
        const plain = V.gateTabHtml({ stage: 'build' }, report('build', BUILD, { rest: ['a', 'b'] }), PLAN);
        assert.match(plain, /<details class="gv-more" data-gv="rest" open data-block="gate-rest"><summary>[^]*<pre class="gv-rest">a\nb<\/pre><\/details>/);
    } finally { delete global.window.FK_DIAGRAM; }
});

test('gate-frame.css gives the report-rest summary a pressed state, touch-action and a 44px target on coarse pointers', () => {
    const css = fs.readFileSync(path.join(ROOT, 'assets', 'station', 'gate-frame.css'), 'utf8');
    assert.match(css, /\.gt-frame \.gv-more\[data-gv=rest\] \.gv-rest\{[^}]*line-height:1\.75/);
    assert.match(css, /\.gt-frame \.gv-more>summary\{[^}]*touch-action:manipulation/);
    assert.match(css, /\.gt-frame \.gv-more>summary:active\{/);
    assert.match(css, /@media \(pointer:coarse\)\{\.gt-frame \.gv-more>summary\{[^}]*min-height:44px/);
});
```

In `tests/station-focus-page.test.js`, replace lines 219-220 (the two assertions that the first paint of a rest without a diagram is closed) with:

```js
    assert.match(d.focus.innerHTML, /data-gv="rest" open data-block="gate-rest"><summary/);
```

and, in `tests/station-focus-page.test.js`, replace line 231 (`assert.match(src, /<details class="gv-more" data-gv="rest"' \+ \(dg …`) with:

```js
    assert.match(src, /<details class="gv-more" data-gv="rest" open data-block="gate-rest">/);
```

- [ ] **Step 2: Run them and watch them fail**

```
node --test tests/station-gate-tab.test.js tests/station-focus-page.test.js
```

Expected: the rest-fold assertions and the CSS test fail.

- [ ] **Step 3: Write the minimal implementation**

In `assets/station/gate-tab.js`, in `gateRest(rest)`, change the `var` line so it no longer holds `dg`:

```js
            var parts = [], plain = [], i = 0, e, fence = /^\s*```\s*mermaid\b/i;
```

delete the line `dg = true;` inside the fence branch of `assets/station/gate-tab.js`, and replace the `return '<details …` line with:

```js
            return '<details class="gv-more" data-gv="rest" open data-block="gate-rest"><summary>' + loc('det.gateRest', '報告其餘') + '<small>' + loc('det.gateRestN', '{n} 行', { n: rest.length }) + '</small></summary>'
```

At the end of `assets/station/gate-frame.css`, add:

```css
/* ---- gate-rest: the report rest starts open; long lines wrap, CJK lines get the air they need; the summary is a touch target ---- */
.gt-frame .gv-more[data-gv=rest] .gv-rest{line-height:1.75;max-width:88ch}
.gt-frame .gv-more>summary{padding-block:6px;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.gt-frame .gv-more>summary:active{transform:scale(.98);transition:transform .12s ease-out}
@media (pointer:coarse){.gt-frame .gv-more>summary{box-sizing:border-box;min-height:44px;padding-block:12px}}
@media (prefers-reduced-motion:reduce){.gt-frame .gv-more>summary{transition:none}}
```

- [ ] **Step 4: Run them and watch them pass**

```
node --test tests/station-gate-tab.test.js tests/station-focus-page.test.js
```

- [ ] **Step 5: Commit**

```
git add assets/station/gate-tab.js assets/station/gate-frame.css tests/station-gate-tab.test.js tests/station-focus-page.test.js
git commit -m "gate page: the report rest is always open"
```

## Task 4: gate-task — the title wraps to three lines and one tap shows all of it

**Files:**
- Modify: `assets/station/gate-frame.css:15-18` — `.gt-task`, `.gh-link` rules and the new `.gt-task-more`
- Modify: `assets/station/gate-frame.js` — `head()` markup, the click handler in `listen()`, `diagrams(root)` measures, two `EN` strings
- Test: `tests/station-gate-frame.test.js`

**Interfaces:**
- Consumes: none (Task 3 also appends to `gate-frame.css`; this task edits lines 15-18 only)
- Produces: head markup `<h1 class="gt-task" data-block="gate-task"><a class="gh-link" …>…</a><button type="button" class="gt-task-more" data-gt-more aria-expanded="false" hidden>看完整標題</button></h1>`; `FK_GATE.diagrams(root)` first shows the button on every `.gt-task` under `root` whose link text is clipped (`scrollHeight > clientHeight + 1`).

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing tests**

At the end of `tests/station-gate-frame.test.js`, add:

```js
test('the task title is three lines at most, with a button for the whole of it and touch-ready link rules', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'gate-frame.css'), 'utf8');
    assert.doesNotMatch(css, /\.gt-task\{[^}]*white-space:nowrap/);
    assert.match(css, /\.gt-frame \.gt-task \.gh-link\{[^}]*-webkit-line-clamp:3/);
    assert.match(css, /\.gt-frame \.gt-task\.is-full \.gh-link\{[^}]*-webkit-line-clamp:unset/);
    assert.match(css, /\.gh-link\{[^}]*touch-action:manipulation/);
    assert.match(css, /\.gh-link:active\{/);
    assert.match(css, /@media \(hover:hover\) and \(pointer:fine\)\{[^@]*\.gh-link:hover\{/);
    assert.doesNotMatch(css, /(^|\n)\.gh-link:hover/);
    assert.match(css, /\.gt-task-more:active\{/);
    const html = boot().frame(args());
    assert.match(html, /<h1 class="gt-task" data-block="gate-task"><a class="gh-link" href="[^"]*" title="Gate frame&#10;/);
    assert.match(html, /<button type="button" class="gt-task-more" data-gt-more aria-expanded="false" hidden>看完整標題<\/button><\/h1>/);
});

test('the title button shows only where the clamp cut the title, and a click toggles the whole title', () => {
    const { G, D } = listening();
    const mk = (scroll, client) => {
        const cls = new Set();
        const btn = { hidden: true, attrs: {}, textContent: '看完整標題', setAttribute(k, v) { this.attrs[k] = v; } };
        const h = { classList: { toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)), contains: (c) => cls.has(c) },
            querySelector: (s) => (s === '.gh-link' ? { scrollHeight: scroll, clientHeight: client } : s === '[data-gt-more]' ? btn : null) };
        btn.closest = (s) => (s === '.gt-task' ? h : null);
        return { h, btn, cls };
    };
    const cut = mk(120, 60), whole = mk(60, 60);
    G.diagrams({ querySelectorAll: (s) => (s === '.gt-task' ? [cut.h, whole.h] : []) });
    assert.equal(cut.btn.hidden, false);
    assert.equal(whole.btn.hidden, true);
    D.on.click({ target: { closest: (s) => (s === '[data-gt-more]' ? cut.btn : null) } });
    assert.ok(cut.cls.has('is-full'));
    assert.equal(cut.btn.attrs['aria-expanded'], 'true');
    assert.equal(cut.btn.textContent, '收回標題');
    D.on.click({ target: { closest: (s) => (s === '[data-gt-more]' ? cut.btn : null) } });
    assert.ok(!cut.cls.has('is-full'));
    assert.equal(cut.btn.attrs['aria-expanded'], 'false');
    assert.equal(cut.btn.textContent, '看完整標題');
});
```

- [ ] **Step 2: Run them and watch them fail**

```
node --test tests/station-gate-frame.test.js
```

Expected: both new tests fail.

- [ ] **Step 3: Write the minimal implementation**

In `assets/station/gate-frame.css`, replace lines 15-18 (the `.gt-frame .gt-task{…}` rule and the three `.gh-link` rules) with:

```css
.gt-frame .gt-task{margin:0;font-size:18px;font-weight:700;letter-spacing:-.01em;line-height:1.35;color:var(--ink);white-space:normal;overflow-wrap:anywhere}
.gt-frame .gt-task .gh-link{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;line-clamp:3;overflow:hidden}
.gt-frame .gt-task.is-full .gh-link{display:inline;-webkit-line-clamp:unset;line-clamp:none;overflow:visible}
.gh-link{color:inherit;text-decoration:none;border-radius:4px;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.gh-link:active{opacity:.7}
.gh-link:focus-visible{outline:2px solid var(--keel);outline-offset:2px}
.gt-task-more{display:inline-flex;align-items:center;min-height:24px;margin:2px 0 0;padding:0 2px;border:0;border-radius:4px;background:transparent;font:600 12px var(--f-ui);color:var(--keel-deep);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.gt-task-more:focus-visible{outline:2px solid var(--keel);outline-offset:2px}
.gt-task-more:active{transform:scale(.97);transition:transform .12s ease-out}
@media (hover:hover) and (pointer:fine){.gh-link:hover{text-decoration:underline;text-decoration-color:var(--keel-mid);text-decoration-thickness:1.5px;text-underline-offset:4px}.gt-task-more:hover{text-decoration:underline;text-underline-offset:3px}}
@media (pointer:coarse){.gt-task-more{min-height:44px}}
@media (prefers-reduced-motion:reduce){.gt-task-more{transition:none}}
```

In `assets/station/gate-frame.js`, add to the `EN` table next to `'gf.unnamed'`:

```js
        'gf.titleMore': 'Show full title',
        'gf.titleLess': 'Collapse title',
```

in `assets/station/gate-frame.js`, in `head(s, stage)`, replace the `<h1 class="gt-task">…</h1>` concatenation (the three lines from `+ '<h1 class="gt-task">` through `+ esc(s.task || loc('gf.unnamed', '（未命名）')) + '</a></h1>'`) with:

```js
            + '<h1 class="gt-task" data-block="gate-task"><a class="gh-link" href="/#/s/' + encodeURIComponent(s.id) + '" title="' + esc(s.task || '') + '&#10;' + loc('gf.open', '在完整 station 開這個 session') + '">'
            + esc(s.task || loc('gf.unnamed', '（未命名）')) + '</a>'
            + '<button type="button" class="gt-task-more" data-gt-more aria-expanded="false" hidden>' + loc('gf.titleMore', '看完整標題') + '</button></h1>'
```

in `assets/station/gate-frame.js`, above `function diagrams(root)`, add:

```js
    // The button shows only where the three-line clamp cut the title; an opened title keeps its button.
    function titles(root) {
        if (!root || !root.querySelectorAll) return;
        [].forEach.call(root.querySelectorAll('.gt-task'), function (h) {
            if (h.classList.contains('is-full')) return;
            var a = h.querySelector('.gh-link'), b = h.querySelector('[data-gt-more]');
            if (a && b) b.hidden = a.scrollHeight <= a.clientHeight + 1;
        });
    }
    function titleToggle(btn) {
        var h = btn.closest('.gt-task');
        if (!h) return;
        var on = !h.classList.contains('is-full');
        h.classList.toggle('is-full', on);
        btn.setAttribute('aria-expanded', String(on));
        btn.textContent = on ? loc('gf.titleLess', '收回標題') : loc('gf.titleMore', '看完整標題');
    }
```

in `assets/station/gate-frame.js`, at the first line of the body of `diagrams(root)` (before `if (CUR.key === null …`), add:

```js
        titles(root);
```

in `assets/station/gate-frame.js`, in `listen(d)`, extend the click handler: add `tm = t.closest('[data-gt-more]')` to the `var` line and a branch, so it reads

```js
            var m = t.closest('[data-gq-more]'), p = t.closest('[data-gq-pick]'), s = t.closest('[data-gq-send]'), mc = t.closest('[data-gq-mic]'), tm = t.closest('[data-gt-more]');
            if (m) more(Number(m.getAttribute('data-gq-more')));
            else if (p) pick(Number(p.getAttribute('data-gq-pick')));
            else if (s) send();
            else if (mc) micToggle();
            else if (tm) titleToggle(tm);
```

and, still in `listen(d)` of `assets/station/gate-frame.js`, after the `keydown` listener line, add:

```js
        if (w && w.addEventListener) w.addEventListener('resize', function () { titles(doc); });
```

- [ ] **Step 4: Run them and watch them pass**

```
node --test tests/station-gate-frame.test.js tests/station-gate-talk.test.js
```

- [ ] **Step 5: Commit**

```
git add assets/station/gate-frame.css assets/station/gate-frame.js tests/station-gate-frame.test.js
git commit -m "gate page: task title is three lines with a show-all button"
```

## Task 5: gate-diagram frame — grows with the drawing, folds to one window, touch-ready

**Files:**
- Modify: `assets/station/diagram.css:15-17` — comment and `.gt-frame .dg-pan` rule; add the fold, room and touch rules after it
- Test: `tests/station-diagram.test.js`

**Interfaces:**
- Consumes: none
- Produces: CSS contract Tasks 6 and 8 rely on: `.dg[data-fold]` holds the gate pan to `min(max(var(--dg-ph,460px),180px),70svh)`; `.dg-room` (the fold and full-screen buttons) is hidden everywhere except inside `.gt-frame`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing test**

In `tests/station-diagram.test.js`, replace the test `diagram.css sizes the gate frame from those properties, no longer fixes it at 460px, and leaves the phone box alone` (lines 247-253) with:

```js
test('diagram.css sizes the gate frame from those properties with no 85vh cap, folds to 70svh, and leaves the phone box alone', () => {
    const css = fs.readFileSync(path.join(ASSETS, 'diagram.css'), 'utf8');
    assert.doesNotMatch(css, /\.gt-frame \.dg-pan\{height:460px\}/);
    assert.doesNotMatch(css, /85vh/);
    assert.match(css, /\.gt-frame \.dg-pan\{height:max\(var\(--dg-ph,460px\),180px\)\}/);
    assert.match(css, /\.gt-frame \.dg\[data-fold\] \.dg-pan\{height:min\(max\(var\(--dg-ph,460px\),180px\),70svh\)\}/);
    assert.match(css, /\.gt-frame \.dg\[data-fold\] \.dg-pan::after\{[^}]*linear-gradient/);
    assert.match(css, /\.gt-frame \.dg\{[^}]*width:max\(100%,var\(--dg-want\)\)/);
    assert.match(css, /\.dg-room\{display:none/);
    assert.match(css, /\.gt-frame \.dg-room\{display:inline-flex\}/);
    assert.match(css, /\.dg-room \.btn\[aria-pressed="true"\]\{/);
    assert.match(css, /\.dg-bar \.btn:active/);
    assert.match(css, /@media \(pointer:coarse\),\(max-width:480px\)\{[^@]*min-height:44px/);
    assert.doesNotMatch(fs.readFileSync(path.join(ASSETS, 'mobile.css'), 'utf8'), /--dg-/);
});
```

- [ ] **Step 2: Run it and watch it fail**

```
node --test tests/station-diagram.test.js
```

Expected: the new test fails on `85vh`.

- [ ] **Step 3: Write the minimal implementation**

In `assets/station/diagram.css`, replace the two comment lines above `.gt-frame .dg{…}` and the `.gt-frame .dg-pan{…}` line (keep the `.gt-frame .dg{…}` rule between them exactly as it is) so the block reads:

```css
/* gate page: the figure is as wide as the drawing needs, up to the window less 24px a side, and breaks out of the 1440px column, centred on it;
   its pan is as tall as the drawing opens at (diagram.js writes --dg-w and --dg-ph), at least 180px and with no upper bound. 收合 (data-fold) holds it to one window, 70svh. A hand-dragged height still wins. */
```

Then, in `assets/station/diagram.css`, replace the `.gt-frame .dg-pan{…}` line with this block (the existing `prefers-reduced-motion` line at the end of the file already covers the transitions):

```css
.gt-frame .dg-pan{height:max(var(--dg-ph,460px),180px)}
.gt-frame .dg[data-fold] .dg-pan{height:min(max(var(--dg-ph,460px),180px),70svh)}
.gt-frame .dg[data-fold] .dg-pan::after{content:"";position:absolute;inset:auto 0 0;height:36px;pointer-events:none;background:linear-gradient(to bottom,transparent,var(--panel))}
/* 收合 / 全螢幕: only the gate page offers them */
.dg-room{display:none;align-items:center;gap:4px}
.gt-frame .dg-room{display:inline-flex}
.dg-room .btn{min-height:28px;height:28px;padding:0 10px;font-size:12px;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.dg-room .btn[aria-pressed="true"]{border-color:var(--keel);color:var(--ink);background:var(--keel-tint)}
.dg-bar .btn:active,.dg .perseg button:active{transform:scale(.97);transition:transform .12s ease-out}
@media (pointer:coarse),(max-width:480px){.gt-frame .dg .dg-bar .btn,.gt-frame .dg .perseg button{min-height:44px;height:44px;padding:0 12px}.gt-frame .dg-zoom{margin-left:0}}
```


- [ ] **Step 4: Run it and watch it pass**

```
node --test tests/station-diagram.test.js
```

- [ ] **Step 5: Commit**

```
git add assets/station/diagram.css tests/station-diagram.test.js
git commit -m "gate diagram: the frame follows the drawing, no 85vh cap, fold at 70svh"
```

## Task 6: gate-diagram buttons — fold and full-screen in the bar, fold works

**Files:**
- Modify: `assets/station/diagram.js` — `EN` table, `fence()` markup, the fold branch of the figure click handler in `one()`
- Test: `tests/station-diagram-room.test.js` (new; `git add` it)

**Interfaces:**
- Consumes: the `.dg[data-fold]` and `.dg-room` CSS from Task 5
- Produces: `fence(code, line)` now carries `data-block="gate-diagram"` and, inside the bar, `<div class="dg-room" role="group" …><button type="button" class="btn" data-dg-fold aria-pressed="false" …>收合</button><button type="button" class="btn" data-dg-full aria-haspopup="dialog">全螢幕</button></div>`; a click on `[data-dg-fold]` toggles `data-fold` on the figure, the button's `aria-pressed`, `textContent` (`收合` / `展開全部`) and `title`, and clears a hand-dragged inline `pan.style.height`. Task 8 adds the `[data-dg-full]` handler.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing test**

Create `tests/station-diagram-room.test.js`:

```js
'use strict';
// assets/station/diagram.js: the gate page's 收合 / 全螢幕 buttons in the bar, and what 收合 does to a drawn figure.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'diagram.js'), 'utf8');

function boot() {
    const win = {};
    const box = vm.createContext({ window: win, document: { head: { appendChild() {} } }, module: { exports: {} } });
    vm.runInContext(SRC, box, { filename: 'diagram.js' });
    return win.FK_DIAGRAM;
}

function figure() {
    const attrs = {}, handlers = {};
    const pan = { innerHTML: '', style: { height: '120px' }, querySelectorAll: () => [], addEventListener() {} };
    const fig = {
        querySelector: (s) => (s === 'code' ? { textContent: 'flowchart TD\n  A-->B' } : s === '[data-dg-pan]' ? pan : s === '[data-dg-scale]' ? { textContent: '' } : s === '[data-dg-err]' ? { hidden: true } : null),
        querySelectorAll: () => [], setAttribute(k, v) { attrs[k] = String(v); }, getAttribute: (k) => attrs[k],
        removeAttribute(k) { delete attrs[k]; }, addEventListener(t, f) { handlers[t] = f; } };
    const ctl = { scale: 1, fit: 1, zoomTo() {}, zoomBy() {}, reset() {} };
    const pele = { render: () => ({ svg: '<svg></svg>' }), enableZoom: () => ctl };
    return { fig, pan, attrs, handlers, pele };
}

test('fence puts 收合 and 全螢幕 in the bar and names the block', () => {
    const h = boot().fence('flowchart TD\n  A-->B', 3);
    assert.match(h, /<div class="dg-room" role="group" aria-label="圖框大小">/);
    assert.match(h, /<button type="button" class="btn" data-dg-fold aria-pressed="false" title="[^"]+">收合<\/button>/);
    assert.match(h, /<button type="button" class="btn" data-dg-full aria-haspopup="dialog">全螢幕<\/button>/);
    assert.match(h, /data-view="source" data-block="gate-diagram">/);
});

test('a click on 收合 holds the frame to one window and a second click lets it follow the drawing again', () => {
    const D = boot(), f = figure();
    D.draw({ querySelectorAll: () => [f.fig] }, { pele: f.pele });
    const btn = { attrs: {}, textContent: '收合', title: '', setAttribute(k, v) { this.attrs[k] = v; } };
    const click = () => f.handlers.click({ target: { closest: (s) => (s === '[data-dg-fold]' ? btn : null) } });
    click();
    assert.equal(f.attrs['data-fold'], '1');
    assert.equal(btn.attrs['aria-pressed'], 'true');
    assert.equal(btn.textContent, '展開全部');
    assert.equal(f.pan.style.height, '', 'a hand-dragged height is dropped');
    click();
    assert.equal(f.attrs['data-fold'], undefined);
    assert.equal(btn.attrs['aria-pressed'], 'false');
    assert.equal(btn.textContent, '收合');
});
```

- [ ] **Step 2: Run it and watch it fail**

```
node --test tests/station-diagram-room.test.js
```

Expected: both tests fail (`dg-room` absent; no fold branch).

- [ ] **Step 3: Write the minimal implementation**

In `assets/station/diagram.js`, add to the `EN` table after `'dg.view'`:

```js
        'dg.room': 'Frame size',
        'dg.fold': 'Fold',
        'dg.unfold': 'Show all',
        'dg.foldT': 'Hold the frame to one window height; drag inside it to pan',
        'dg.unfoldT': 'Let the frame follow the whole drawing',
        'dg.full': 'Full screen',
```

in `assets/station/diagram.js`, in `fence()`, change the opening `<figure …>` line to end with the block name:

```js
        return '<figure class="dg" data-mermaid data-l="' + Number(line) + '" data-view="source" data-block="gate-diagram">'
```

and, in the same `fence()` of `assets/station/diagram.js`, insert between the `dg-zoom` group's closing line (`… + loc('dg.fit', '看整張') + '</button></div>'`) and the `perseg dg-sw` line:

```js
            + '<div class="dg-room" role="group" aria-label="' + loc('dg.room', '圖框大小') + '">'
            + '<button type="button" class="btn" data-dg-fold aria-pressed="false" title="' + loc('dg.foldT', '收合成一個視窗高，在框裡拖曳平移') + '">' + loc('dg.fold', '收合') + '</button>'
            + '<button type="button" class="btn" data-dg-full aria-haspopup="dialog">' + loc('dg.full', '全螢幕') + '</button></div>'
```

in `assets/station/diagram.js`, in `one()`'s `fig.addEventListener('click', …)` handler, change the `var` line to add `fo`, and add the branch right after the `if (g) { … return; }` line:

```js
            var t = e && e.target, g, z, v, c, fo;
```

Then, in that same handler of `assets/station/diagram.js`, add the fold branch right after the `if (g) { … return; }` line:

```js
            fo = t.closest('[data-dg-fold]');
            if (fo) {
                var folded = !fig.getAttribute('data-fold');
                if (folded) fig.setAttribute('data-fold', '1'); else fig.removeAttribute('data-fold');
                if (pan.style) pan.style.height = '';
                fo.setAttribute('aria-pressed', String(folded));
                fo.textContent = folded ? loc('dg.unfold', '展開全部') : loc('dg.fold', '收合');
                fo.title = folded ? loc('dg.unfoldT', '圖框回到圖的高度，整張攤開') : loc('dg.foldT', '收合成一個視窗高，在框裡拖曳平移');
                return;
            }
```

- [ ] **Step 4: Run it and watch it pass**

```
node --test tests/station-diagram-room.test.js tests/station-diagram.test.js
```

Expected: both files pass, including the existing "diagram.js has English for every Chinese string it shows".

- [ ] **Step 5: Commit**

```
git add assets/station/diagram.js tests/station-diagram-room.test.js
git commit -m "gate diagram: fold and full-screen buttons, fold works"
```

## Task 7: gate-diagram full-screen dialog styles, with safe-area and a pressed close

**Files:**
- Modify: `assets/station/diagram.css` — append the `.dg-full` block before the final `prefers-reduced-motion` line
- Test: `tests/station-diagram.test.js`

**Interfaces:**
- Consumes: Task 5's `.dg-room` rules (the full-screen copy of the figure hides them)
- Produces: CSS for markup Task 8 builds: `<dialog class="dg-full"><div class="dg-full-h"><h2 id>…</h2><button class="btn dg-full-x" data-dg-close>…</button></div><div class="dg-full-b"><figure class="dg">…</figure></div></dialog>`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing test**

In `tests/station-diagram.test.js`, directly after the test changed in Task 5, add:

```js
test('diagram.css styles the full-screen dialog: safe-area insets, a pressed close, a 44px close on touch', () => {
    const css = fs.readFileSync(path.join(ASSETS, 'diagram.css'), 'utf8');
    assert.match(css, /\.dg-full\{[^}]*height:calc\(100dvh - 32px\)/);
    assert.match(css, /\.dg-full\{[^}]*padding-bottom:env\(safe-area-inset-bottom\)/);
    assert.match(css, /\.dg-full\{[^}]*padding-left:env\(safe-area-inset-left\)/);
    assert.match(css, /\.dg-full\{[^}]*padding-right:env\(safe-area-inset-right\)/);
    assert.match(css, /\.dg-full-h\{[^}]*env\(safe-area-inset-top\)/);
    assert.match(css, /\.dg-full::backdrop\{/);
    assert.match(css, /\.dg-full-x:active\{/);
    assert.match(css, /\.dg-full-x\{[^}]*touch-action:manipulation/);
    assert.match(css, /@media \(pointer:coarse\)\{\.dg-full-x\{[^}]*min-height:44px/);
    assert.match(css, /\.dg-full \.dg-pan\{[^}]*flex:1/);
});
```

- [ ] **Step 2: Run it and watch it fail**

```
node --test tests/station-diagram.test.js
```

- [ ] **Step 3: Write the minimal implementation**

In `assets/station/diagram.css`, immediately above the last line (`@media (prefers-reduced-motion:reduce){.dg *{transition:none!important}}`), add:

```css
/* 全螢幕: a modal dialog on <body> on a solid scrim; the drawing fills it and is drawn again there */
.dg-full{box-sizing:border-box;width:calc(100vw - 32px);max-width:none;height:calc(100dvh - 32px);max-height:none;padding:0;padding-bottom:env(safe-area-inset-bottom);padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right);border:1px solid var(--rule2);border-radius:var(--r);background:var(--panel);color:var(--ink);box-shadow:var(--lift);overflow:hidden}
.dg-full[open]{display:flex;flex-direction:column}
.dg-full::backdrop{background:color-mix(in srgb,var(--term) 72%,transparent)}
.dg-full-h{display:flex;align-items:center;gap:12px;padding:8px 10px 8px 16px;padding-top:max(8px,env(safe-area-inset-top));border-bottom:1px solid var(--rule)}
.dg-full-h h2{margin:0;flex:1;min-width:0;font-size:14px;font-weight:700;line-height:1.4}
.dg-full-x{min-height:32px;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.dg-full-x:active{transform:scale(.97);transition:transform .12s ease-out}
.dg-full-x:focus-visible{outline:2px solid var(--keel);outline-offset:2px}
.dg-full-b{flex:1;min-height:0;display:flex}
.dg-full .dg{flex:1;display:flex;flex-direction:column;width:auto;margin:0;border:0;border-radius:0}
.dg-full .dg-pan{flex:1;height:auto;min-height:0;resize:none}
.dg-full .dg-room,.dg-full .dg-foot{display:none}
@media (pointer:coarse){.dg-full-x{min-height:44px;height:44px;padding:0 12px}}
```

- [ ] **Step 4: Run it and watch it pass**

```
node --test tests/station-diagram.test.js
```

- [ ] **Step 5: Commit**

```
git add assets/station/diagram.css tests/station-diagram.test.js
git commit -m "gate diagram: full-screen dialog styles"
```

## Task 8: gate-diagram full-screen — showModal, redraw inside, focus returns

**Files:**
- Modify: `assets/station/diagram.js` — `EN` strings, `openFull()` above `one()`, the `[data-dg-full]` branch of the figure click handler
- Test: `tests/station-diagram-full.test.js` (new; `git add` it)

**Interfaces:**
- Consumes: `fence(code, line)` (with the `data-dg-full` button) and the fold branch of the click handler from Task 6; the `.dg-full` markup contract of Task 7
- Produces: internal `openFull(from, code, line, pele)`: appends a `dialog.dg-full` to `document.body`, `showModal()`s it, calls `draw(dlg, { pele })`, closes on `[data-dg-close]` (and Esc, which the dialog does itself), removes itself on `close` and focuses `from`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing test**

Create `tests/station-diagram-full.test.js`:

```js
'use strict';
// assets/station/diagram.js: 全螢幕 draws the same figure again in a modal dialog on <body>;
// closing it removes the dialog and gives focus back to the button that opened it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'diagram.js'), 'utf8');

function boot(document) {
    const win = {};
    const box = vm.createContext({ window: win, document, module: { exports: {} } });
    vm.runInContext(SRC, box, { filename: 'diagram.js' });
    return win.FK_DIAGRAM;
}

function dialog() {
    const d = { attrs: {}, on: {}, innerHTML: '', className: '', shown: false, removed: false,
        setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(t, f) { this.on[t] = f; },
        showModal() { this.shown = true; }, close() { this.on.close(); }, remove() { this.removed = true; },
        querySelector: () => null, querySelectorAll: () => [] };
    return d;
}

function figure() {
    const attrs = { 'data-l': '4' }, handlers = {};
    const pan = { innerHTML: '', style: {}, querySelectorAll: () => [], addEventListener() {} };
    const fig = {
        querySelector: (s) => (s === 'code' ? { textContent: 'flowchart TD\n  A["x < y"]-->B' } : s === '[data-dg-pan]' ? pan : s === '[data-dg-scale]' ? { textContent: '' } : s === '[data-dg-err]' ? { hidden: true } : null),
        querySelectorAll: () => [], setAttribute(k, v) { attrs[k] = String(v); }, getAttribute: (k) => attrs[k],
        removeAttribute(k) { delete attrs[k]; }, addEventListener(t, f) { handlers[t] = f; } };
    const ctl = { scale: 1, fit: 1, zoomTo() {}, zoomBy() {}, reset() {} };
    const pele = { render: () => ({ svg: '<svg></svg>' }), enableZoom: () => ctl };
    return { fig, handlers, pele };
}

test('a click on 全螢幕 opens a modal dialog on the body holding the same drawing, and closing it returns focus', () => {
    const made = [], body = [];
    const document = { head: { appendChild() {} }, body: { appendChild: (el) => body.push(el) }, createElement: () => { const d = dialog(); made.push(d); return d; } };
    const D = boot(document), f = figure();
    D.draw({ querySelectorAll: () => [f.fig] }, { pele: f.pele });
    let focused = 0;
    const from = { focus() { focused++; } };
    f.handlers.click({ target: { closest: (s) => (s === '[data-dg-full]' ? from : null) } });
    assert.equal(made.length, 1);
    const dlg = made[0];
    assert.equal(body[0], dlg);
    assert.equal(dlg.shown, true);
    assert.equal(dlg.className, 'dg-full');
    assert.match(dlg.innerHTML, /<div class="dg-full-h"><h2 id="dg-full-t\d+">mermaid 流程圖 · 全螢幕<\/h2><button type="button" class="btn dg-full-x" data-dg-close>關閉<\/button><\/div>/);
    assert.match(dlg.attrs['aria-labelledby'], /^dg-full-t\d+$/);
    assert.ok(dlg.innerHTML.includes('<div class="dg-full-b"><figure class="dg" data-mermaid data-l="4"'));
    assert.ok(dlg.innerHTML.includes('x &lt; y'), 'the source is escaped');
    dlg.on.click({ target: { closest: (s) => (s === '[data-dg-close]' ? {} : null) } });
    assert.equal(dlg.removed, true);
    assert.equal(focused, 1);
});

test('a click that is not on the close button leaves the dialog open', () => {
    const made = [];
    const document = { head: { appendChild() {} }, body: { appendChild() {} }, createElement: () => { const d = dialog(); made.push(d); return d; } };
    const D = boot(document), f = figure();
    D.draw({ querySelectorAll: () => [f.fig] }, { pele: f.pele });
    f.handlers.click({ target: { closest: (s) => (s === '[data-dg-full]' ? {} : null) } });
    made[0].on.click({ target: { closest: () => null } });
    assert.equal(made[0].removed, false);
});

test('diagram.js has English for the dialog title and the close button', () => {
    const D = boot({ head: { appendChild() {} } });
    assert.equal(D.EN['dg.fullT'], 'Mermaid diagram · full screen');
    assert.equal(D.EN['dg.close'], 'Close');
});
```

- [ ] **Step 2: Run it and watch it fail**

```
node --test tests/station-diagram-full.test.js
```

Expected: all three fail (no handler, no `EN` keys).

- [ ] **Step 3: Write the minimal implementation**

In `assets/station/diagram.js`, add to the `EN` table after `'dg.full'`:

```js
        'dg.fullT': 'Mermaid diagram · full screen',
        'dg.close': 'Close',
```

in `assets/station/diagram.js`, above `// draws one figure; returns a reader of its marks.` (before `function one`), add:

```js
    // 全螢幕: the same drawing again in a modal dialog on <body>. Esc closes it (the dialog does that itself),
    // and focus goes back to the button that opened it.
    var FULL = 0;
    function openFull(from, code, line, pele) {
        if (!doc || !doc.body || !doc.createElement) return;
        var dlg = doc.createElement('dialog'), id = 'dg-full-t' + (++FULL), x;
        dlg.className = 'dg-full';
        dlg.setAttribute('aria-labelledby', id);
        dlg.innerHTML = '<div class="dg-full-h"><h2 id="' + id + '">' + loc('dg.fullT', 'mermaid 流程圖 · 全螢幕') + '</h2>'
            + '<button type="button" class="btn dg-full-x" data-dg-close>' + loc('dg.close', '關閉') + '</button></div>'
            + '<div class="dg-full-b">' + fence(code, line) + '</div>';
        dlg.addEventListener('click', function (e) {
            var t = e && e.target;
            if (t && t.closest && t.closest('[data-dg-close]')) dlg.close();
        });
        dlg.addEventListener('close', function () {
            dlg.remove();
            if (from && from.focus) from.focus();
        });
        doc.body.appendChild(dlg);
        dlg.showModal();
        x = dlg.querySelector('[data-dg-close]');
        if (x && x.focus) x.focus();
        draw(dlg, { pele: pele });
    }

```

and in `one()`'s click handler of `assets/station/diagram.js`, add `fu` to the `var` line (`var t = e && e.target, g, z, v, c, fo, fu;`) and, right after the `fo` branch Task 6 added, add:

```js
            fu = t.closest('[data-dg-full]');
            if (fu) { openFull(fu, code, fig.getAttribute('data-l'), pele); return; }
```

- [ ] **Step 4: Run it and watch it pass**

```
node --test tests/station-diagram-full.test.js tests/station-diagram-room.test.js tests/station-diagram.test.js
```

Expected: all pass, including the English-table test (`dg.fullT`, `dg.close` are used and have no CJK in `EN`).

- [ ] **Step 5: Commit**

```
git add assets/station/diagram.js tests/station-diagram-full.test.js
git commit -m "gate diagram: full-screen dialog"
```

## Task 9: `.btn:hover` only where a pointer can hover

**Files:**
- Modify: `assets/station/station.css:242` — the `.btn` hover rule
- Test: `tests/station-gate-frame.test.js`

**Interfaces:**
- Consumes: none
- Produces: `.btn:hover` applies only inside `@media (hover:hover) and (pointer:fine)`; `.btn:active` gives the touch feedback instead.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing test**

At the end of `tests/station-gate-frame.test.js`, add:

```js
test('station.css applies .btn:hover only where a pointer can hover, and gives a pressed state to the rest', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'station.css'), 'utf8');
    assert.doesNotMatch(css, /(^|\n)\.btn:hover\{/);
    assert.match(css, /@media \(hover:hover\) and \(pointer:fine\)\{\.btn:hover\{color:var\(--ink\);background:var\(--wash\)\}\}/);
    assert.match(css, /\n\.btn:active\{[^}]*background:var\(--wash\)/);
});
```

- [ ] **Step 2: Run it and watch it fail**

```
node --test tests/station-gate-frame.test.js
```

- [ ] **Step 3: Write the minimal implementation**

In `assets/station/station.css`, replace line 242 (`.btn:hover{color:var(--ink);background:var(--wash)}`) with:

```css
@media (hover:hover) and (pointer:fine){.btn:hover{color:var(--ink);background:var(--wash)}}
.btn:active{color:var(--ink);background:var(--wash)}
```

- [ ] **Step 4: Run it and watch it pass**

```
node --test tests/station-gate-frame.test.js
```

Then run the station line-count and shell tests that read `station.css`: `node --test tests/station-src.test.js tests/station-shell.test.js` (skip any name that does not exist).

- [ ] **Step 5: Commit**

```
git add assets/station/station.css tests/station-gate-frame.test.js
git commit -m "station: .btn:hover only on hover-capable pointers"
```

## Coverage

| promise | task |
|---|---|
| `.gt-frame .dg-pan` 拿掉 85vh 上限；收合狀態 70svh 加底部漸層；全螢幕 dialog 樣式含 safe-area | Task 5, Task 7 |
| 收合／展開全部、全螢幕（showModal，關閉回焦點）按鈕；全螢幕內重畫 | Task 6, Task 8 |
| `報告其餘` details 一律 open | Task 3 |
| `.gt-task` 三行 line-clamp，被截時顯示「看完整標題」 | Task 4 |
| builtin 來源也同步：只在鍵不存在時寫 350000，已有值不覆蓋 | Task 1, Task 2 |
| 對應測試：tests/station-diagram.test.js、station-gate-tab.test.js、station-gate-frame.test.js、compact-window.test.js | Task 1, Task 3, Task 4, Task 5, Task 7, Task 9 |
| a11y：clean。 | struck — a review result, nothing to build; Task 8 keeps focus return and Task 4 keeps `aria-expanded` |
| data-extremes：clean；412px 下 SVG 縮放與「沒有圖」的空狀態未畫，未判。 | struck — a review result; the 412px and no-diagram states go to verify's render shots |
| mobile-web：9 項不合格，build 時一併修 | Task 3 (summary `:active`, `touch-action`, 44px), Task 4 (`.gh-link` hover, `:active`, `touch-action`), Task 7 (`.dg-full-x:active`, safe-area), Task 9 (`.btn:hover`) |
| gate 頁 `.dg-pan` 的 CSS 不再含 `85vh` | Task 5 |
| 沒有 mermaid 的報告其餘 details 帶 `open` | Task 3 |
| `.gt-task` 不是 `nowrap` | Task 4 |
| 全新 config 目錄跑 `task.js start` 後 settings.json 有 `CLAUDE_CODE_AUTO_COMPACT_WINDOW=350000` 而已有值者不變 | Task 2 |
| 外加 render 截圖：7 個 300 字節點的圖整張可讀。 | struck — a screenshot taken at verify with the render script, not a task |
