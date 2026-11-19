---
status: design-intent
task: task-20261119T094337
---

# design 畫面入口關卡 — D skill Implementation Plan

**Goal:** 新檔 `skills/fankeel-design/direction.md` 寫下關卡 A 三題、`mockup:`／`direction:` 兩行、四張草圖與 `## Sketch reading`、關卡 B 一題；SKILL.md 只留指過去的句子與一句手機規則，screen-jobs.md 不再說 render.json 載入 mobile-web。
**Architecture:** 關卡的字全部進 direction.md（英文說明、繁中關卡字串，照第三份判決 :191-388 的定稿改成三題／一題）；SKILL.md 只動五處：`:24` 表格列尾、`:56` 行尾、`:147-148` design-traits 呼叫、`:170-190` 換成 12 行、`:225` 一句。`:158` 以上不增減行，`design.skill` 仍在第 158 行。
**Tech Stack:** Markdown，Node ≥22.13 `node:test`（`package.json` engines），不加相依。
**Spec:** [2026-11-19-design-entry-gate-design.md](2026-11-19-design-entry-gate-design.md)
**Planned at:** e2d4bfa37

## Global Constraints

- `node scripts/map.js` at e2d4bfa37: 3066 markdown files, 19 planned not built; this plan is `status: design-intent` until land. No CLAUDE.md in the worktree; conventions come from the files below.
- `package.json`: `"engines": { "node": ">=22.13" }`, no dependencies — none may be added. Tests run with `node --test`; an implementer runs only its own test file.
- Test files: `'use strict';`, `node:test` + `node:assert/strict`, four-space indent, `const ROOT = path.join(__dirname, '..')` (as `tests/design-guide.test.js:1-10`).
- `tests/skill-size.test.js:25`: `'fankeel-design': 21100`. SKILL.md is 21003 bytes now; after Task 2 it measures 20623 in the plan's own dry run, and the ratchet comment (`:8-16`, "Slimming lowers the number in the same change") means the cap drops to that size rounded up to a multiple of 100.
- `tests/design-skill-inject.test.js:22-25`: SKILL.md line 158 (`lines[157]`) names `` `design.skill` ``. No line may be added or removed above line 170; Task 2's edits there lengthen existing lines only.
- `tests/design-widths.test.js:12-22` (group B owns it; stays green): SKILL.md flattened contains `**Widths follow the project.**`, `.fankeel/render.json`, `mobileDeclared`, `480`, `desktop width alone`, `writes the answer into the prompt`, and **never** `方向` or `逐塊`. No Chinese gate label may enter SKILL.md.
- `tests/design-screen-jobs-docs.test.js:18` (no group owns it; stays green): SKILL.md contains `` where its user map has `kind: phone-home`, the session writes `true` itself ``.
- `tests/design-guide.test.js:29`: SKILL.md contains `` `design.mockup: auto` ``.
- `tests/agents.test.js:246-247`: step 3 holds exactly two `` `subagent_type: fankeel:fankeel-mockup` ``; SKILL.md must not gain a third. `:269`: step 3 keeps `the url the agent returned`.
- `tests/render-design-review.test.js:11-19`: `subagent_type: fankeel:fankeel-render-reviewer` stays before `One way through the gate.`; `` `render.json` declares no seed, suggest one once `` stays.
- `tests/situation.test.js:73-80`: step 1 keeps `**Situation before the mockup.**`, `` `## Situation` ``, `` `confirmed: <the answer the user confirmed>` ``, `` `situationProblem` ``.
- `tests/design-rules-screen-jobs.test.js:20-24`: the `phone-home` row of screen-jobs.md names `rules/mobile-web.md`; `:28` keeps `A \`data-job\` inside another \`data-job\` is not supported`.
- `tests/design-rules.test.js:16`: `skills/fankeel-design/rules/` holds exactly the ten modules, so direction.md sits beside SKILL.md, not in `rules/`. `tests/inventory.test.js:42-54` only counts directories under `skills/`.
- AskUserQuestion caps (`docs/90-agent/reference/gate-layout.md:17,28`; `lib/handoff.js:296-303`): header ≤12 columns, a CJK character two (`width()` is exported from `lib/handoff.js`); description ≤100 characters; 2 to 4 options a question.
- Group B pins (coordinator, 2026-11-19): exactly one SKILL.md line contains `關卡 A 題 2` and that line names `` `design.phone` `` as deciding only the Recommended option; `--phone` appears in the design-traits.js call, passed whenever the `mockup:` line says `phone <width>`; `--project <dir>` stays; these strings are gone: `mobileDeclared(fs.readFileSync`, `The project declared a phone, and nobody is asked`, `ask the user once, through AskUserQuestion, whether this project needs a phone layout`. Width: `require('<plugin>/lib/shots.js').mobileDeclared('.') ?? 390`.
- 共用介面 shapes this group produces, same fields and order (direction.md writes the placeholders in English — `<width>` for `<寬度數字>`, `<letter>` for `<字母>`, `<name>` for `<名字>`, `<sketch file>` for `<草圖檔名>`): `mockup: <none|one|sketches 4 <layout|detail>> · phone <no|<寬度數字>> — 使用者：「<原話>」` after the last `## Situation`'s `confirmed:`, `離開中，照建議` allowed at line end; `direction: <字母> <名字>[，加 <字母> 的<哪一塊>] — 使用者：「…」（<草圖檔名>）`; sketch prompt line one `direction sketch: <字母> <名字> — <繞著什麼組織>`, then `grain: <layout|detail>` (default layout), and for 加畫 `add to: <existing sketch path>`; `## Sketch reading` is one table `| 來源 | 讀哪一節 |`.

