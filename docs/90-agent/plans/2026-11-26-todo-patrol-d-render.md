---
status: design-intent
task: task-20261126T144538
date: 2026-11-26
---

# TODO 全表盤點 — group D render Implementation Plan

**Goal:** close render-13, render-14 and render-15 (prefers-contrast first): an accessible-name check in the a11y probe, a 200% text level in the stress probe, and an optional `contrast` page key that render.js applies through CDP.
**Architecture:** each entry lands in its own file with its own test file, so the three tasks share nothing and go out at once. The a11y probe gains a seventh in-page check; the stress probe rewrites text once and measures at two root font sizes, each level reporting only what is new to it; render.js builds its emulated-media list in one exported function and reads a page's `contrast` key straight from render.json, because `lib/shots.js` is not this group's file.
**Tech Stack:** Node >= 22.13 (`package.json` engines), CommonJS, `node:test`, raw CDP over `WebSocket` (no dependencies — `package.json` has none and the 2026-11-26-mobile-agent-testers ruling keeps it so).
**Spec:** [survey.md](../records/task-20261126T144538/survey.md) — Ready render-13, render-14, render-15; entry files docs/90-agent/todo/render-13.md, render-14.md, render-15.md.
**Planned at:** cf4e5fd27

## Global Constraints

- `'use strict';` first line, four-space indent, single quotes, CommonJS `require` — as every file in `lib/probes/` and `scripts/render.js`.
- No dependency may be added; `package.json` has no `dependencies` key. CDP is spoken directly (`scripts/render.js` `connect`), never through Playwright or Puppeteer.
- A probe module exports `{ key, flag, order?, run(cdp, ctx) }` (`scripts/render.js:93-100`); its result lands in `<stem>.<key>.json` and the index row's `<key>`; `findings` is what the render reviewer turns into fixes (`agents/fankeel-render-reviewer.md:57`). The flag names `--a11y` and `--stress` do not change — group E runs `node scripts/render.js --stress` after this group (index `## 共用介面`).
- `stress.order` stays 99: it rewrites the page, so it runs last (`scripts/render.js:96`).
- What a check cannot measure goes to `unmeasured`, never counted as passing (`lib/probes/a11y.js:8-10`).
- Controls under `aria-hidden="true"`, `inert`, a closed `<details>`, or `:disabled` are no target (`lib/probes/a11y.js:11`, `outOfReach`).
- A browser test carries `@slow` in its name and `{ skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }`; temp dirs come from `tests/tmp.js`; `npm run test:fast` skips `@slow` (`package.json` scripts).
- Each implementer runs only its own test file: `node --test tests/<file>.test.js`. The parent runs `node scripts/suite.js --fast` before committing the group.
- A page in `.fankeel/render.json` without the new key sends exactly the CDP commands it sends today (render-15 完成條件).
- Porting the borrowed approach keeps the MIT notice: name pierridotite/mobile-agent-testers and its MIT licence in the comment where the approach lands (ruling :208).
- Entries close through `record.js write` at land; no task edits `docs/90-agent/todo/render-1*.md`.

## Risks

- `lib/shots.js` `parseTargets` keeps only `viewport`/`theme` per page in its `look` map and is not this group's file — Task 3 — Task 3 reads `contrast` itself from the same render.json text in `runConfig` (`contrastOf`), and validates it before the browser lookup so a bad value exits 2 like a bad `theme`; moving it into `lib/shots.js` is in the notes file.
- The CDP feature name `prefers-contrast` was named from memory in the ruling (:191) — Task 3 — its `@slow` test reads `matchMedia('(prefers-contrast: more)')` back out of the dumped DOM; if it reads false, check `Emulation.setEmulatedMedia` in the Chrome DevTools Protocol docs before anything else.
- The name check may report icon-only buttons on the station pages that verify shoots — Task 1 — that is the point of render-13; `tests/station-real-305.test.js:48` only fails on `reflow`, so no existing test turns red; the implementer runs `tests/render-a11y.test.js` and `tests/render-a11y-hidden.test.js` too, since they read the same probe.
- A second stress level could add findings to the existing stress fixtures — Task 2 — `added` stays the 125% level only, and the implementer runs `tests/render-stress.test.js` unchanged.

## Task 1: a11y accessible-name check (render-13)

**Files:**
- Modify: `lib/probes/a11y.js` — header says seven checks; `collect()` gathers controls with no name; `classify()` turns them into `name` errors
- Read: `tests/render-a11y.test.js` — the `raw()` and `cells()` helpers copied below; it must stay green
- Read: `tests/render-a11y-hidden.test.js` — the render-11 exclusions the new check honours; must stay green
- Read: `tests/tmp.js` — temp dir helper
- Read: `lib/browser.js` — `findBrowser`
- Test: `tests/probe-a11y-name.test.js`

