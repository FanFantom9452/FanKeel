---
status: design-intent
task: task-20261126T144538
date: 2026-11-26
---

# TODO 全表盤點 group E station Implementation Plan

**Goal:** close station-ui-26 (the gate page's four tap targets under 44x44) and station-ui-25 (/m overflowing sideways under `--stress`), each re-shot with the render probes that reported it.
**Architecture:** station-ui-26 follows the user's answer 讓 input 蓋滿選項: the option's radio or checkbox becomes a transparent input covering the whole `.gp-opt` label, as `Mobile.css:68` does for the photo input, with a drawn `.gp-mark` standing in for the native circle; the 4px splitter `.wk-split` gets a 44px box that still takes 4px of the row, its visible line drawn by a `::before`. station-ui-25 is reproduced with `--stress` first, then the three `white-space: nowrap` rules that can push `.m-phone` wider than the viewport are made to wrap. Task 3 rebuilds `assets/station-v2/` once and re-shoots both.
**Tech Stack:** React 19.3.1, Vite 8.3.8, vitest 5.1.0 with jsdom 31.0.0 (station-ui/package.json), `node scripts/render.js` with the `lib/probes/a11y.js` and `lib/probes/stress.js` probes.
**Spec:** [survey.md](../records/task-20261126T144538/survey.md)
**Planned at:** cf4e5fd27

## Global Constraints

- station-ui has devDependencies only, every one pinned exact (`station-ui/package.json:11-44`); this group adds none (CONTRIBUTING.md:40, "no new dependency").
- `assets/station-v2/` is the committed build: `npm run build` in station-ui writes `../assets/station-v2/` (`station-ui/package.json:5`, `vite.config.ts:14`); six files are tracked there (`app.css`, `app.js`, `editor.js`, `index.html`, `review.css`, `review.js`). Never hand-edit them; rebuild.
- Spacing uses only 4/8/16/24/32 (`GatePage.css:2`, `Mobile.css:1`); Mobile.css radii are 10 for frames and 6 for buttons and rows (`Mobile.css:1`).
- The a11y probe's thresholds: `TAP = 44`, `GAP = 8`, `SLACK = 1` (`lib/probes/a11y.js:12-14`). A target's size is its own `getBoundingClientRect()` (`lib/probes/a11y.js:125`), so a pseudo-element does not count (`Work.css:79` says the same of shadcn's `::before`). Tap-spacing only counts two targets 0–7px apart that do not overlap (`lib/probes/a11y.js:38`).
- The stress probe lengthens text to 60 characters or 2.5 times and sets the root font to 20px (`lib/probes/stress.js:3-4`, `:29`), and reports only what is new against the same page unstressed (`newOnly`, `:40`). Group D adds levels but keeps the `--stress` flag and its default (index `## 共用介面`, row `lib/probes/stress.js`).
- vitest blanks every `.css` import, so a test reads the stylesheet from disk (`Mobile.test.tsx:35-38` and its `rule()` helper); copy that helper rather than importing a new one.
- Tests that must stay green and read the files changed here: `Work.test.tsx:131-137` (`.wk-split` `display: none` and `.wk-handle` `flex: 0 0 44px` under 899px, `.wk-handle::after` content), `MobileCss.test.tsx:88` (`.m-state[data-state=…]` colours), `MobileCss.test.tsx:140` (session-head h1 not nowrap), `GatePage.test.tsx:236-248` (clicking a radio by its accessible name picks it).
- An implementer runs only its own test file (`npx vitest run <file>` in station-ui); the parent runs the fast suite before committing the group.
- Each task closes its TODO entry through `record.js write` at land, not by editing `docs/90-agent/todo/station-ui-2*.md` (index, line 51).
- Render output goes under `.fankeel/build/task-20261126T144538/scratch/` (ignored by git), never the system temp.

## Risks

- The 44px `.wk-split` box overlaps 20px of each neighbour, so a press within 20px of the dock edge starts a drag instead of reaching the content there — Task 3 — Step 3 re-shoots `f-gate-survey` and `work-gate` with `--layout --a11y` and checks that no `tap-spacing` or `overlap` line names `div.wk-split` or a control beside it.
- The user's answer names a pseudo-element for the splitter's hit area, but the probe measures the element's own box (`lib/probes/a11y.js:125`), so a pseudo-element hit area alone would leave `div.wk-split 4x935` in the findings and fail the entry's 完成條件. The plan inverts it: the element is 44px with negative margins and the 4px line is the `::before` — Task 1 — the plan writer put this in the notes file so the gate can show the user the difference.
- An `opacity: 0` input loses the native circle and box, so without the drawn `.gp-mark` the picked state would show only as the label border — Task 1 — Step 1's test asserts one `.gp-mark` per option, and Task 3 Step 3 looks at the shot.
- The element that overflows under stress has not been found (survey: 元素還沒查出). The three nowrap rules are the candidates read from Mobile.css, not a confirmed cause — Task 2 — Step 1 reproduces first and stops if the shot shows another row; Task 3 Step 4 re-shoots and reports what survives instead of guessing a fourth rule.
- `cutNoTitle b` is the scope chip's `<b>` (`Mobile.tsx:433`, ellipsis at `Mobile.css:124`) with no `title`; the fix is a `title` in `Mobile.tsx`, which this group does not own, and the entry's 完成條件 names only the two overflow lines — Task 2 — left as it is, recorded in the notes file.

## Task 1: gate page tap targets — input covers the option, splitter box 44px

Closes station-ui-26 (verified on screen by Task 3).

**Files:**
- Modify: `station-ui/src/components/GatePage.tsx` — a `.gp-mark` span in each `.gp-opt` label, after the input
- Modify: `station-ui/src/components/GatePage.css` — `.gp-opt` relative, its input absolute over the whole label and transparent, `.gp-mark` drawn
- Modify: `station-ui/src/components/Work.css` — `.wk-split` 44px box with -20px margins, its 4px line in `::before`; `.wk-handle` keeps its own rule
- Test: `station-ui/src/components/GatePage.test.tsx`
- Read: `station-ui/src/components/Work.tsx` — `Splitter` at :186-201 renders `div.wk-split` with `role="separator"`; unchanged
- Read: `station-ui/src/components/Work.test.tsx` — :131-137 must stay green

**Interfaces:**
- Consumes: none
- Produces: `.gp-mark` (class on `<span aria-hidden="true" data-kind="dot|box">` inside every `label.gp-opt`); nothing outside this group reads it

**Flows:** none — no screen is added or moved; only hit areas and the option mark's drawing change.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. At the end of `station-ui/src/components/GatePage.test.tsx`, after its last `describe` block, add:

```tsx
describe('station-ui-26 點擊區 44x44', () => {
  const strip = (f: string) => readFileSync(resolve(__dirname, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  /** Every declaration of the rules that list sel as one of their selectors (Mobile.test.tsx:38). */
  const rule = (src: string, sel: string) => [...src.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].split(/,(?![^()]*\))/).map((x) => x.trim()).includes(sel)).map((m) => m[2]).join(';');
  const gate = strip('GatePage.css');
  const work = strip('Work.css');
  it('the option input covers its whole label, transparent, as Mobile.css does for the photo input', () => {
    expect(rule(gate, '.gp-opt')).toMatch(/position:\s*relative/);
    const input = rule(gate, '.gp-opt > input');
    expect(input).toMatch(/position:\s*absolute/);
    expect(input).toMatch(/inset:\s*0/);
    expect(input).toMatch(/inline-size:\s*100%/);
    expect(input).toMatch(/block-size:\s*100%/);
    expect(input).toMatch(/margin:\s*0/);
    expect(input).toMatch(/opacity:\s*0/);
    expect(input).not.toMatch(/outline:\s*none/);
  });
  it('a drawn mark stands in for the native circle or box, one per option, round for radio and square for checkbox', () => {
    page();
    const opts = [...card().querySelectorAll('label.gp-opt')];
    expect(opts.length).toBe(3);
    for (const o of opts) {
      const m = o.querySelector(':scope > .gp-mark');
      expect(m, o.textContent ?? '').toBeTruthy();
      expect(m!.getAttribute('aria-hidden')).toBe('true');
      expect(m!.getAttribute('data-kind')).toBe('dot');
    }
    expect(rule(gate, '.gp-mark')).toMatch(/inline-size:\s*16px/);
    expect(rule(gate, '.gp-mark[data-kind="box"]')).toMatch(/border-radius:\s*4px/);
    expect(rule(gate, '.gp-opt:has(input:checked) .gp-mark')).toMatch(/background:\s*var\(--primary\)/);
  });
  it('the splitter box is 44px across and still takes 4px of the row; its line is the ::before', () => {
    const split = rule(work, '.wk-split');
    expect(split).toMatch(/flex:\s*0 0 44px/);
    expect(split).toMatch(/width:\s*44px/);
    expect(split).toMatch(/margin-inline:\s*-20px/);
    expect(split).toMatch(/background:\s*transparent/);
    expect(rule(work, '.wk-split::before')).toMatch(/inline-size:\s*4px/);
    const tall = rule(work, '.wk-dock[data-side="bottom"] .wk-split');
    expect(tall).toMatch(/height:\s*44px/);
    expect(tall).toMatch(/margin-block:\s*-20px/);
    expect(rule(work, '.wk-dock[data-side="bottom"] .wk-split::before')).toMatch(/block-size:\s*4px/);
    expect(rule(work, '.wk-handle')).toMatch(/flex:\s*0 0 4px/);
  });
});
```

2. Run it and watch it fail:

```
cd station-ui && npx vitest run src/components/GatePage.test.tsx
```

Expected: the three new tests fail (`position: relative` missing on `.gp-opt`, no `.gp-mark`, `.wk-split` still `flex: 0 0 4px`); every older test in the file passes.

3. Write the mark. In `station-ui/src/components/GatePage.tsx`, replace the `label.gp-opt` element (:577-585) with:

```tsx
            <label key={o.label} className="gp-opt">
              <input type={q.multiSelect ? 'checkbox' : 'radio'} name={'q' + qi} value={o.label} checked={(picks[qi] ?? []).includes(o.label)}
                onChange={(e) => pick(qi, o.label, Boolean(q.multiSelect), e.target.checked)} />
              <span className="gp-mark" data-kind={q.multiSelect ? 'box' : 'dot'} aria-hidden="true" />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span dir="auto" className="font-medium">{o.label}</span>
                {o.description && <span dir="auto" className="text-sm text-muted-foreground">{o.description}</span>}
              </span>
              {single.length > 0 && <kbd className="gp-kbd">{o.n}</kbd>}
            </label>
```

4. Write the option styles. In `station-ui/src/components/GatePage.css`, delete :19 (`.gp-opt input { margin-block-start: 4px; }`) and replace :14 (`.gp-opt { … }`) with:

```css
/* station-ui-26：a11y 探針量的是 input 自己的框（lib/probes/a11y.js:125），13x13 的原生圓圈不到 44。照 Mobile.css:68 讓透明的 input 蓋滿整個選項（label 是 relative），
   看得見的圓圈或方框改由 .gp-mark 畫；焦點環仍由 .gp-opt:has(input:focus-visible) 畫在 label 上。 */
.gp-opt { position: relative; display: flex; align-items: flex-start; gap: 16px; min-block-size: 44px; padding: 16px; border: 1px solid var(--border); cursor: pointer; transition: background-color 150ms ease-out; }
.gp-opt > input { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; margin: 0; opacity: 0; cursor: pointer; }
.gp-opt:has(input:disabled) > input { cursor: not-allowed; }
.gp-mark { flex-shrink: 0; box-sizing: border-box; inline-size: 16px; block-size: 16px; margin-block-start: 4px; border: 2px solid color-mix(in oklch, var(--foreground) 60%, transparent); border-radius: 999px; background: transparent; }
.gp-mark[data-kind="box"] { border-radius: 4px; }
.gp-opt:has(input:checked) .gp-mark { border-color: var(--primary); background: var(--primary); box-shadow: inset 0 0 0 2px var(--card); }
```

Keep :15-18 and :20-21 as they are.

5. Write the splitter. In `station-ui/src/components/Work.css`, replace :10-12 (the `.wk-split, .wk-handle` rule, the bottom-dock `.wk-split` rule and the hover rule) with:

```css
.wk-handle { flex: 0 0 4px; width: 4px; border: 0; cursor: col-resize; background: var(--border); }
.wk-handle:hover { background: var(--ring); outline: none; }
/* station-ui-26：a11y 探針量元素自己的框（lib/probes/a11y.js:125），量不到偽元素，所以把手本身撐到 44px、左右各 -20px，版面上仍只佔 4px；
   看得見的 4px 線由 ::before 畫。z-index 讓它蓋在兩邊面板的邊上，拖得到。 */
.wk-split { position: relative; z-index: 1; flex: 0 0 44px; width: 44px; margin-inline: -20px; padding: 0; border: 0; cursor: col-resize; background: transparent; touch-action: none; }
.wk-split::before { content: ''; position: absolute; inset-block: 0; inset-inline-start: 20px; inline-size: 4px; background: var(--border); }
.wk-dock[data-side="bottom"] .wk-split { width: auto; height: 44px; flex: 0 0 44px; margin-inline: 0; margin-block: -20px; cursor: row-resize; }
.wk-dock[data-side="bottom"] .wk-split::before { inset-inline: 0; inset-block: 20px auto; inline-size: auto; block-size: 4px; }
.wk-split:hover::before, .wk-split:focus-visible::before { background: var(--ring); }
.wk-split:focus-visible { outline: none; }
```

The `@media (max-width: 899px)` block (:64-77) is unchanged: `.wk-split { display: none; }` and `.wk-handle { … flex: 0 0 44px; … }` still win there.

6. Run the test and the neighbour that reads Work.css, and watch both pass:

```
cd station-ui && npx vitest run src/components/GatePage.test.tsx src/components/Work.test.tsx
```

7. Commit:

```
git add station-ui/src/components/GatePage.tsx station-ui/src/components/GatePage.css station-ui/src/components/Work.css station-ui/src/components/GatePage.test.tsx
git commit -m "fix(station): gate options and splitter reach 44x44 (station-ui-26)"
```

## Task 2: /m under --stress — reproduce, then let the nowrap rows wrap

Closes station-ui-25 (verified on screen by Task 3).

**Files:**
- Modify: `station-ui/src/components/Mobile.css` — :12 `.m-live`, :14 `[data-block="m-topbar"] > h1`, :54 `.m-state` stop forcing one line
- Test: `station-ui/src/components/Mobile.test.tsx`
- Read: `station-ui/src/components/Mobile.tsx` — :300 `.m-away-sum`, :349 and :551 `.m-state` inside `.m-row-1`, :433 the scope chip's `<b>`, :652-655 the top bar; unchanged
- Read: `station-ui/src/components/MobileCss.test.tsx` — :88 and :140 must stay green
- Read: `lib/probes/stress.js` — what `--stress` changes and that it reports only the new
- Read: `.fankeel/render.json` — the 28891 origin's `start:` (`node tests/fixtures/mobile-station.js --port 28891 --empty-ask --no-local`)

**Interfaces:**
- Consumes: `lib/probes/stress.js` from group D — `node scripts/render.js <url> --stress` keeps its flag and its default level (index `## 共用介面`)
- Produces: `m-wrap-rules` — the three Mobile.css rules `.m-live`, `[data-block="m-topbar"] > h1` and `.m-state` with no `white-space: nowrap`, which Task 3 builds and shoots

**Flows:** none — layout of existing /m rows under long text; no screen added.

**Dispatch:** implementer, sonnet, high — the overflowing element is not known yet: the task reads the stressed shot and decides whether the three candidate rules are the cause before changing them; high effort is cheaper than a second dispatch.

**Blocked:** launch — role fankeel-verifier

1. Reproduce before changing anything, on the bundle as it stands:

```
node scripts/render.js preflight
node tests/fixtures/mobile-station.js --port 28891 --empty-ask --no-local
node scripts/render.js "http://127.0.0.1:28891/m#/sessions" --viewport 305,900 --layout --stress --ready "[data-block=\"m-sessions\"]" --out .fankeel/build/task-20261126T144538/scratch/e-m-305-before
node scripts/render.js "http://127.0.0.1:28891/m#/sessions" --viewport 412,900 --layout --stress --ready "[data-block=\"m-sessions\"]" --out .fankeel/build/task-20261126T144538/scratch/e-m-412-before
```

Start the fixture only when preflight prints `down:` for 28891. Expected, per docs/90-agent/reports/2026-11-26-patrol-shots.md:45: `render.stress.json` `findings` holds `overflow page`, `overflow m-phone x` and `cutNoTitle b` at both widths. Open the stressed `render.png` at 305 and note which row runs past the right edge: the top bar's title, the `.m-live` status (412 only — under 359px `.m-live-t` is visually hidden, `Mobile.css:15`), or a `.m-state` word at the end of an `.m-row-1`. If none of the three is the row that runs out, stop and return the stressed `overflow` lists and what the shot shows, without changing Mobile.css.

2. Write the failing test. In `station-ui/src/components/Mobile.test.tsx`, after the test `'rows sit 16px apart, the away line wraps at 305px instead of overflowing, the gauge is a 44px target'` that ends at :472, add:

```tsx
  it('station-ui-25: under 2.5x text the top bar title, the live status and a row state word wrap instead of widening m-phone past 305px', () => {
    const h1 = rule('[data-block="m-topbar"] > h1');
    expect(h1).not.toMatch(/white-space:\s*nowrap/);
    expect(h1).not.toMatch(/flex-shrink:\s*0/);
    expect(h1).toMatch(/min-inline-size:\s*0/);
    const live = rule('.m-live');
    expect(live).not.toMatch(/white-space:\s*nowrap/);
    expect(live).toMatch(/min-inline-size:\s*0/);
    expect(live).toMatch(/overflow-wrap:\s*anywhere/);
    const state = rule('.m-state');
    expect(state).not.toMatch(/white-space:\s*nowrap/);
    expect(state).toMatch(/overflow-wrap:\s*anywhere/);
    expect(state).toMatch(/max-inline-size:\s*50%/);
  });
```

3. Run it and watch it fail:

```
cd station-ui && npx vitest run src/components/Mobile.test.tsx
```

Expected: the new test fails on `white-space: nowrap` in `[data-block="m-topbar"] > h1`; every older test passes.

4. Write the live-status fix. In `station-ui/src/components/Mobile.css`, replace :12 (`.m-live { … }`) with:

```css
/* station-ui-25：stress 的 2.5 倍字下，nowrap 的狀態字把 .m-phone 撐出 412 寬；讓它在頂列剩下的寬裡換行。 */
.m-live { margin-inline-start: auto; display: inline-flex; align-items: center; gap: 8px; min-inline-size: 0; font-size: 12px; color: var(--muted-foreground); overflow-wrap: anywhere; }
```

5. Write the title fix. In `station-ui/src/components/Mobile.css`, replace :14 (`[data-block="m-topbar"] > h1 { flex-shrink: 0; white-space: nowrap; }`) with:

```css
/* 頁名是四個固定的短字，平常一行放得下；stress 拉長時不再 flex-shrink: 0 + nowrap 撐出 305 寬，改成可以縮、靠 .m-top h1 的 overflow-wrap 換行。 */
[data-block="m-topbar"] > h1 { flex: 0 1 auto; min-inline-size: 0; }
```

6. Write the row-state fix. In `station-ui/src/components/Mobile.css`, replace :54 (`.m-state { white-space: nowrap; }`) with:

```css
/* 列尾的狀態字：最多佔列寬一半、可以換行，長任務名仍由 .m-row-name 的省略號收（stress：overflow m-phone x）。 */
.m-state { flex-shrink: 0; max-inline-size: 50%; overflow-wrap: anywhere; text-align: end; }
```

7. Run the test with its CSS neighbour and watch both pass:

```
cd station-ui && npx vitest run src/components/Mobile.test.tsx src/components/MobileCss.test.tsx
```

8. Commit:

```
git add station-ui/src/components/Mobile.css station-ui/src/components/Mobile.test.tsx
git commit -m "fix(station): /m top bar and row states wrap under long text (station-ui-25)"
```

## Task 3: rebuild station v2 and re-shoot both entries

**Files:**
- Modify: `assets/station-v2/app.css` — rewritten by `npm run build`
- Modify: `assets/station-v2/app.js` — rewritten by `npm run build`
- Modify: `assets/station-v2/index.html` — rewritten by `npm run build`; `git add assets/station-v2` also takes `editor.js`, `review.css`, `review.js` if the build changed them
- Read: `station-ui/src/components/GatePage.css` — Task 1's option rules, what the gate shot should show
- Read: `station-ui/src/components/Work.css` — Task 1's splitter rules
- Read: `lib/probes/a11y.js` — `tap-target` and `tap-spacing` lines, what a finding looks like
- Read: `lib/probes/stress.js` — `findings` keys `overflow`, `clipped`, `overlap`, `cutNoTitle`
- Read: `.fankeel/render.json` — the `f-gate-survey`, `work-gate` rows and the 28890 / 28891 origins' `start:`

**Interfaces:**
- Consumes: `.gp-mark` from Task 1; `m-wrap-rules` from Task 2; `lib/probes/stress.js` from group D — `--stress` with its default level (index `## 共用介面`)
- Produces: none

**Flows:** none — re-shoots existing screens.

**Dispatch:** implementer, sonnet — a build and five shots, each with the line it must or must not print.

**Blocked:** launch — role fankeel-verifier

1. Rebuild:

```
cd station-ui && npm run build
```

Expected: vite prints the written files under `../assets/station-v2/`; `git status --short assets/station-v2` lists at least `app.css`.

2. Bring the fixtures up:

```
node scripts/render.js preflight
node tests/fixtures/focus-station.js
node tests/fixtures/mobile-station.js --port 28891 --empty-ask --no-local
```

Start each fixture only when preflight prints `down:` for its port (28890, 28891); a fixture started before Step 1 serves the old bundle, so restart it after the build.

3. Re-shoot station-ui-26:

```
node scripts/render.js http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000013/gate --layout --a11y --ready "[data-block=\"gate-todos\"]" --out .fankeel/build/task-20261126T144538/scratch/e-gate-survey
node scripts/render.js "http://127.0.0.1:28890/#/work/f0c05000-0000-4000-8000-000000000001/gate" --layout --a11y --ready "[data-block=\"gate-page\"]" --out .fankeel/build/task-20261126T144538/scratch/e-work-gate
```

Expected: in both `render.a11y.json`, `findings` has no line starting `tap-target div.wk-split` and none starting `tap-target input`, and no `tap-spacing` line naming `div.wk-split`; `render.layout.json` `overlap` is empty. Open `e-gate-survey/render.png`: the recommended option shows a filled `.gp-mark`, the other two an empty ring.

4. Re-shoot station-ui-25 at both widths under stress, and once unstressed:

```
node scripts/render.js "http://127.0.0.1:28891/m#/sessions" --viewport 305,900 --layout --stress --ready "[data-block=\"m-sessions\"]" --out .fankeel/build/task-20261126T144538/scratch/e-m-305-after
node scripts/render.js "http://127.0.0.1:28891/m#/sessions" --viewport 412,900 --layout --stress --ready "[data-block=\"m-sessions\"]" --out .fankeel/build/task-20261126T144538/scratch/e-m-412-after
node scripts/render.js "http://127.0.0.1:28891/m#/sessions" --viewport 305,900 --layout --a11y --ready "[data-block=\"m-sessions\"]" --out .fankeel/build/task-20261126T144538/scratch/e-m-305-plain
```

Expected: in both `-after/render.stress.json`, `findings` has no `overflow page` and no `overflow m-phone x` (the entry's 完成條件); `cutNoTitle b` may stay. In `-plain`, `render.layout.json` `overflow`, `clipped` and `overlap` are empty and the top bar title reads on one line.

5. If Step 3 or Step 4 still prints a line it must not, do not change CSS here: return the surviving `findings` lines, per shot, so the parent can decide; the entry stays open. Otherwise go on.

6. Commit:

```
git add assets/station-v2
git commit -m "build(station): rebuild station-v2 for station-ui-25 and station-ui-26"
```

## Coverage

| promise | task |
|---|---|
| station-ui-26 閘門頁｜點擊區不足 44x44 — Work.css:10 把手寬 4px，GatePage.tsx:578 的 input 是 13x13；使用者選「讓 input 蓋滿選項」：照 Mobile.css 的做法讓透明 input 蓋滿 44px 高的選項列，把手用偽元素放大命中區 — do now | Task 1, re-shot in Task 3 (the splitter's own box is widened and its line drawn by `::before`, because the probe cannot measure a pseudo-element; see Risks) |
| station-ui-25 手機 /m 離開列｜大字下溢出 — Mobile.css:63 已設換行，但 stress 仍報溢出，元素還沒查出 — do now（先用 `--stress` 重現） | Task 2, re-shot in Task 3 |