## The sketch reading decision

The spec left open (§3 last bullet) which module `## Draw` sections count as the layout layer. Read at e2d4bfa37: the guide (`design-guide.md:26-134`) and all ten modules' `## Draw`. The rule applied: a sketch is compared with its siblings on what the screen is organised around, how one moves in and out, and the largest first-screen block (§3); it takes the project's stylesheet as it stands. So a line belongs to the sketch layer only if it decides **where a block sits, how many there are, or how navigation is arranged**; a line about values (colour, type, spacing numbers, radius), states (hover, loading, empty, error), behaviour, CSS mechanics or semantics is the full mockup's.

| source | decision | why |
|---|---|---|
| guide `## Direction` | read whole | mode, keep-the-incumbent, one-line read, one signature element — all decide the arrangement |
| guide `## Operate` | read when a user map exists, minus `:50` (longest/shortest, 0/1/many rows) | `:42-49,51-53` are block count, largest block, one task per screen; `:50` is data extremes, which sketches do not draw |
| guide `## Space and layout` | only grouping/cards, row rules, Grid/flex, full width, narrow fallback (`:91-94,97`) | the rest (`:90` radius, `:95` scrim, `:96` sparkline, `:98-104` late-load, focus, touch, states, labels, z-index, specificity) is values, states or code |
| guide Type, Colour, Motion, Never | not read | the project stylesheet fixes type and colour; a static sketch has no motion; Never is anti-generic polish for the full page |
| `rules/screen-jobs.md` `## Draw` | read whole, minus the `data-*` marks | every line (`:28-34`) is what the first screen must put largest or first — the very thing directions differ on; sketches carry no `data-block` (§3) |
| `rules/operate.md` `## Draw` | only `:27,28,34,35` | KPI row → charts → table, one figure 1.3×, ≤4 options / one primary / ≤5 nav, fold >3 secondary actions are arrangement; `:13-26,29-33,36-37` are intent notes, spacing values, colour, shadow, seven states, loading, chart styling, data volume |
| `rules/landing.md` `## Draw` | read all but `:24` (motion) and `:25` (boldness) | `:14-23,26-27` are first-screen composition, section order, pricing layout, nav — the page's structure |
| `rules/app.md` `## Draw` | only `:15-18` | bottom bar, thumb-reach main action, sheet vs dialog, one question per onboarding screen arrange the screen; `:19-24` are flows and behaviour; `### Native conventions` is platform detail a person checks |
| `rules/saas.md` | only `### Navigation shell` `:78-85`, when the sketch draws the shell | where navigation lives is one of the three axes; the palette's keyboard rules `:86-89` and every other subsection (tables, forms, sign-in, billing, notifications, theme, breakpoints) are behaviour or values |
| `rules/mobile-web.md` `## Draw` | only for a phone-screen task, only `:33-39` | bottom bar, thumb zone, sidebar fold, table to cards, KPI two across, full-width chart are phone arrangement; `:15-32` and `### Installable web app` are CSS and PWA mechanics |
| `rules/universal.md`, `a11y.md`, `data-extremes.md`, `motion.md` | not read | spacing scales, button styles, copy, focus rings, semantics, overflow, sample-data extremes, animation — all detail the full mockup carries; `motion.md` has nothing to apply to a static page |
| `catalog/include.json`, named design skills | not read | values to draw with; the sketch uses the project's own |

Group E reads this through direction.md's `## Sketch reading` only; the line numbers above are this plan's evidence, not text for direction.md.

## Risks

- `tests/design-traits-phone.test.js:40-58` (group B) asserts the old three-step block (`ask the user once`, `profile set design.phone <true|false>`, SKILL.md line 180 naming `design.phone`) — Task 2 — Task 2 does not try to keep it green; B rewrites that test after D. The suite between D's land and B's is red on those two tests only; say so in Task 2's report.
- `tests/design-screen-jobs-docs.test.js:18` is unowned and pins `the session writes \`true\` itself` — Task 2 — the new block keeps that exact phrase, now meaning "count it as `design.phone: true` for picking option one"; Task 2's step 4 runs that test.
- A line shift above line 170 breaks `tests/design-skill-inject.test.js:24` and `docs/90-agent/reference/profile-keys.md:29`'s `SKILL.md:159` citation — Task 2 — every edit above 170 replaces a line in place; step 4 runs design-skill-inject.
- `方向` in SKILL.md fails `tests/design-widths.test.js:20` — Task 2 — the new sentences say `gate A`, `關卡 A 題 2`, never a gate label.
- AskUserQuestion may refuse option labels starting with a letter (`A <名字>`) — Task 1 — unverified (judgement 3 §7); direction.md keeps the letter in the label as §4 says; if a real gate is refused, drop the letter from the label and keep it in the printed list.
- `mobileDeclared('.') ?? 390` depends on group B's new signature — Task 1 — direction.md only prints the command; nothing in this group runs it.