**Interfaces:**
- Consumes: none
- Produces: `classify(raw)` reads optional `raw.names: Array<{ sel: string }>` and emits `{ check: 'name', sel, detail }` errors; `measured` becomes `['reflow', 'focus-visible', 'contrast', 'tap-target', 'tap-spacing', 'reduced-motion', 'name']`

**Flows:** none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test.

In `tests/probe-a11y-name.test.js`, write:

```js
'use strict';
// render-13: a control a screen reader cannot name — no text, aria-label,
// aria-labelledby, <label>, title or img alt — is an a11y `name` error.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { classify } = require('../lib/probes/a11y.js');
const { findBrowser } = require('../lib/browser.js');
const tmp = require('./tmp.js');

const raw = (o) => Object.assign({ reflow: { sw: 320, cw: 320 }, focus: [], contrast: [], targets: [], motion: { declared: 0, media: false } }, o);

test('a control with no name is a name error; a raw without names gives none', () => {
    const got = classify(raw({ names: [{ sel: 'button#icon' }] }));
    assert.deepEqual(got.errors, [{ check: 'name', sel: 'button#icon', detail: 'no accessible name (no text, aria-label, aria-labelledby, label, title or img alt)' }]);
    assert.deepEqual(got.findings, ['name button#icon: no accessible name (no text, aria-label, aria-labelledby, label, title or img alt)']);
    assert.deepEqual(classify(raw({})).errors, []);
});

test('measured lists seven checks, name last, and the header says seven', () => {
    assert.deepEqual(classify(raw({})).measured, ['reflow', 'focus-visible', 'contrast', 'tap-target', 'tap-spacing', 'reduced-motion', 'name']);
    const src = fs.readFileSync(path.join(__dirname, '..', 'lib', 'probes', 'a11y.js'), 'utf8');
    assert.match(src, /seven checks/);
    assert.doesNotMatch(src, /six checks/);
});

function cells(pages) {
    const dir = tmp('fankeel-a11y-name-');
    const list = pages.map(([name, html]) => {
        const page = path.join(dir, name + '.html');
        fs.writeFileSync(page, '<!doctype html><meta charset="utf-8">' + html);
        return { name, url: page };
    });
    const cfg = path.join(dir, 'render.json');
    fs.writeFileSync(cfg, JSON.stringify({ pages: list, roles: [{ name: 'guest' }] }));
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'render.js'), '--config', cfg, '--out', dir, '--a11y'], { encoding: 'utf8', windowsHide: true, timeout: 240000 });
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const rows = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).cells;
    return (name) => rows.find((c) => c.page === name).a11y;
}

const BTN = 'style="width:60px;height:50px;outline:2px solid #00f;border:0;background:#eee;color:#000"';
const ICON = '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M4 4h16v16H4z"/></svg>';
const named = (a11y) => a11y.errors.filter((e) => e.check === 'name').map((e) => e.sel);

test('in a browser: an svg-only button is reported, the same button with aria-label, title or labelledby is not @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const get = cells([
        ['icon', '<body><button id="icon" ' + BTN + '>' + ICON + '</button></body>'],
        ['labelled', '<body><button id="labelled" aria-label="Close" ' + BTN + '>' + ICON + '</button></body>'],
        ['others', '<body><span id="cap">Search</span>'
            + '<button id="by" aria-labelledby="cap" ' + BTN + '>' + ICON + '</button>'
            + '<button id="titled" title="Menu" ' + BTN + '>' + ICON + '</button>'
            + '<a id="pic" href="#x" style="display:inline-block;width:60px;height:50px"><img alt="Home" width="20" height="20" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></a>'
            + '<label for="q">Query</label><input id="q" style="width:120px;height:44px">'
            + '<div role="button" tabindex="0" id="roled" ' + BTN + '>' + ICON + '</div>'
            + '<div aria-hidden="true"><button id="behind" ' + BTN + '>' + ICON + '</button></div>'
            + '</body>'],
        ['broken', '<body><button id="ghost" aria-labelledby="nope" ' + BTN + '>' + ICON + '</button></body>'],
        ['huge', '<body style="margin:0"><div role="button" tabindex="0" id="wall" style="width:100vw;height:100vh;outline:2px solid #00f"></div></body>'],
    ]);
    assert.deepEqual(named(get('icon')), ['button#icon']);
    assert.deepEqual(named(get('labelled')), []);
    assert.deepEqual(named(get('others')), ['div#roled'], get('others').findings.join('; '));
    assert.deepEqual(named(get('broken')), []);
    assert.ok(get('broken').unmeasured.some((u) => u.startsWith('name button#ghost:')), get('broken').unmeasured.join('; '));
    assert.deepEqual(named(get('huge')), []);
    assert.ok(get('huge').unmeasured.some((u) => u.startsWith('name div#wall:')), get('huge').unmeasured.join('; '));
    assert.ok(get('icon').measured.includes('name'));
});
```

2. Run it and watch it fail.

```
node --test tests/probe-a11y-name.test.js
```