## Task 1: direction.md and its test

**Files:**
- Modify: `skills/fankeel-design/direction.md` — new file: gate A, the two lines, the four sketches, `## Sketch reading`, gate B, figures
- Test: `tests/design-direction.test.js`
- Read: `lib/handoff.js` — `width()` (exported, `:296`) for the header column count
- Read: `docs/90-agent/judgements/2026-11-19-design-gate-wording.md` — `:191-388` is the draft this rewrites; `:389-396` says gate A has three questions and gate B one

**Interfaces:**
- Consumes: `width(s) → number` from `lib/handoff.js` (CJK counts two, backticks ignored)
- Produces: `skills/fankeel-design/direction.md` with headings `## Gate A: before anything is drawn`, `## The lines the answers become`, `## The four sketches`, `## Sketch reading`, `## Gate B: after the sketches return`, `## Figures`; the `mockup:`, `direction:`, `direction sketch:`, `grain:`, `add to:` shapes in 共用介面

**Dispatch:** implementer, sonnet — the plan carries both files whole; transcription plus one test run.

1. Write the failing test. In `tests/design-direction.test.js`, the whole file:

```js
'use strict';
// docs/90-agent/plans/2026-11-19-design-entry-gate-design.md, Success 4:
// skills/fankeel-design/direction.md holds gate A's three questions and gate
// B's one, inside AskUserQuestion's caps, and the sketch reading list.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { width } = require('../lib/handoff.js');

const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'skills', 'fankeel-design', 'direction.md');
const text = () => fs.readFileSync(FILE, 'utf8');
const section = (name) => text().split('\n## ' + name + '\n')[1].split('\n## ')[0];
const HEADERS = ['畫面草圖', '手機版', '草圖粗細', '挑方向'];

test('direction.md carries the four headers, each within 12 columns (lib/handoff.js:303)', () => {
    assert.ok(fs.existsSync(FILE), 'no skills/fankeel-design/direction.md');
    const found = [...text().matchAll(/^- header: `([^`]+)`$/gm)].map((m) => m[1]);
    assert.deepEqual(found, HEADERS);
    for (const h of found) assert.ok(width(h) <= 12, h + ' is ' + width(h) + ' columns');
});