Expected: the first two tests fail (`errors` is `[]`, `measured` has six entries, the header says six); the `@slow` one fails on `named(get('icon'))` being `[]`.

3. Write the implementation.

In `lib/probes/a11y.js`, replace lines 1-11 (the header comment) with:

```js
'use strict';
// render-3: seven checks, run in the page by --a11y. The thresholds are fankeel's
// own (guide: 44x44 targets, 8px between them), not Open Design's 24px.
// Measured: reflow at width 320, focus indicator, contrast in the default and
// focused states (every element that directly holds text, the focused state only
// on focusables), target size and spacing, reduced-motion, and (render-13) an
// accessible name on every control. A hover state needs
// CSS.forcePseudoState and is not measured. What a check could not measure for
// one element or sheet (a colour that is not rgb(), a background image or
// gradient, an inline link, a cross-origin stylesheet, an aria-labelledby naming
// an id the page lacks, a control box over 40% of the viewport) is listed in
// `unmeasured`, never counted as passing.
// A control under aria-hidden="true" or inert, inside a closed <details> (outside its summary), or one that is :disabled, is not a focus or tap target (render-11).
// The name check's approach — a control with no name is one finding, a box over
// 40% of the screen is skipped as a container — is borrowed from
// pierridotite/mobile-agent-testers scripts/a11y.py:71-74, MIT licence, copyright its authors.
```

In `lib/probes/a11y.js`, in `classify()`, after the `reduced-motion` line (`if (raw.motion.declared > 0 ...`), add:

```js
    for (const n of raw.names || []) errors.push({ check: 'name', sel: n.sel, detail: 'no accessible name (no text, aria-label, aria-labelledby, label, title or img alt)' });
```

and in `lib/probes/a11y.js`, in the returned object, replace the `measured:` line with:

```js
        measured: ['reflow', 'focus-visible', 'contrast', 'tap-target', 'tap-spacing', 'reduced-motion', 'name'],
```

In `lib/probes/a11y.js`, in `collect()`, directly above `let declared = 0;`, add:

```js
    // render-13: a control's accessible name, approximated in the page in accname order —
    // aria-labelledby's text, aria-label, a <label> for a form control, a button-type input's
    // value or an image input's alt, its own rendered text, an img alt or svg <title> inside it,
    // title, placeholder. A plain [tabindex] element has no role that needs a name, so it is not asked.
    const NAMED = 'a[href],button,input,select,textarea,[role="button"],[role="link"],[role="menuitem"],[role="tab"],[role="checkbox"],[role="radio"],[role="switch"],[role="option"]';
    const names = [];
    const textOf = (e) => (e.innerText || e.textContent || '').trim();
    const nameOf = (e) => {
        const by = (e.getAttribute('aria-labelledby') || '').trim();
        if (by) {
            const parts = by.split(/\s+/).map((id) => document.getElementById(id));
            if (parts.some((p) => !p)) return null;
            const t = parts.map(textOf).join(' ').trim();
            if (t) return t;
        }
        const aria = (e.getAttribute('aria-label') || '').trim();
        if (aria) return aria;
        if (e.labels && e.labels.length) {
            const t = Array.from(e.labels).map(textOf).join(' ').trim();
            if (t) return t;
        }
        if (e.tagName === 'INPUT' && /^(submit|reset)$/.test(e.type)) return (e.value || '').trim() || e.type;
        if (e.tagName === 'INPUT' && e.type === 'button') return (e.value || '').trim();
        if (e.tagName === 'INPUT' && e.type === 'image') return (e.getAttribute('alt') || '').trim();
        const own = textOf(e);
        if (own) return own;
        for (const img of Array.from(e.querySelectorAll('img[alt]'))) if (img.getAttribute('alt').trim()) return img.getAttribute('alt').trim();
        for (const t of Array.from(e.querySelectorAll('svg title'))) if (t.textContent.trim()) return t.textContent.trim();
        const title = (e.getAttribute('title') || '').trim();
        if (title) return title;
        return (e.getAttribute('placeholder') || '').trim();
    };
    const screen = innerWidth * innerHeight;
    for (const e of Array.from(document.querySelectorAll(NAMED)).filter((x) => visible(x) && !outOfReach(x))) {
        const r = e.getBoundingClientRect();
        if (r.width * r.height > 0.4 * screen) { unmeasured.push({ check: 'name', sel: sel(e), why: 'box covers over 40% of the viewport, read as a container' }); continue; }
        const n = nameOf(e);
        if (n === null) { unmeasured.push({ check: 'name', sel: sel(e), why: 'aria-labelledby names an id the page does not have' }); continue; }
        if (!n) names.push({ sel: sel(e) });
    }
```

and in `lib/probes/a11y.js`, replace the last line of `collect()` with:

```js
    return { focus, contrast, targets, unmeasured, names, motion: { declared, media } };
```

4. Run it and watch it pass.

```
node --test tests/probe-a11y-name.test.js
node --test tests/render-a11y.test.js
node --test tests/render-a11y-hidden.test.js
```

Expected: all pass; the two older files unchanged (their buttons all hold text).

5. Commit: `feat(render): a11y probe reports controls with no accessible name (render-13)`.

## Task 2: stress probe 200% level (render-14)

**Files:**
- Modify: `lib/probes/stress.js` — two levels, 20px (125%) and 32px (200%), each reporting only what is new to it
- Read: `tests/render-stress.test.js` — the fake cdp and `layoutStub` shape copied below; it must stay green
- Read: `lib/layout.js` — `EXPRESSION` and `classify` return `{ overflow, clipped, overlap }`
- Read: `tests/tmp.js` — temp dir helper
- Read: `lib/browser.js` — `findBrowser`
- Test: `tests/probe-stress-levels.test.js`

**Interfaces:**
- Consumes: none
- Produces: `run(cdp, ctx)` returns `{ added, levels: Array<{ level: '125%' | '200%', root: '20px' | '32px', added }>, count, findings }` — `added` is still the 125% level alone; a 200% finding reads `at 200% <kind> <item>`. Exports `LEVELS` and `union(a, b)` beside the existing `newOnly`, `stressText`. `key: 'stress'`, `flag: 'stress'`, `order: 99` unchanged.

**Flows:** none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test.

In `tests/probe-stress-levels.test.js`, write:

```js
'use strict';
// render-14: the stress probe measures at root font 20px (125%) and 32px (200%, WCAG 1.4.4);
// a problem is listed only under the first level where it appears.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { run, union, LEVELS } = require('../lib/probes/stress.js');
const { findBrowser } = require('../lib/browser.js');
const tmp = require('./tmp.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');

test('LEVELS are 125% at 20px then 200% at 32px', () => {
    assert.deepEqual(LEVELS, [{ level: '125%', root: '20px' }, { level: '200%', root: '32px' }]);
});

test('union keeps each item once, per kind', () => {
    const a = { overflow: ['a'], clipped: [], overlap: [], cutNoTitle: [] };
    const b = { overflow: ['a', 'b'], clipped: ['c'], overlap: [], cutNoTitle: [] };
    assert.deepEqual(union(a, b), { overflow: ['a', 'b'], clipped: ['c'], overlap: [], cutNoTitle: [] });
});

test('run lists a problem under the level it first appears at, and sets 32px after the 125% measure', async () => {
    const seq = [
        { overflow: [], clipped: [], overlap: [] },
        { overflow: [], clipped: ['a x'], overlap: [] },
        { overflow: [], clipped: ['a x', 'b x'], overlap: [] },
    ];
    let n = 0;
    const layout = { EXPRESSION: 'LAYOUT', classify: () => seq[n++] };
    const sent = [];
    const cdp = { send: async (m, p) => {
        sent.push(p.expression);
        return { result: { value: p.expression.includes('textOverflow') ? [] : {} } };
    } };
    const got = await run(cdp, { layout });
    assert.deepEqual(got.added.clipped, ['a x']);
    assert.deepEqual(got.levels.map((l) => [l.level, l.root, l.added.clipped]), [['125%', '20px', ['a x']], ['200%', '32px', ['b x']]]);
    assert.deepEqual(got.findings, ['clipped a x', 'at 200% clipped b x']);
    assert.equal(got.count, 2);
    const mutate = sent.findIndex((x) => x.includes('createTreeWalker'));
    const big = sent.findIndex((x) => x.includes('"32px"'));
    const layouts = sent.map((x, i) => (x === 'LAYOUT' ? i : -1)).filter((i) => i >= 0);
    assert.equal(layouts.length, 3);
    assert.ok(mutate > layouts[0] && layouts[1] > mutate && big > layouts[1] && layouts[2] > big, sent.join(' | '));
});

test('run throws naming the root font when the page refuses the 200% level', async () => {
    const layout = { EXPRESSION: 'LAYOUT', classify: () => ({ overflow: [], clipped: [], overlap: [] }) };
    const cdp = { send: async (m, p) => (p.expression.includes('"32px"')
        ? { result: { description: 'TypeError: nope' }, exceptionDetails: { text: 'x' } }
        : { result: { value: p.expression.includes('textOverflow') ? [] : {} } }) };
    await assert.rejects(run(cdp, { layout }), /root font 32px failed: TypeError/);
});

test('in a browser: a cell that holds 9,999,999 at 125% and clips at 200% is listed only at 200% @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-stress-levels-');
    const pages = {
        late: '<div data-block="num" style="width:120px;overflow:hidden;white-space:nowrap;font-size:1rem">5</div>',
        early: '<div data-block="cell" style="width:80px;overflow:hidden;white-space:nowrap">Bob</div>',
    };
    const list = Object.entries(pages).map(([name, html]) => {
        const page = path.join(dir, name + '.html');
        fs.writeFileSync(page, '<!doctype html><meta charset="utf-8"><body style="margin:0">' + html + '</body>');
        return { name, url: page };
    });
    const cfg = path.join(dir, 'render.json');
    fs.writeFileSync(cfg, JSON.stringify({ pages: list, roles: [{ name: 'guest' }] }));
    const r = spawnSync(process.execPath, [RENDER, '--config', cfg, '--out', dir, '--layout', '--stress'], { encoding: 'utf8', windowsHide: true, timeout: 240000 });
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const rows = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).cells;
    const stress = (n) => rows.find((c) => c.page === n).stress;
    assert.deepEqual(stress('late').levels[0].added.clipped, []);
    assert.deepEqual(stress('late').levels[1].added.clipped, ['num x']);
    assert.deepEqual(stress('late').added.clipped, []);
    assert.ok(stress('late').findings.includes('at 200% clipped num x'), stress('late').findings.join('; '));
    assert.deepEqual(stress('early').levels[0].added.clipped, ['cell x']);
    assert.deepEqual(stress('early').levels[1].added.clipped, []);
});
```