test('every option description in the two gates is 100 characters or fewer', () => {
    const rows = [section('Gate A: before anything is drawn'), section('Gate B: after the sketches return')]
        .flatMap((s) => s.split('\n'))
        .map((l) => l.match(/^\| `([^`]+)` \| (.+) \|$/))
        .filter(Boolean);
    assert.equal(rows.length, 9, 'gate A has 3 + 2 + 2 options, gate B 2 rows');
    for (const [, label, desc] of rows) {
        assert.ok([...desc].length <= 100, label + ': ' + [...desc].length + ' characters');
    }
});

test('the gate A labels and their order are the ones the design fixed', () => {
    const labels = [...section('Gate A: before anything is drawn').matchAll(/^\| `([^`<]+)` \| [^`]/gm)].map((m) => m[1]);
    assert.deepEqual(labels, ['先看四個方向', '直接畫一張', '這次不畫', '只畫桌面', '加畫手機版', '只看排版', '多一個主要操作畫面']);
});

test('the lines and prompt prefixes other groups read are written in their shared shape', () => {
    const t = text();
    assert.ok(t.includes('`mockup: <none|one|sketches 4 <layout|detail>> · phone <no|<width>> — 使用者：「'));
    assert.ok(t.includes('`direction: <letter> <name>[，加 <letter> 的<哪一塊>] — 使用者：「…」（<sketch file>）`'));
    assert.match(t, /^direction sketch: <letter> <name> — <繞著什麼組織>\ngrain: <layout\|detail>$/m);
    assert.match(t, /`add to: <that sketch's path>`/);
    assert.match(t, /`離開中，照建議`/);
    assert.doesNotMatch(t, /草圖夠嗎/, 'the user replaced the second gate B question');
});

test('## Sketch reading is one table of sources, and names what a sketch does not read', () => {
    const s = section('Sketch reading');
    assert.match(s, /^\| 來源 \| 讀哪一節 \|$/m);
    const sources = [...s.matchAll(/^\| `([^`]+)` \|/gm)].map((m) => m[1]);
    assert.deepEqual([...new Set(sources)], ['design-guide.md', 'rules/screen-jobs.md', 'rules/operate.md', 'rules/landing.md', 'rules/app.md', 'rules/saas.md', 'rules/mobile-web.md']);
    for (const f of sources) assert.ok(fs.existsSync(path.join(ROOT, 'skills', 'fankeel-design', f)), f + ' is not on disk');
    for (const out of ['rules/universal.md', 'rules/a11y.md', 'rules/data-extremes.md', 'rules/motion.md', 'catalog/include.json']) {
        assert.ok(s.includes('`' + out + '`'), 'the not-read line names ' + out);
    }
    assert.match(s.split('\n').find((l) => l.startsWith('| `rules/mobile-web.md`')), /only when the task is itself a phone screen/);
});
```

2. Run it and watch it fail on `no skills/fankeel-design/direction.md`:

```
node --test tests/design-direction.test.js
```

3. Write the page. In `skills/fankeel-design/direction.md`, the whole file:

````md
---
status: current
last_verified: 2026-11-19
source_of_truth: docs/90-agent/plans/2026-11-19-design-entry-gate-design.md §1-§4, from the three 2026-11-19 judgements (design-diverge-first, design-entry-gate, design-gate-wording)
---

# Direction: gate A, the four sketches, gate B

Read this when design judges the task to be front-end work. The gate strings are
Traditional Chinese; speaking another language to the user, translate them and keep the
option order, the numbers and `(Recommended)`. `(Recommended)` goes after the label of
option one, and the option this page says goes first is option one, always.

## Gate A: before anything is drawn

When: once a task, in design, after `confirmed:` is written and before the approach. If the
Situation confirmation has not gone out yet, send it and these questions in one
AskUserQuestion, four questions at most. A task that is itself a phone screen skips
question 2. `design.mockup: false` asks nothing and draws nothing. `design.mockup: auto`
asks this gate all the same; it only means nothing more is asked once it is answered, and
the page opens in the browser once drawn.

Question 1
- header: `畫面草圖`
- question: `<專案> : <任務>，這次會動到畫面（<哪個畫面>，<改什麼>，屬於<新畫面／重排版面／區塊內部修改／只改文字顏色數值>）。動工前要先畫圖嗎？`

| label | description |
|---|---|
| `先看四個方向` | 約 31 萬 token；四張只排版草圖，一張保留現狀，不派 review；挑一張或混搭後再畫完整一張，另計。 |
| `直接畫一張` | 約 18 到 29 萬 token；畫完派 review，方向錯要整張重畫。 |
| `這次不畫` | 不花畫圖 token，只用文字寫做法。 |

Question 2
- header: `手機版`
- question: `這次的圖要不要加畫手機寬度？`

| label | description |
|---|---|
| `只畫桌面` | build 仍在 412 寬檢查跑版，那是檢查，不代表要做手機版。 |
| `加畫手機版` | 完整那張多畫一個 <寬度> 寬的手機畫面，草圖不加畫；token 增加多少還沒量過。 |

`<寬度>` is the phone width below, written as a number.

Question 3
- header: `草圖粗細`
- question: `如果選了先看四個方向，草圖要多細？`

| label | description |
|---|---|
| `只看排版` | 每張約 7 到 8 萬 token；只畫第一個畫面，最快定方向。題 1 沒選先看四個方向時，這題不採用。 |
| `多一個主要操作畫面` | 每張多畫點進去做主要那件事的畫面；四張估計約 62 萬 token，還沒量過。題 1 沒選先看四個方向時，這題不採用。 |

Which option goes first

| this change | question 1, option one |
|---|---|
| a screen that does not exist yet; blocks added, removed or moved; navigation changed; the largest block replaced; the user asked for several options; or you cannot tell this row from the next | `先看四個方向` |
| everything stays inside existing blocks, positions and navigation untouched | `直接畫一張` |
| only words, colours, sizes, or behaviour that leaves the screen as it is | `這次不畫` |

Question 2: `加畫手機版` first when `design.phone` is `true` (`node <plugin>/scripts/task.js
profile show`) or the user map has `kind: phone-home`; otherwise `只畫桌面`. A narrow page in
`.fankeel/render.json` answers nothing: build shoots it as a check. Question 3: `只看排版`
first, unless the user said the sketches should be finer.

Away: take option one of every question and end the line below with `離開中，照建議`.

## The lines the answers become

Under `confirmed:` in the last `## Situation` of design.md:

`mockup: <none|one|sketches 4 <layout|detail>> · phone <no|<width>> — 使用者：「<the options picked, or their words>」`

- Question 1: `這次不畫` is `none`, `直接畫一張` is `one`, `先看四個方向` is `sketches 4`.
- Question 3, written only after `sketches 4`: `只看排版` is `layout`, `多一個主要操作畫面` is `detail`.
- Question 2: `只畫桌面` is `phone no`; `加畫手機版` is `phone <width>`, and design-traits.js
  then runs with `--phone`. A phone-screen task writes `phone <width>` without asking.
- The width is the narrowest `.fankeel/render.json` page of 480 or less, else 390:
  `node -e "console.log(require('<plugin>/lib/shots.js').mobileDeclared('.') ?? 390)"`.

Once a sketch is picked, one more line under it:

`direction: <letter> <name>[，加 <letter> 的<哪一塊>] — 使用者：「…」（<sketch file>）`

```text
mockup: sketches 4 layout · phone no — 使用者：「先看四個方向；只畫桌面；只看排版」
mockup: sketches 4 detail · phone 390 — 使用者：「先看四個方向；加畫手機版；多一個主要操作畫面」
mockup: one · phone no — 使用者：「直接畫一張；只畫桌面」
mockup: none · phone no — 使用者：「這次不畫；只畫桌面」 離開中，照建議
direction: B 工作台為主，加 A 的「現在」首頁 — 使用者：「B，首頁用 A 的」（sketch-B.html）
```

## The four sketches

Write four lines before dispatching, and print the same lines above gate B:
`<letter> <name> — 繞著<什麼>組織；進出：<怎麼切換>；第一眼最大：<哪一塊>`

1. Letter D keeps the current structure: the same navigation, the same blocks in the same
   places, with this task's change put in. Name it `維持現狀`. A screen that does not exist
   yet follows the skeleton of the project's nearest existing screen; name it `照既有畫面`.
2. A, B and C each organise the screen around a different kind of thing: a moment or step,
   an object (a record, a file, a session), a state (waiting, running, done), an action the
   user takes, or an arrangement the user makes. No two share a kind.
3. Any two of the four differ in at least two of: what the screen is organised around, how
   the user moves in and out, the largest block on the first screen. Check this on the four
   lines and replace a line that fails before anything is drawn.
4. Colour, typeface, radius, density and wording alone are not differences.
5. A name is the organising idea in two to six characters (`時刻四頁`, `對話為主`), never a
   quality word (`簡潔版`).

One `fankeel:fankeel-mockup` per sketch, all four dispatched in one response. The prompt:

```text
direction sketch: <letter> <name> — <繞著什麼組織>
grain: <layout|detail>
<the Situation's Q rows, verbatim>
<the four lines above>
write: .fankeel/build/<date>-<topic>/sketch-<letter>.html
<design-traits.js's module paths>
```

`grain:` copies the `mockup:` line's word; `layout` draws the first screen only, `detail`
adds one screen: the one the user reaches by doing the Situation's first job. No `## Use`
block. Every sketch: static (no script), the project's width and stylesheet, the same
Situation data, no empty, loading or error state, no `data-block`, no phone frame unless the
task is a phone screen. Lint and one render shot; no reviewer, no tune. It reads only what
`## Sketch reading` names.

## Sketch reading

A sketch decides where things sit, so it reads only the rules about arrangement. A module
row applies only when design-traits.js listed that module for the task.

| 來源 | 讀哪一節 |
|---|---|
| `design-guide.md` | `## Direction` |
| `design-guide.md` | `## Operate`, when the prompt carries a user map; not its line on longest and shortest values and 0, 1 and many rows |
| `design-guide.md` | `## Space and layout`: grouping and cards, row rules, Grid or flex, full-width blocks, each multi-column block's narrow fallback |
| `rules/screen-jobs.md` | `## Draw`, the arrangement each job asks for, without its `data-*` marks |
| `rules/operate.md` | `## Draw`: the KPI row, then charts, then a table; one answering figure 1.3 times its siblings; 4 options, one primary button and 5 top-level items at most; more than 3 secondary actions folded into a menu |
| `rules/landing.md` | `## Draw`, all but its motion line and its boldness line |
| `rules/app.md` | `## Draw` above `### Native conventions`: the bottom bar, the main action in thumb reach, sheet or dialog, one question per onboarding screen |
| `rules/saas.md` | `### Navigation shell`, when the sketch draws the shell: sidebar or top bar by item count, two levels, breadcrumbs, the search box in the top bar |
| `rules/mobile-web.md` | only when the task is itself a phone screen: `## Draw`'s bottom bar of two to five items, thumb-reach actions, the sidebar fold, tables into cards, KPI tiles two across, full-width charts |

Not read for a sketch: the guide's Type, Colour, Motion and Never; `rules/universal.md`,
`rules/a11y.md`, `rules/data-extremes.md`, `rules/motion.md`; `catalog/include.json`; any
design skill. The sketch takes the project's stylesheet as it stands; those rules are the
full mockup's.

## Gate B: after the sketches return

Print this above the question, every url on a line of its own:

```text
四張方向草圖畫好了，每張只畫<第一個畫面｜第一個畫面加主要操作畫面>，沒有 review。
A <名字> — 繞著<什麼>組織
<網址>
B <名字> — 繞著<什麼>組織
<網址>
C <名字> — 繞著<什麼>組織
<網址>
D 維持現狀 — 現在的版面加上這次的改動
<網址>
```

One AskUserQuestion, one question.

- header: `挑方向`
- question: `<專案> : <任務>，四張草圖要往哪一張走？都不對、要混搭、或想再加畫，寫在 Other。`
- Options: the four sketches, each with a preview. Option one is the sketch whose first
  screen lets the person in `## Situation` do the first thing they came for in the fewest
  steps; `維持現狀` is option one only when no new sketch beats it on that. The rest follow
  in letter order.

| label | description |
|---|---|
| `<letter> <name>` | 繞著<什麼>組織；一打開先看到<哪一塊>，<主要操作>要<幾>步。放棄了<什麼>。 |
| `<letter> 維持現狀` | 版面照現在的不動，只放進這次的改動；最省工，<現在版面的哪個問題>還在。 |

Filled in, every description and gate A's question 1 stay within 100 characters: cut the slot text, not the sentence.

What the answer does
- A sketch: write `direction:`, then draw one full mockup; its prompt carries the
  `direction:` line verbatim and the sketch's path. Reviewers and the tune loop are the
  full mockup's, unchanged.
- Other, a mix: write it into `direction:` and draw as above.
- Other, draw more: only the one or two sketches named get one more screen, the main
  operation, still with no reviewer. Say first that it is about 7 到 8 萬 token a sketch.
  Each prompt is the sketch's own with `grain: detail` and `add to: <that sketch's path>`
  after its first line. Then ask gate B again.
- Other, none fits: go back to the Situation, and write the reconfirmed one as a new
  `## Situation` at the end of design.md, with a fresh `mockup:` line under its `confirmed:`
  that copies the earlier `phone` part. Send its confirmation and gate A question 1 in
  one call, saying first that one more round of four is about 31 萬 token; question 2 is
  not asked again. After a second none-fits no sketches are drawn: question 1 keeps only
  `直接畫一張` and `這次不畫`.
- Ask again only when the work would go past what was agreed; ask only the question that changed.

## Figures

From session 271dac13, 2026-11-19, one project; always written with 約. Measure again after
the first run under this page and replace them.

| what | tokens |
|---|---|
| one sketch | 約 71,605 to 84,614; four came to 約 310,102, on sketches that carried scripts; a static layout-only sketch is unmeasured and should be lower |
| one full mockup dispatch | 約 177,656 to 288,475 |
| one single-block tune | 約 111,176 to 180,529 |
| one screen added to a sketch | unmeasured; the gate says 約 7 到 8 萬 on the guess that it costs one sketch dispatch |
| four sketches of two screens | unmeasured; estimated 約 62 萬 |
| a phone frame on the full mockup | unmeasured |
````

4. Run step 2's command; all five tests pass.
5. Commit: `git add skills/fankeel-design/direction.md tests/design-direction.test.js` and commit `design: direction.md, the entry gates and the sketch reading list`.

## Task 2: SKILL.md points at direction.md, the phone sentence, screen-jobs

**Files:**
- Modify: `skills/fankeel-design/SKILL.md` — `:24`, `:56`, `:147-148`, `:170-190`, `:225`
- Modify: `skills/fankeel-design/rules/screen-jobs.md` — `:22` phone-home row
- Modify: `tests/skill-size.test.js` — `:25` the `fankeel-design` cap lowered
- Test: `tests/design-guide.test.js`
- Read: `skills/fankeel-design/direction.md` — the link target Task 1 writes
- Read: `lib/stages.js` — `:270` is cited by line 24's text, unchanged

**Interfaces:**
- Consumes: `skills/fankeel-design/direction.md` from Task 1 (exists; the link resolves)
- Produces: the one SKILL.md line containing `關卡 A 題 2` (line 175 after this task), which names `` `design.phone` ``; `[--phone]` in the design-traits.js call

**Dispatch:** implementer, sonnet — every replaced line is in the plan; the care is keeping line counts above 170 fixed.

1. Write the failing tests. In `tests/design-guide.test.js`, append at the end of the file:

```js
// docs/90-agent/plans/2026-11-19-design-entry-gate-design.md §6 and §9: the
// skill points at direction.md, gate A question 2 decides the phone, and
// render.json no longer answers it.
test('the design skill sends gate A through direction.md and lets question 2 decide the phone', () => {
    const raw = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'SKILL.md'), 'utf8');
    const design = raw.replace(/\s+/g, ' ');
    assert.match(design, /gate A in \[direction\.md\]\(direction\.md\) follows `confirmed:` and comes before the approach/);
    assert.match(design, /gate A's four sketches are a question put to the user, not a second approach/);
    const gate = raw.split(/\r?\n/).filter((l) => l.includes('關卡 A 題 2'));
    assert.equal(gate.length, 1, 'one line carries 關卡 A 題 2');
    assert.match(gate[0], /`design\.phone` decides only which of its two options is Recommended/);
    assert.match(design, /\[--nature <list>\] \[--phone\]`/);
    assert.match(design, /`--phone` whenever the `mockup:` line says `phone <width>`/);
    assert.match(design, /`design\.mockup: auto`\*\* still sends gate A/);
    for (const gone of ['mobileDeclared(fs.readFileSync', 'The project declared a phone, and nobody is asked',
        'ask the user once, through AskUserQuestion, whether this project needs a phone layout', 'dispatch the mockup without asking']) {
        assert.ok(!design.includes(gone), 'still says: ' + gone);
    }
    assert.ok(fs.existsSync(path.join(ROOT, 'skills', 'fankeel-design', 'direction.md')), 'the link has a target');
});

test('screen-jobs no longer says render.json loads mobile-web', () => {
    const jobs = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'rules', 'screen-jobs.md'), 'utf8');
    const row = jobs.split('\n').find((l) => l.startsWith('| `phone-home`'));
    assert.match(row, /rules\/mobile-web\.md \(which loads when design-traits\.js runs with `--phone`/);
    assert.doesNotMatch(row, /render\.json/);
});
```

2. Run it and watch the two new tests fail:

```
node --test tests/design-guide.test.js
```

3. Edit SKILL.md in place, line by line; do not add or remove a line above 170.

   (a) Line 24 — the table row ends `not a comparison table. |`. In `skills/fankeel-design/SKILL.md`, line 24 becomes:

```md
| Only one approach presented, no rejected alternative shown | `lib/stages.js:270` asks for `one approach`, so a second is a catalogue — trade-offs on the one chosen are the design, not a comparison table; gate A's four sketches are a question put to the user, not a second approach. |
```

   (b) Line 56 — In `skills/fankeel-design/SKILL.md`, line 56 becomes:

```md
On 2026-11-18 one without it drew two layouts from the existing pages. For front-end work, gate A in [direction.md](direction.md) follows `confirmed:` and comes before the approach.
```

   (c) Lines 147-148; line 149 stays as it is.

   In `skills/fankeel-design/SKILL.md`, lines 147-148 become:

```md
--project <dir> [--surface operate|persuade|read|experience] [--motion] [--saas] [--nature <list>] [--phone]`
(`--surface` from the approach's mode, `--phone` whenever the `mockup:` line says `phone <width>`, `--motion` when it changes motion,
```

   (d) Lines 170-190 go: from the line opening `` **`design.mockup: auto`**: when you judge `` through the line ending `` as for `class`. ``. The blank line after them and the line opening `The path goes on` stay.

   In `skills/fankeel-design/SKILL.md`, these twelve lines take their place:

```md
**`design.mockup: auto`** still sends gate A; once it is answered nothing more is asked
before drawing, and the mockup's url opens in the browser (`start` on Windows, `open` on macOS, `xdg-open` elsewhere). Work that puts nothing on a screen draws nothing, whatever the value.

**Widths follow the project.** The mockup is drawn at desktop width alone unless the
`mockup:` line says `phone <width>`: the narrowest `.fankeel/render.json` page of 480 or less
(`mobileDeclared`), else 390. 關卡 A 題 2 decides the phone; `design.phone` decides only which of its two options is Recommended,
and where its user map has `kind: phone-home`, the session writes `true` itself for that choice.
A narrow page in `render.json` is build's check, not an answer. The session writes the answer into the prompt:
`phone <width>` becomes "also draw a phone frame at <width> pixels wide" on the full mockup; a sketch
draws one only when the task is itself a phone screen; `phone no` becomes "desktop only; draw no phone frame". Say at the gate in one sentence which
way it went. `phone <width>` with no phone page in `render.json`: the plan adds one, so build's and
verify's render reviewer can shoot it.
```

   (e) Line 225 (line 216 after (d)) — `**One way through the gate.** A frontend design always draws the mockup, which` becomes, in `skills/fankeel-design/SKILL.md`:

```md
**One way through the gate.** A frontend design draws the mockup gate A agreed to, which
```

4. In `skills/fankeel-design/rules/screen-jobs.md`, line 22's note cell `(which loads when \`render.json\` declares a phone or \`design.phone\` is true; read it for this kind)` becomes:

```md
| `phone-home` | `first`, `act` | the primary action sits where a thumb reaches; borrowed from rules/mobile-web.md (which loads when design-traits.js runs with `--phone`, that is when the `mockup:` line says `phone <width>`; read it for this kind), not from the corpus |
```

5. Measure and lower the cap. Run:

```
node -e "console.log(Buffer.byteLength(require('fs').readFileSync('skills/fankeel-design/SKILL.md','utf8')))"
```

   The plan's dry run printed 20623. Set the cap to that number rounded up to a multiple of 100 (20700 for 20623). In `tests/skill-size.test.js`, line 25 becomes:

```js
    'fankeel-design': 20700, // raised by the screen kinds and phone-home sentences (11-09 screen-jobs), then the `## Use` block rules (11-12 design-use), then the numbered flow table and first-screen-first rule (11-14 todo-sweep：設計走查), then the three-step Widths order with design.phone and the read-at-design paragraph (11-19 patrol-2 G); lowered when gate A moved to direction.md and the Widths steps became one phone sentence (11-19 design-entry-gate D)
```

6. Run the tests this task touches or must keep green:

```
node --test tests/design-guide.test.js tests/skill-size.test.js tests/design-skill-inject.test.js tests/design-widths.test.js tests/design-screen-jobs-docs.test.js tests/design-rules-screen-jobs.test.js tests/agents.test.js tests/situation.test.js tests/render-design-review.test.js
```

   All pass. `tests/design-traits-phone.test.js` tests 3 and 4 now fail on the old three-step wording; that is group B's to rewrite (Risks) — report it, do not edit it.
7. Commit: `git add skills/fankeel-design/SKILL.md skills/fankeel-design/rules/screen-jobs.md tests/design-guide.test.js tests/skill-size.test.js` and commit `design: SKILL.md points at direction.md; gate A question 2 decides the phone`.

## Coverage

| promise | task |
|---|---|
| 時機：每個任務的 design 站一次，`confirmed:` 寫下之後、approach 之前；情境確認那問還沒送時可同一次送（最多四題） | Task 1 (Gate A "When:"), Task 2 (b) |
| 題 1 header `畫面草圖`，question `<專案> : <任務>，這次會動到畫面 | Task 1 |
| 題 2 header `手機版`，question `這次的圖要不要加畫手機寬度？`；選項 `只畫桌面`（build 仍在 412 寬檢查跑版，那是檢查，不代表要做手機版） | Task 1 |
| 題 3 header `草圖粗細`，question `如果選了先看四個方向，草圖要多細？`；選項 `只看排版`（每張約 7 到 8 萬 token；只畫第一個畫面，最快定方向） | Task 1 |
| `(Recommended)` 判定：題 1 — 新畫面、增刪搬動區塊、改導覽、換最大那塊、使用者說要多方案、或分不清 → `先看四個方向` | Task 1 (Which option goes first) |
| 離開模式照建議項走，`mockup:` 行尾寫 `離開中，照建議` | Task 1 |
| 派草圖前先寫四行 `<字母> <名字> — 繞著<什麼>組織；進出：<怎麼切換>；第一眼最大：<哪一塊>` | Task 1 |
| 最後一張 `維持現狀`（新畫面則 `照既有畫面`）：現在的導覽與區塊位置，放進這次的改動。 | Task 1 (sketch rule 1) |
| 另外三張各繞不同一類東西組織（時刻／物件／狀態／動作／使用者自排），兩兩在「組織方式、進出方式、第一眼最大那塊」三項至少兩項不同 | Task 1 (sketch rules 2-5) |
| 每張一個 `fankeel:fankeel-mockup`，一次回應全部派出；prompt 第一行 `direction sketch: | Task 1 (prompt block, with `grain:`) |
| 草圖：靜態（不寫 script）、專案寬度與 stylesheet、同一份情境資料、不畫 empty/loading/error、不要 `data-block` | Task 1 |
| 草圖只讀版面層：design-guide.md 的 Direction、Operate（有使用者地圖時）、Space and layout | Task 1 (`## Sketch reading`); decision above |
| 題目上方印「四張方向草圖畫好了，每張只畫<第一個畫面｜第一個畫面加主要操作畫面>，沒有 review。」，再每張一行名字與一句組織方式、網址各占一行。 | Task 1 |
| header `挑方向`，question `<專案> : <任務>，四張草圖要往哪一張走？ | Task 1 |
| Other 的三種答案：混搭 → 寫進 `direction:` 照畫；加畫 → 只替點名的一到兩張加畫一個主要操作畫面，仍不 review，先說約 7 到 8 萬 token／張 | Task 1 (What the answer does, with `add to:`) |
| 挑定後：寫 `direction:`，照它與草圖路徑畫一張完整 mockup；review 與 tune 照舊 | Task 1 |
| 只有工作會超出同意的範圍才再問，只問變動那題 | Task 1 |
| 寫在 `## Situation` 的 `confirmed:` 下一行：`mockup: <none|one|sketches 4 <layout|detail>> · phone <no|寬度> — 使用者：「<選的選項或原話>」` | Task 1 writes the format; group A parses and guards it |
| 選發散、挑完方向後再一行：`direction: <字母> <名字>[，加 <字母> 的<哪一塊>] — 使用者：「…」（<草圖檔名>）`。 | Task 1 writes the format; group A guards it |
| 寬度取 render.json 裡最窄且不超過 480 的頁，沒有就 390。 | Task 1 (the width command); group B returns the number |
| 不替 guide 與十個模組的每條規則標階段；只分草圖／完整圖兩層。 | Task 1 (`## Sketch reading` is the two-layer split; no rule is tagged) |
| SKILL.md 的手機三步（render.json 優先、未設才問一次）換成一句 | Task 2 (d) |
| `skills/fankeel-design/rules/screen-jobs.md:22` 的「render.json 宣告手機就載入 mobile-web」改掉 | Task 2 step 4 |
| 新檔 `skills/fankeel-design/direction.md`：第 1–4 節的字句與規則，加 Figures 表 | Task 1 |
| `skills/fankeel-design/SKILL.md`：`:24` Not-a-defect 表補「草圖是問題，不是第二個 approach」 | Task 2 (a), (b), (d); size step 5 |
| 測試：`skills/fankeel-design/direction.md` 存在，含三個 header `畫面草圖`、`手機版`、`草圖粗細` 與 `挑方向` | Task 1 test; SKILL.md ≤21,100 by Task 2 step 5 |