2. Run it and watch it fail.

```
node --test tests/probe-stress-levels.test.js
```

Expected: fails at the require line's destructuring use — `LEVELS` and `union` are undefined, `levels` is missing.

3. Write the implementation.

In `lib/probes/stress.js`, replace lines 1-6 (the header comment) with:

```js
'use strict';
// render-4: the same page twice, the second after its text was made worse —
// names to 60 characters, numbers to 9,999,999, longer text 2.5 times, root font
// 20px — and only what is new in the second is reported. Done in the page by
// rewriting text nodes (the 2026-11-04 ruling: no fixture asked of the project).
// render-14: then root font 32px, 200% (WCAG 1.4.4), measured again; each level lists only
// what neither the base nor a lower level had. The 200% level is borrowed from
// pierridotite/mobile-agent-testers personas.json (font scale 2.0), MIT licence, copyright its authors.
// stressText is spliced into the page as source, so it uses nothing outside itself.
const LEVELS = [{ level: '125%', root: '20px' }, { level: '200%', root: '32px' }];
const KINDS = ['overflow', 'clipped', 'overlap', 'cutNoTitle'];
```

In `lib/probes/stress.js`, replace `function mutate(stressTextSrc) {` with `function mutate(stressTextSrc, root) {`, and inside it replace `document.documentElement.style.fontSize = '20px';` with:

```js
    document.documentElement.style.fontSize = root;
```

In `lib/probes/stress.js`, replace the whole `newOnly` function with:

```js
function newOnly(base, stressed) {
    const out = {};
    for (const k of KINDS) out[k] = (stressed[k] || []).filter((x) => !(base[k] || []).includes(x));
    return out;
}

function union(a, b) {
    const out = {};
    for (const k of KINDS) out[k] = [...new Set([...(a[k] || []), ...(b[k] || [])])];
    return out;
}
```

In `lib/probes/stress.js`, replace the whole `run` function and the `module.exports` line with:

```js
async function run(cdp, ctx) {
    const base = await measure(cdp, ctx.layout);
    const mut = await cdp.send('Runtime.evaluate', { expression: '(' + mutate.toString() + ')(' + JSON.stringify(stressText.toString()) + ', ' + JSON.stringify(LEVELS[0].root) + ')', returnByValue: true });
    if (mut.exceptionDetails) throw new Error('stress: mutate failed: ' + ((mut.result && mut.result.description) || mut.exceptionDetails.text));
    let seen = base;
    const levels = [];
    for (const [i, l] of LEVELS.entries()) {
        if (i > 0) {
            const set = await cdp.send('Runtime.evaluate', { expression: 'document.documentElement.style.fontSize = ' + JSON.stringify(l.root), returnByValue: true });
            if (set.exceptionDetails) throw new Error('stress: root font ' + l.root + ' failed: ' + ((set.result && set.result.description) || set.exceptionDetails.text));
        }
        const stressed = await measure(cdp, ctx.layout);
        levels.push({ level: l.level, root: l.root, added: newOnly(seen, stressed) });
        seen = union(seen, stressed);
    }
    const findings = levels.flatMap((l, i) => Object.entries(l.added).flatMap(([k, list]) => list.map((x) => (i === 0 ? '' : 'at ' + l.level + ' ') + k + ' ' + x)));
    return { added: levels[0].added, levels, count: findings.length, findings };
}

module.exports = { key: 'stress', flag: 'stress', order: 99, run, newOnly, union, stressText, LEVELS };
```

4. Run it and watch it pass.

```
node --test tests/probe-stress-levels.test.js
node --test tests/render-stress.test.js
```

Expected: both pass; `render-stress.test.js` is unchanged — its `fake` answers the 32px expression with `{}` and its `calm` page stays at count 0.

5. Commit: `feat(render): stress probe adds a 200% text level (render-14)`.

## Task 3: render.js `contrast` page key and `--contrast` flag (render-15, prefers-contrast first)

**Files:**
- Modify: `scripts/render.js` — `--contrast more|less`; exported `mediaFeatures` and `contrastOf`; `runAct` sends `prefers-contrast`; `runConfig` reads the page key and records `contrast` on the row
- Modify: `.fankeel/render.json` — one page, `now-contrast`, declares `"contrast": "more"`
- Read: `lib/shots.js` — `parseTargets`/`cells`: page names, `__<state>` cells, the `render.json: ` error prefix copied here
- Read: `tests/render-look.test.js` — the matchMedia-in-the-DOM pattern copied below
- Read: `tests/station-v2-render-json.test.js` — the new row must keep its ready/src checks green
- Read: `tests/render-json-repo.test.js` — every `src` path must exist
- Read: `tests/tmp.js` — temp dir helper
- Test: `tests/render-contrast.test.js`

**Interfaces:**
- Consumes: none
- Produces: `mediaFeatures({ theme?, contrast? }) → Array<{ name, value }>` (always `prefers-reduced-motion: reduce` first, then `prefers-color-scheme` when `theme`, then `prefers-contrast` when `contrast`); `contrastOf(text: string) → Map<pageName, 'more' | 'less'>`, throwing `render.json: pages[<i>] ("<name>") has a \`contrast\` that is not more or less`; both on `module.exports` of `scripts/render.js`. An index.json row carries `contrast` when its page declared one.

**Flows:** none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test.

In `tests/render-contrast.test.js`, write:

```js
'use strict';
// render-15, first state: a page in .fankeel/render.json may declare `contrast`
// (more | less), and --contrast does the same for one page; render.js sends it
// as prefers-contrast through Emulation.setEmulatedMedia. A page without it sends what it sent before.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { findBrowser, mediaFeatures, contrastOf } = require('../scripts/render.js');
const tmp = require('./tmp.js');

const CLI = path.join(__dirname, '..', 'scripts', 'render.js');
const run = (args) => spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', windowsHide: true, timeout: 120000 });
const NO_BROWSER = findBrowser() ? false : 'no Chromium-family browser on this machine';
const PAGE = '<!DOCTYPE html><html><body><div id="o"></div><script>'
    + 'document.getElementById("o").textContent = "C-" + (matchMedia("(prefers-contrast: more)").matches ? "MORE" : matchMedia("(prefers-contrast: less)").matches ? "LESS" : "PLAIN");'
    + '</script></body></html>\n';

test('a page with no contrast sends the media features it sent before', () => {
    assert.deepEqual(mediaFeatures({}), [{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    assert.deepEqual(mediaFeatures({ theme: 'dark' }), [{ name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: 'dark' }]);
});

test('a contrast adds prefers-contrast last', () => {
    assert.deepEqual(mediaFeatures({ theme: 'light', contrast: 'more' }), [
        { name: 'prefers-reduced-motion', value: 'reduce' },
        { name: 'prefers-color-scheme', value: 'light' },
        { name: 'prefers-contrast', value: 'more' },
    ]);
});

test('contrastOf reads more and less per page and refuses anything else naming the page', () => {
    const conf = (c) => JSON.stringify({ pages: [{ name: 'a', url: 'a.html', contrast: c }, { name: 'b', url: 'b.html' }], roles: [{ name: 'guest' }] });
    assert.deepEqual([...contrastOf(conf('more'))], [['a', 'more']]);
    assert.deepEqual([...contrastOf(conf('less'))], [['a', 'less']]);
    assert.throws(() => contrastOf(conf('high')), /^Error: render.json: pages\[0\] \("a"\) has a `contrast` that is not more or less$/);
});

test('--contrast and a bad render.json contrast are refused before a browser is looked for', () => {
    const a = run(['--contrast', 'high', 'x.html']);
    assert.equal(a.status, 2);
    assert.match(a.stderr, /--contrast takes more or less/);
    const dir = tmp('fankeel-render-contrast-');
    const cfg = path.join(dir, 'render.json');
    fs.writeFileSync(cfg, JSON.stringify({ pages: [{ name: 'a', url: 'a.html', contrast: 'high' }], roles: [{ name: 'guest' }] }));
    const b = spawnSync(process.execPath, [CLI, '--config', cfg, '--out', dir], { encoding: 'utf8', windowsHide: true, timeout: 60000, env: Object.assign({}, process.env, { FANKEEL_BROWSER: path.join(dir, 'no-browser.exe'), FANKEEL_NO_FALLBACK: '1' }) });
    assert.equal(b.status, 2, b.stderr);
    assert.match(b.stderr, /has a `contrast` that is not more or less/);
});

test('the repo render.json shoots one page at prefers-contrast: more', () => {
    const text = fs.readFileSync(path.join(__dirname, '..', '.fankeel', 'render.json'), 'utf8');
    assert.equal(contrastOf(text).get('now-contrast'), 'more');
});

test('in a browser: a declared contrast reaches matchMedia and the index row; an undeclared page reads no preference @slow', { skip: NO_BROWSER }, () => {
    const dir = tmp('fankeel-render-contrast-');
    fs.writeFileSync(path.join(dir, 'p.html'), PAGE);
    const cfg = path.join(dir, 'render.json');
    fs.writeFileSync(cfg, JSON.stringify({ pages: [{ name: 'plain', url: 'p.html' }, { name: 'more', url: 'p.html', contrast: 'more' }], roles: [{ name: 'guest' }] }));
    const r = run(['--config', cfg, '--out', path.join(dir, 'out')]);
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const rows = JSON.parse(fs.readFileSync(path.join(dir, 'out', 'index.json'), 'utf8')).cells;
    const by = Object.fromEntries(rows.map((c) => [c.page, c]));
    assert.equal(by.more.contrast, 'more');
    assert.equal(by.plain.contrast, undefined);
    assert.match(fs.readFileSync(by.more.html, 'utf8'), /C-MORE/);
    assert.match(fs.readFileSync(by.plain.html, 'utf8'), /C-PLAIN/);
    const one = run([path.join(dir, 'p.html'), '--out', path.join(dir, 'one'), '--contrast', 'less']);
    assert.equal(one.status, 0, one.stderr);
    assert.match(fs.readFileSync(path.join(dir, 'one', 'render.html'), 'utf8'), /C-LESS/);
});
```

2. Run it and watch it fail.

```
node --test tests/render-contrast.test.js
```

Expected: `mediaFeatures is not a function`; `--contrast` exits 2 as `render: unknown argument --contrast` (the regex does not match).

3. Write the implementation.

In `scripts/render.js`, replace the comment lines 57-59 (`... sets prefers-color-scheme.` through `... the index row then records them.`) with:

```js
// it is cropped from a 500px layout); `--theme light|dark` sets prefers-color-scheme;
// `--contrast more|less` sets prefers-contrast (render-15, the first of the user states).
// A page in render.json may carry the same three keys, `viewport`, `theme` and `contrast`;
// the index row then records them. `contrast` is read here (contrastOf), not by lib/shots.js.
```

In `scripts/render.js`, in `OPTIONS`, after `theme: { type: 'string' },`, add:

```js
    contrast: { type: 'string' },
```

In `scripts/render.js`, in `parseArgs`, after the `--theme takes light or dark` block, add:

```js
    if (values.contrast !== undefined && !CONTRASTS.includes(values.contrast)) {
        process.stderr.write('render: --contrast takes more or less\n');
        process.exit(2);
    }
```

and in `scripts/render.js`, in the object `parseArgs` returns, after `theme: values.theme,`, add:

```js
        contrast: values.contrast,
```

In `scripts/render.js`, directly above `// \`--clip x,y,w,h\` or \`--clip <selector>\`` (before `const CLIP_SAYS`), add:

```js
// render-15: prefers-contrast is the first user state a page may declare; forced-colors,
// vision deficiency, locale and touch are not wired yet. Values are the CSS media
// feature's own, sent through Emulation.setEmulatedMedia.
const CONTRASTS = ['more', 'less'];

// The emulated media features for one shot: reduced motion always, then the theme and
// the contrast a page or the command line asked for. With neither, the list is what
// runAct sent before render-15.
function mediaFeatures(look) {
    const { theme, contrast } = look || {};
    const features = [{ name: 'prefers-reduced-motion', value: 'reduce' }];
    if (theme) features.push({ name: 'prefers-color-scheme', value: theme });
    if (contrast) features.push({ name: 'prefers-contrast', value: contrast });
    return features;
}

// Page name → declared contrast, out of render.json's own text; lib/shots.js keeps only
// viewport and theme per page. A value other than more or less is refused naming the page.
function contrastOf(text) {
    const conf = JSON.parse(text);
    const out = new Map();
    (Array.isArray(conf.pages) ? conf.pages : []).forEach((p, i) => {
        if (!p || p.contrast === undefined) return;
        if (!CONTRASTS.includes(p.contrast)) throw new Error('render.json: pages[' + i + '] ("' + p.name + '") has a `contrast` that is not more or less');
        out.set(p.name, p.contrast);
    });
    return out;
}
```

In `scripts/render.js`, in `runConfig`, replace the block from `let targets;` through the closing `}` of its `catch` with:

```js
    let targets;
    let contrasts;
    try {
        const text = fs.readFileSync(file, 'utf8');
        targets = parseTargets(text);
        contrasts = contrastOf(text);
    } catch (e) {
        process.stderr.write('render: ' + (e.code === 'ENOENT' ? 'no ' + file : e.message) + '\n');
        process.exit(2);
    }
```

and in `scripts/render.js`, in `runConfig`'s loop, replace `const look = { viewport: c.viewport || args.viewport, theme: c.theme || args.theme };` with:

```js
        // A states cell is `<page>__<state>` and shoots in its page's contrast.
        const declared = c.state ? c.page.slice(0, c.page.length - c.state.length - 2) : c.page;
        const look = { viewport: c.viewport || args.viewport, theme: c.theme || args.theme, contrast: contrasts.get(declared) || args.contrast };
```

and in `scripts/render.js`, after `if (look.theme) row.theme = look.theme;`, add:

```js
        if (look.contrast) row.contrast = look.contrast;
```

In `scripts/render.js`, in `runAct`, replace the destructuring line `const { viewport, theme, stem = 'render', ... } = look || {};` with:

```js
    const { viewport, theme, contrast, stem = 'render', layout: measure, ready, profile, probes = [], clip = null } = look || {};
```

and in `scripts/render.js`, in `runAct`, replace the three lines from `const features = [{ name: 'prefers-reduced-motion', value: 'reduce' }];` through `await cdp.send('Emulation.setEmulatedMedia', { features });` with:

```js
        await cdp.send('Emulation.setEmulatedMedia', { features: mediaFeatures({ theme, contrast }) });
```

In `scripts/render.js`, in `main`, replace the line `if (steps || args.viewport || args.theme || args.layout || ...) {` and the `runAct(...)` call under it with:

```js
    if (steps || args.viewport || args.theme || args.contrast || args.layout || args.probes.length || args.clip || args.ready) {
        runAct(browser, toUrl(target), steps || [], outDir, args.size, { viewport: args.viewport, theme: args.theme, contrast: args.contrast, layout: args.layout, probes: args.probes, clip: args.clip, ready: args.ready }).then((files) => {
```

In `scripts/render.js`, replace the `module.exports` line with:

```js
module.exports = { findBrowser, toUrl, connect, centre, loadProbes, browserEnv, launchArgs, parseClip, clipRect, pngSize, mediaFeatures, contrastOf };
```

In `.fankeel/render.json`, after the `now-412` row (line 40), add:

```json
    { "name": "now-contrast", "url": "http://127.0.0.1:28890/#/", "src": ["station-ui/src/components/Now.tsx", "station-ui/src/components/Shell.tsx", "station-ui/src/App.tsx", "lib/station.js", "scripts/station.js", "tests/fixtures/focus-station.js", "assets/station-v2/**"],  "ready": "[data-block=\"now-page\"]", "contrast": "more" },
```

4. Run it and watch it pass.

```
node --test tests/render-contrast.test.js
node --test tests/render-look.test.js
node --test tests/render-json-repo.test.js
node --test tests/station-v2-render-json.test.js
```

Expected: all pass. If the `@slow` test reads `C-PLAIN` for the `more` page, Chrome did not take `prefers-contrast` through `setEmulatedMedia`: check the feature name in the Chrome DevTools Protocol docs (Emulation domain) before changing anything else.

5. Commit: `feat(render): contrast page key and --contrast flag send prefers-contrast (render-15)`.

## Coverage

| promise | task |
|---|---|
| render-13 render｜a11y 沒查控件名稱 — lib/probes/a11y.js 只有六項檢查，沒算 accessible name — do now | Task 1 |
| render-13 完成條件：一頁只有 svg 圖示的 <button> 被報出、一頁帶 aria-label 的同款不被報出；檔頭註解的「six checks」改成七項 | Task 1 (test file `tests/probe-a11y-name.test.js`, the name the index row owns, in place of the entry's `tests/render-a11y.test.js`) |
| render-13 要做成：aria-hidden、inert、:disabled 照 render-11 的規則排除；算不出來的列進 unmeasured | Task 1 — `NAMED` covers focusable form controls and role=button/link; `summary`, bare `[tabindex]` and `[contenteditable]` are left out on purpose (the comment above `NAMED` says why) |
| render-14 render｜字只放大到 125% — lib/probes/stress.js:29 只設 20px 一級 — do now | Task 2 |
| render-14 完成條件：一頁在 125% 不破、200% 才溢出的 fixture，報告只在 200% 那級列出；現有 125% 的測試照過 | Task 2 |
| render-15 render｜截圖只模擬寬度和主題 — scripts/render.js:596-599 只送尺寸與 media 兩種 CDP 指令 — do now（先接 prefers-contrast 一種） | Task 3 |
| render-15 完成條件：render.json 一頁宣告其中一種狀態，manifest 標得出；測試確認對應的 CDP 指令被送出；沒宣告的頁送出的指令和現在一樣 | Task 3 — the CDP name check against Chrome's docs and the proof the command is sent are both carried by the `@slow` test that reads `matchMedia('(prefers-contrast: more)')` back from the dumped DOM; on a machine with no browser that test skips, so verify runs it where Chrome is |
| render-15 forced-colors、色覺缺陷、語系、觸控 | struck — the survey scopes render-15 to prefers-contrast first; the other four need a follow-up entry, see the notes file |
