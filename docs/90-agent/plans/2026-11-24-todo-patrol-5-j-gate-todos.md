---
status: design-intent
task: task-20261124T130719
---

# 盤點 gate 頁的 TODO 清單 Implementation Plan

**Goal:** 盤點的 survey gate 在問之前印出桌面與手機的 gate 頁網址（沒有 `page:` 行時兩行都從 `station:` 行拼），survey 的 stage 範本照 C 組的 skill 文字多一行 `scale:`，gate 頁列出這輪要帶的 TODO（do now 在最上面，其餘分組收起），點一列打開 TodoPanel。
**Architecture:** 網址：受控的 survey 只靠 await.js 的 `page:` 行（桌面），`lib/stages.js` 的 controller 規則再加一條 survey 專用的規則，從 `station:` 行的 `phone:` 網址拼出手機 gate 頁（與 `lib/render.js` `gateLinks` 同一條路由）；沒有 `page:` 行時桌面那行也從 `station:` 行的網址拼，兩行都印。survey 範本在 `users:` 後面加 `scale:` 行，survey 的 budget 與一般注入上限照量到的數放寬。清單：`GatePage.tsx` 讀 detail 已經帶來的 survey 報告全文（`lib/gatereport.js:502` 的 `text`），解析 do now 行與各 `## ` 段的列，畫成 `gate-todos` 區塊；點一列在同一格換成現成的 `TodoPanel`（`station-ui/src/components/TodoPanel.tsx`），資料取自 station-data 的 `projects[].todos`。
**Tech Stack:** Node >=22.13（`package.json` engines），node:test；station-ui 是 React 19.3.1、TypeScript 7.0.2、vitest 5.1.0、@testing-library/react 16.3.3（`station-ui/package.json`），Tailwind 工具類。
**Spec:** [2026-11-24-todo-patrol-5-design.md](2026-11-24-todo-patrol-5-design.md)
**Planned at:** bb829ffeb

## Global Constraints

- 不加任何依賴（`CONTRIBUTING.md:41`：no new dependency）。
- 受控 stage 的每輪區塊在參考根下要小於 2400 字元，render 與 renderResume 都量（`tests/render.test.js:825`）：受控 survey 現在 renderResume 2110，加規則後 2392，所以規則 227 字、不能再長。新規則只加在受控 survey 區塊。
- survey 的一般注入小於 2660（`tests/render.test.js:581`），registry 的 `prompt_bytes` 不超過 survey 的 `budget` 2760（`lib/stages.js:235`，`tests/stages.test.js:1266`）：`scale:` 行把兩者推到 2708 與 2810，Task 1 把上限改成 2720 與 2820，並重新產生 `skills/registry.json`。
- `tests/stages.test.js:969` 釘住每個 linked stage（含 survey）的路徑規則開頭 `Print a returned path and its \`page:\` line as written, else the report, then read /r/h.md`：那條規則一字不改，新內容另成一條。
- `tests/gate-links.test.js:48-49` 斷言受控 survey 的區塊沒有以 `gate page:` 開頭的行：新規則的字不得讓任何一行以 `gate page:` 開頭。
- `GatePage.css` 不在本組 owns 裡：新區塊的樣式只用 Tailwind 工具類寫在 TSX 上。間距只用 4/8/16/24/32（`GatePage.css:2`）。
- 觸控目標：可按的列在 `pointer: coarse` 下至少 44px（`GatePage.test.tsx:396` 用的是 `pointer-coarse:min-h-11`；列用 `min-h-11` 加 `pointer-coarse:min-h-12`，mockup-F2.html 的 `.mk-todo` 是 48px）。
- `assets/station-v2/` 由 L 組重建，本組不跑 `npm --prefix station-ui run build`、不 commit bundle（index `## 共用介面`）。
- TODO 條目檔只經 `node F:/ymlab/fankeel/scripts/todo.js` 改，不手改（index 第 15 行）。
- station-ui 註解寫中文，`lib/`、`tests/` 的註解寫英文，照各檔現況；CJK 直接寫。
- Commit 訊息：`type: what changed` 60 字元內，每項一行 `- <what changed> — <module>`（`lib/stages.js:219`）。
- 實作者只跑自己的測試指令，不跑整套。

## Risks

- Trovara 那次「只給 md」的成因沒查實：受控 survey 只有 await.js 的桌面 `page:` 行、沒有手機行，這是 `lib/stages.js` 補得到的；若那次 survey 是在 session 裡跑，`lib/render.js` `gateLinks` 本來就印兩行，缺的會是 station 沒開 — Task 1 — 先讀 `lib/render.js:299-307` 與 `:393-398`，確認受控 survey 確實拿不到 `gateLinks`，再寫規則。
- 新規則靠 controller context 裡的 `station:` 行（`lib/render.js:463-465`，帶 `phone: <url>m`）；session 早於 station 啟動時那一行沒有網址，規則就什麼都印不出 — Task 1 — 規則寫明「that line names one」才印，沒有就不印，不編網址。
- 受控 survey 的 renderResume 加規則後是 2392，只剩 8 字；session 帶 `station:` 行或進行中的 inflight 規則時更長，但 cap 測試只量 fixture — Task 1 — 規則字照 plan 逐字抄，新測試自己量 render 與 renderResume 的 `sizeAtReference`；之後誰要在受控 survey 再加字，得先從這條規則或別的規則刪字。
- `scale:` 行要和 C 組在 `skills/fankeel-survey/SKILL.md` `## Output` 寫的那行一字不差，兩組各寫各的檔 — Task 1 — 新測試釘住 `scale: <the screen's ## Scale row, or "none — no screen">` 這串字，與 C 的 `tests/survey-scale-exports.test.js` 用同一個正規式的字。
- 真實 survey 報告的列有反引號標題（`` `/phone/attach`｜沒人呼叫 ``）、括號說明、`waiting on` 開頭的結論、Watch 段落前的說明文字 — Task 2 — 實作前先讀 `docs/90-agent/records/task-20261124T130719/survey.md` 全檔，確認每段的列都對得上 `ROW` 正規式，fixture 也帶反引號與說明段。
- `TodoPanel` 的位置字是「<該條的狀態名> 第 n / 56 條」，n 數的是整份 gate 清單，不是該狀態裡的第幾條 — Task 3 — 接受這個說法，交給 tune 在真頁面對位；不改 `TodoPanel.tsx`（不在 owns）。
- 手機 `/m` 的 gate 用 `MobileSession` 的 GateSheet，不走 `GatePage`，所以手機網址打開的是 H 組的 GateSheet，看不到這個清單 — Task 2 — 只在桌面 gate 頁與工作 › Gate 分頁畫清單，寫進 notes。

## Task 1: 受控 survey 的 gate 前印出桌面與手機 gate 頁，survey 範本加 `scale:` 行

**Files:**
- Modify: `lib/stages.js` — 在 `REPORT_RULE`（:887）之後加 `SURVEY_LINKS_RULE`；`controlRules`（:908）在路徑規則之後，survey 且 linked 時多推這一條；survey 範本在 `users:`（:247）之後加 `scale:` 行；survey 的 `budget`（:235）2760 → 2820
- Modify: `tests/render.test.js:555-585` — :581 survey 一般注入的上限 2660 → 2720（`scale:` 行把它從 2648 推到 2708）；不在 J 的 owns，見 notes
- Modify: `skills/registry.json` — 只經 `node scripts/stage-registry.js` 重新產生（survey `prompt_bytes` 2748 → 2810，`prompt_byte_budget` 2820）；不在 J 的 owns，見 notes
- Read: `lib/render.js` — `gateLinks`（:299）的路由、`stationLine`/`remoteTail`（:431、:453）印的 `station:` 與 `phone:`、`sizeAtReference`、`render`、`renderResume`
- Read: `tests/gate-links.test.js` — 受控 survey 不帶 `gate page:` 行的斷言（:48-49）
- Read: `tests/stages.test.js` — 路徑規則的 `LINK_TEXT`（:969）、`unknown:` 行（:67）、rules 對 budget（:1263）；都不必改
- Read: `tests/stages-branch.test.js` — `branch:` 行在 `class:` 之上（:37-39）不受影響；:42-51 比對 `skills/registry.json` 的 survey bytes，重新產生後就相等，不必改
- Read: `docs/90-agent/plans/2026-11-24-todo-patrol-5-c-skill-text.md` — C 的 Task 1 step 4 在 survey skill `## Output` 的 `users:` 後面加的 `scale:` 行，本 task 照抄同一串字
- Test: `tests/survey-gate-url.test.js`

**Interfaces:**
- Consumes: `controlFor(stage, values, subs)`、`templateFor(stage)`（`lib/stages.js`）、`render({ mine, others, now, root, profile })`、`renderResume({ mine, profile, root })`、`gateLinks(serve, sessionId)`、`sizeAtReference(out)`（`lib/render.js`）
- Produces: none — 只有受控 survey 區塊多一條以 `Survey gate links:` 開頭的規則，survey 範本多一行 `scale: <the screen's ## Scale row, or "none — no screen">`

**Dispatch:** implementer, sonnet — the plan carries the rule text, the template line, the measured sizes and the test; transcription plus tests.

1. Write the failing test. Create `tests/survey-gate-url.test.js`:

In `tests/survey-gate-url.test.js`, the whole file:

```js
'use strict';

// docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §12 (survey-8): a
// TODO patrol's survey gate names the station gate page on the desk and on the
// phone, one line each, before the question. A controlled survey gets only
// await.js's desk `page:` line, so its controller block carries one more rule
// that completes the `station:` line's urls to the routes lib/render.js
// gateLinks prints for a stage the session runs itself; with no `page:` line
// it still names both. §3 (survey-9): the survey stage template carries the
// `scale:` line that group C writes into skills/fankeel-survey/SKILL.md's
// ## Output, right after `users:`, so a controller filling the printed shape
// writes it too.

const test = require('node:test');
const assert = require('node:assert/strict');
const { controlFor, templateFor } = require('../lib/stages.js');
const { render, renderResume, gateLinks, sizeAtReference } = require('../lib/render.js');

const ALL = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const SUBS = { task: 't.js', await: 'a.js', handoff: '/r/h.md', answer: '/r/a.md', session: 'sid-1' };
const rulesOf = (stage, values) => controlFor(stage, Object.assign({ 'stage.agents': ALL }, values), SUBS).rules;
const linksOf = (stage, values) => rulesOf(stage, values).find((r) => r.startsWith('Survey gate links:'));
const PHONE = '`phone: <station: line\'s phone url>#/s/sid-1/gate`';
const DESK = '`gate page: <station: url>f/sid-1/gate`';

test('under a page: line a controlled survey prints the phone gate page, in the rule right after the path rule', () => {
    const rules = rulesOf('survey', {});
    const rule = linksOf('survey', {});
    assert.ok(rule, rules.join('\n'));
    assert.ok(rule.startsWith('Survey gate links: under `page:`, ' + PHONE + '; '), rule);
    assert.match(rule, /Both before AskUserQuestion, never in an option\.$/);
    assert.equal(rule.includes('{{'), false, rule);
    // The path rule tests/stages.test.js pins is untouched and comes first.
    const path = rules.findIndex((r) => r.startsWith('Print a returned path and its `page:` line as written, else the report, then read /r/h.md'));
    assert.ok(path >= 0 && rules.indexOf(rule) === path + 1, rules.join('\n'));
});

test('with no page: line it prints both lines: the desk gate page:, then the phone: one', () => {
    const rule = linksOf('survey', {});
    const at = rule.indexOf('no `page:` line: ');
    assert.ok(at > 0, rule);
    // Desk first, phone second: the order gateLinks prints them in.
    assert.ok(rule.slice(at).startsWith('no `page:` line: ' + DESK + ', then that phone: line. '), rule.slice(at));
    assert.ok(rule.indexOf(PHONE) < at, 'the phone line the fallback points back to is named before it');
});

test('no other stage carries it, nor a survey taken off station.link', () => {
    for (const stage of ALL.filter((s) => s !== 'survey')) assert.equal(linksOf(stage, {}), undefined, stage);
    assert.equal(linksOf('survey', { 'station.link': ['design', 'plan'] }), undefined);
    assert.equal(linksOf('survey', { 'station.link': [] }), undefined);
});

test('the urls the rule builds are the ones gateLinks prints', () => {
    const SERVE = { url: 'http://127.0.0.1:28888/', remote: { url: 'https://box.tail1.ts.net/' } };
    const [desk, phone] = gateLinks(SERVE, 'sid-1');
    // lib/render.js remoteTail names the phone url as `https://<host>/m`; stationLine names `http://<host>:<port>/`.
    assert.equal(desk, 'gate page: ' + 'http://127.0.0.1:28888/' + 'f/sid-1/gate');
    assert.equal(phone, 'phone: ' + 'https://box.tail1.ts.net/m' + '#/s/sid-1/gate');
});

test('the rendered controlled survey block carries the rule, starts no line with gate page:, and stays under 2400 from render and renderResume', () => {
    // The fixture tests/render.test.js:817 measures the cap with.
    const NOW = Date.parse('2026-08-21T12:00:00.000Z');
    const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
    const mine = { sessionId: MINE, data: { task: 'rework the colour ramp', claims: ['statusline.ps1', 'statusline.sh'], stage: 'survey', class: 'architectural', route: ALL.slice(),
        active: true, started: '2026-09-19T09:30:12.345Z', updated: new Date(NOW - 60e3).toISOString() } };
    const profile = { values: { 'stage.agents': ALL.slice() }, sources: {}, unreadable: [] };
    const outs = { render: render({ mine, others: [], now: NOW, root: '/r', profile }), renderResume: renderResume({ mine, profile, root: '/r' }) };
    for (const from of Object.keys(outs)) {
        const out = outs[from];
        assert.ok(out.includes('Survey gate links:'), from);
        assert.ok(out.includes('#/s/' + MINE + '/gate') && out.includes('f/' + MINE + '/gate'), from);
        assert.doesNotMatch(out, /^gate page:/m, from);
        // Measured at plan time: 2204 from render, 2392 from renderResume.
        assert.ok(sizeAtReference(out) < 2400, 'a controlled survey block from ' + from + ' is ' + sizeAtReference(out) + ' chars');
    }
});

test('the survey template carries scale: right after users:, the same words as the skill\'s ## Output', () => {
    const lines = templateFor('survey').split('\n');
    const at = lines.indexOf('users: <path, or "none — <why>">');
    assert.ok(at >= 0, lines.join('\n'));
    assert.equal(lines[at + 1], 'scale: <the screen\'s ## Scale row, or "none — no screen">');
});
```

2. Run it and watch it fail:

```
node --test tests/survey-gate-url.test.js
```

Expected: five of the six tests fail (`linksOf('survey', {})` is undefined, the block has no `Survey gate links:`, the template has no `scale:` line); `the urls the rule builds are the ones gateLinks prints` passes already.

3. Write the rule. In `lib/stages.js`, directly after the `REPORT_RULE` line (:887), add:

In `lib/stages.js`, after `const REPORT_RULE = …;`:

```js
// survey-8 (2026-11-24 todo patrol 5 §12): a survey gate names the station
// gate page on the desk and on the phone, one line each, before the question.
// await.js prints the desk `page:` line only; the phone url is the `phone:`
// the `station:` line names (lib/render.js remoteTail, `https://<host>/m`),
// completed to the route lib/render.js gateLinks prints for a stage the
// session runs itself. No `page:` line (the probe missed): both lines, the
// desk one built off the `station:` url, desk first as gateLinks orders them.
// Its own rule, after the path rule, because tests/stages.test.js pins the
// path rule's words for every linked stage. 227 characters: the controlled
// survey block measured 2110 from renderResume without it, 2392 with it.
const SURVEY_LINKS_RULE = 'Survey gate links: under `page:`, `phone: <station: line\'s phone url>#/s/{{SESSION}}/gate`; no `page:` line: `gate page: <station: url>f/{{SESSION}}/gate`, then that phone: line. Both before AskUserQuestion, never in an option.';
```

4. Push it after the path rule. In `lib/stages.js`, in `controlRules`, the element that starts `'Print a returned path' + (linked(stage, values) ? LINK_RULE : REPORT_RULE)` stays as it is; directly after that element (before the `` '`node {{TASK}} stage <word> …' `` element), add:

In `lib/stages.js`, inside `const controlRules = (stage, marks, values) => [ … ]`:

```js
    ...(stage === 'survey' && linked(stage, values) ? [SURVEY_LINKS_RULE] : []),
```

5. Add the `scale:` line to the survey template. In `lib/stages.js`, in the survey stage's `template: [ … ]` (:236-253), directly after the element `'users: <path, or "none — <why>">',` (:247) and before `'considerations: …',`, add — the same words group C's Task 1 step 4 puts in the skill's `## Output`:

In `lib/stages.js`, the survey `template` array, after `users:`:

```js
            'scale: <the screen\'s ## Scale row, or "none — no screen">',
```

6. Pay for it. The line adds 62 bytes to survey's prompt: measured at plan time with every `tests/render.test.js` profile, survey's registry `prompt_bytes` goes 2748 → 2810 (budget 2760) and its plain injection 2648 → 2708 chars (cap 2660 at `tests/render.test.js:581`). In `lib/stages.js`, the survey stage's budget line — the first `budget: 2760, // raised by the considerations row (11-06 patrol)` in the file (:235), directly after survey's `rules` closing `],`, not the ones at :302 or :327 — becomes:

In `lib/stages.js`, the survey stage, :235:

```js
        budget: 2820, // raised by the considerations row (11-06 patrol), then the scale: template line (11-24 todo patrol 5 §3): 2810 measured
```

In `tests/render.test.js`, replace lines 578-581 (the comment above the cap assert and the assert) with:

In `tests/render.test.js`, :578-581:

```js
    // raised by the considerations row (11-06 patrol), then survey's scale:
    // template line (11-24 todo patrol 5 §3, 2648 → 2708); land's rule gained the
    // ", except off the base branch with no worktree: ask" tail (branch-gap), so
    // only land needs 2670
    assert.ok(size < (stage === 'survey' ? 2720 : stage === 'land' ? 2670 : 2640), stage + ' injection is ' + size + ' chars under a ' + REFERENCE_ROOT + '-character plugin root');
```

Regenerate the registry (from `F:/ymlab/fankeel`; `tests/stage-registry.test.js:21` fails on a stale one, and `tests/stages-branch.test.js:50` compares against it):

```
node scripts/stage-registry.js
```

Expected: `git diff skills/registry.json` shows only survey's `"prompt_bytes": 2810` and `"prompt_byte_budget": 2820`.

7. Run it and watch it pass, with the suites that pin the controlled block, the template and the registry:

```
node --test tests/survey-gate-url.test.js tests/stages.test.js tests/stages-branch.test.js tests/stage-registry.test.js tests/gate-links.test.js tests/render.test.js tests/brief.test.js
```

Expected: all pass; `tests/render.test.js`'s diagnostics read about `survey render 2204` and `survey renderResume 2392` for the controlled block, and `survey 2708` for the plain injection.

8. Commit:

```
git add lib/stages.js tests/render.test.js skills/registry.json tests/survey-gate-url.test.js
```

Message:

```
feat: survey gate prints desk and phone gate pages

- controlled survey rule names phone: and, with no page:, both lines — lib/stages.js
- survey template gains the scale: line after users: — lib/stages.js
- survey budget 2820 and plain cap 2720 for scale: — tests/render.test.js
- regenerated survey prompt bytes — skills/registry.json
- the rule, the no-page: case, the cap and scale: — tests/survey-gate-url.test.js
```

## Task 2: gate 頁的 gate-todos 清單

**Files:**
- Modify: `station-ui/src/components/GatePage.tsx` — 加 `GateTodo`、`GateTodoGroup`、`GateTodoList` 型別、`gateTodosOf`、`TodoRows`、`GateTodos`；`GateScreen` 在 survey 報告時把清單畫在白板上方
- Read: `docs/90-agent/records/task-20261124T130719/survey.md` — 真實報告的 do now 行與各段的列長什麼樣
- Read: `.fankeel/build/2026-11-24-mobile-gate-sheet/mockup-F2.html` — `gate-todos` 的版面：結論字在前、標題加 id、說明兩行截斷
- Read: `lib/handoff.js` — `DISPOSITIONS`（:543）四種結論的字
- Test: `station-ui/src/components/GatePage.test.tsx`

**Interfaces:**
- Consumes: `GateDetail.gate.text` 與 `.stage`（同檔 `useDetail`，來自 `lib/gatereport.js:502`）
- Produces: `export type GateTodo = { id: string | null; title: string; verdict: 'now' | 'user' | 'wait' | 'keep' | 'other'; word: string; note: string; group: string }`、`export type GateTodoGroup = { key: string; name: string; rows: GateTodo[] }`、`export type GateTodoList = { now: GateTodo[]; groups: GateTodoGroup[] }`、`export function gateTodosOf(text: string): GateTodoList | null`、`export function GateTodos({ list, onOpen }: { list: GateTodoList; onOpen(i: number): void })` — 每列是 `<button data-action="todo-open" data-index={i} data-todo={id}>`，`i` 是清單攤平後（這輪要帶的，接著各分組）的位置

**Flows:** F2

**Dispatch:** implementer, opus — the parser has to hold against the real survey report's row shapes (backticked titles, parenthesised notes, `waiting on` lines, prose under `## Watch`), and the rows' layout is judged against mockup-F2.html rather than transcribed.

1. Write the failing test. In `station-ui/src/components/GatePage.test.tsx`, change the import on line 11 to:

In `station-ui/src/components/GatePage.test.tsx`, line 11:

```tsx
import { GatePage, answersOf, detailFrom, gateTodosOf, markLine } from './GatePage';
```

2. Append to the end of `station-ui/src/components/GatePage.test.tsx` (after the last `describe`; it uses `DETAIL`, `REPORT`, `flush`, `other`, `page` and `board` defined above):

In `station-ui/src/components/GatePage.test.tsx`, at the end of the file:

```tsx
// spec §12（F2）：一份 56 列的 survey 報告，13 條 do now；第 8 條的標題帶反引號，Watch 段前有一段說明。
const TITLE = (id: string) => (id === 'now-8' ? '`/phone/attach`｜沒人呼叫' : '條目 ' + id + '｜標題');
const NOW_IDS = Array.from({ length: 13 }, (_, i) => 'now-' + (i + 1));
const SURVEY_TEXT = [
  '> fankeel map — 3338 markdown files', '', 'entries: 56 listed, 56 in TODO', '',
  '- do now：' + NOW_IDS.map(TITLE).join('；'), '', '## Ready', '',
  ...NOW_IDS.map((id, i) => '- ' + id + ' ' + TITLE(id) + ' — 證據 ' + id + ' — do now' + (i === 0 ? '（只要關檔）' : '')),
  ...['user-1', 'user-2'].map((id) => '- ' + id + ' ' + TITLE(id) + ' — 證據 — needs the user（要你在 Desktop 上親手點）'),
  '', '## Needs a decision', '',
  ...Array.from({ length: 5 }, (_, i) => '- dec-' + (i + 1) + ' ' + TITLE('dec-' + (i + 1)) + ' — 證據 — needs the user（本輪 gate 問）'),
  '', '## Blocked', '',
  ...Array.from({ length: 8 }, (_, i) => '- blk-' + (i + 1) + ' ' + TITLE('blk-' + (i + 1)) + ' — 證據 — waiting on 11-26'),
  '', '## Watch', '', '留著看的條目，下次盤點再看。', '',
  ...Array.from({ length: 28 }, (_, i) => '- watch-' + (i + 1) + ' ' + TITLE('watch-' + (i + 1)) + ' — keep'),
].join('\n');
const SURVEY = { gate: { stage: 'survey', path: '.fankeel/build/task-1/survey.md', text: SURVEY_TEXT, gate: { plain: { decide: '照這 13 條進 design' } } }, shells: [] };
const todosBlock = () => document.querySelector('[data-block="gate-todos"]') as HTMLElement | null;
const todoRows = () => [...document.querySelectorAll('[data-action="todo-open"]')] as HTMLButtonElement[];

describe('GatePage 盤點的 TODO 清單（spec §12，F2）', () => {
  it('gateTodosOf puts the 13 do-now rows on top in the do-now line order and the other 43 under their headings', () => {
    const l = gateTodosOf(SURVEY_TEXT)!;
    expect(l.now.map((t) => t.id)).toEqual(NOW_IDS);
    expect(l.now[0].note).toBe('只要關檔');
    expect(l.now[7]).toMatchObject({ id: 'now-8', title: '/phone/attach｜沒人呼叫', word: '馬上做', verdict: 'now' });
    expect(l.groups.map((g) => [g.key, g.name, g.rows.length])).toEqual([['Ready', 'Ready', 2], ['Needs a decision', '待決定', 5], ['Blocked', '卡住', 8], ['Watch', 'Watch', 28]]);
    expect(l.groups[0].rows[0]).toMatchObject({ id: 'user-1', verdict: 'user', word: '要你出手', note: '要你在 Desktop 上親手點' });
    expect(l.groups[2].rows[0]).toMatchObject({ id: 'blk-1', verdict: 'wait', word: '等條件', note: '等11-26' });
    expect(l.groups[3].rows[0]).toMatchObject({ id: 'watch-1', verdict: 'keep', word: '留著看', note: '' });
    expect(l.now.length + l.groups.reduce((n, g) => n + g.rows.length, 0)).toBe(56);
  });
  it('a report with no do-now line and no TODO rows is not a patrol', () => {
    expect(gateTodosOf('做法一句話：搬到 React\n規模：換殼')).toBeNull();
  });
  it('a survey gate draws 56 rows verdict first, the 13 do-now on top, the groups folded below, all above the board', async () => {
    other = { status: 200, text: DETAIL(SURVEY) };
    page({ session: { stage: 'survey' } });
    await flush();
    const rows = todoRows();
    expect(rows).toHaveLength(56);
    expect(rows.slice(0, 13).map((r) => r.getAttribute('data-todo'))).toEqual(NOW_IDS);
    expect(rows.map((r) => r.getAttribute('data-index'))).toEqual(rows.map((_, i) => String(i)));
    expect(rows[0].firstElementChild!.textContent).toBe('馬上做');
    expect(rows[0].textContent).toContain('條目 now-1｜標題（now-1）');
    expect(rows[0].textContent).toContain('只要關檔');
    expect(rows[0].className).toContain('pointer-coarse:min-h-12');
    const groups = [...todosBlock()!.querySelectorAll('[data-block="gate-todo-group"]')] as HTMLDetailsElement[];
    expect(groups.map((g) => g.querySelector('summary')!.textContent)).toEqual(['Ready 2 條', '待決定 5 條', '卡住 8 條', 'Watch 28 條']);
    expect(groups.every((g) => !g.open)).toBe(true);
    expect(todosBlock()!.textContent).toContain('13 條這輪要帶，另外看過 43 條');
    expect(todosBlock()!.compareDocumentPosition(board()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  it('a design report draws no TODO list', async () => {
    other = { status: 200, text: DETAIL(REPORT) };
    page();
    await flush();
    expect(todosBlock()).toBeNull();
  });
});
```

3. Run it and watch it fail:

```
npm --prefix station-ui test -- GatePage
```

Expected: the import of `gateTodosOf` fails, so the whole file fails.

4. Write the parser and the list. In `station-ui/src/components/GatePage.tsx`, directly after the closing `}` of `function GateShells` (before `type Rec = {`), add:

In `station-ui/src/components/GatePage.tsx`, after `GateShells`:

```tsx
/** survey 報告裡一條 TODO 的列（spec §12，mockup-F2.html 的 gate-todos）：結論在前，再來標題與 id。 */
export type GateTodo = { id: string | null; title: string; verdict: 'now' | 'user' | 'wait' | 'keep' | 'other'; word: string; note: string; group: string };
export type GateTodoGroup = { key: string; name: string; rows: GateTodo[] };
export type GateTodoList = { now: GateTodo[]; groups: GateTodoGroup[] };

/** survey 報告的段名到 station 的分組名（TodoPanel 的 SNAME 同一套字）。 */
const GROUP_NAME: Record<string, string> = { Ready: 'Ready', 'Needs a decision': '待決定', Blocked: '卡住', Watch: 'Watch' };
/** 每列最後一段的結論（lib/handoff.js DISPOSITIONS）到列上的字。 */
const VERDICTS = [['do now', 'now', '馬上做'], ['needs the user', 'user', '要你出手'], ['waiting on', 'wait', '等條件'], ['keep', 'keep', '留著看']] as const;
const bare = (s: string) => s.split('`').join('').trim();
const ROW = /^- ([a-z][a-z0-9-]*-\d+) (.+)$/;
const DO_NOW = /^- do now[：:]\s*(.+)$/;

/** 一列 `- <id> <標題> — <證據> — <結論>`：等條件的說明是「等」加條件，其餘用結論括號裡的話，沒有括號就用證據。 */
function todoRowOf(line: string, group: string): GateTodo | null {
  const m = ROW.exec(line.trim());
  if (!m) return null;
  const parts = m[2].split(' — ');
  const last = parts.length > 1 ? parts[parts.length - 1].trim() : '';
  const v = VERDICTS.find(([k]) => last.startsWith(k));
  const paren = /（([^）]*)）\s*$/.exec(last);
  const note = v?.[1] === 'wait' ? '等' + last.slice('waiting on'.length).trim() : paren ? paren[1] : bare(parts.slice(1, -1).join(' — '));
  return { id: m[1], title: bare(parts[0]), verdict: v ? v[1] : 'other', word: v ? v[2] : last || '沒寫結論', note, group };
}

/** survey 報告全文 → 這輪要帶的（do now 那一行，照它的順序）在上，其餘照報告的 `## ` 段分組；不是盤點的報告回 null。 */
export function gateTodosOf(text: string): GateTodoList | null {
  let group = '';
  let picks: string[] = [];
  const rows: GateTodo[] = [];
  for (const line of text.split(/\r?\n/)) {
    const h = /^## (.+?)\s*$/.exec(line);
    if (h) {
      group = h[1];
      continue;
    }
    const d = DO_NOW.exec(line.trim());
    if (d) {
      picks = d[1].split('；').map(bare).filter(Boolean);
      continue;
    }
    const r = group ? todoRowOf(line, group) : null;
    if (r) rows.push(r);
  }
  if (!rows.length && !picks.length) return null;
  const byTitle = new Map<string, GateTodo>(rows.map((r) => [r.title, r]));
  // do now 行點名了、段裡卻找不到的標題照樣列出，只是沒有 id。
  const now = picks.map((t): GateTodo => byTitle.get(t) ?? { id: null, title: t, verdict: 'now', word: '馬上做', note: '', group: '' });
  const taken = new Set(now);
  const groups: GateTodoGroup[] = [];
  for (const r of rows) {
    if (taken.has(r)) continue;
    let g = groups.find((x) => x.key === r.group);
    if (!g) groups.push((g = { key: r.group, name: GROUP_NAME[r.group] ?? r.group, rows: [] }));
    g.rows.push(r);
  }
  return { now, groups };
}

/** 結論字的樣子（mockup-F2.html 的 .mk-verdict）：馬上做是 sd-ok 的框，要你出手是實底，其餘灰框。 */
const VERDICT_TONE: Record<GateTodo['verdict'], string> = {
  now: 'font-semibold text-sd-ok shadow-[inset_0_0_0_1px_currentColor]',
  user: 'bg-muted font-semibold text-foreground',
  wait: 'text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)]',
  keep: 'text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)]',
  other: 'text-muted-foreground shadow-[inset_0_0_0_1px_var(--border)]',
};

function TodoRows({ rows, from, onOpen }: { rows: GateTodo[]; from: number; onOpen(i: number): void }) {
  return (
    <ul className="m-0 list-none border-t p-0">
      {rows.map((t, k) => (
        <li key={(t.id ?? t.title) + '@' + (from + k)} className="border-b">
          <button type="button" data-action="todo-open" data-index={from + k} data-todo={t.id ?? ''} data-verdict={t.verdict} onClick={() => onOpen(from + k)}
            className="grid min-h-11 w-full grid-cols-[max-content_minmax(0,1fr)] items-start gap-x-4 p-2 text-start transition-colors duration-150 hover:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring pointer-coarse:min-h-12">
            <span className={'px-2 text-xs leading-6 whitespace-nowrap ' + VERDICT_TONE[t.verdict]}>{t.word}</span>
            <span className="flex min-w-0 flex-col gap-1">
              <span dir="auto" className="text-sm leading-relaxed [overflow-wrap:anywhere]">
                {t.title}{t.id && <span className="font-mono text-xs text-muted-foreground">（{t.id}）</span>}
              </span>
              {t.note && <span dir="auto" title={t.note} className="line-clamp-2 text-xs leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">{t.note}</span>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** gate-todos 區塊：這輪要帶的攤開在上，其他看過的照分組收在 <details> 裡；列的 data-index 是攤平後的位置。 */
export function GateTodos({ list, onOpen }: { list: GateTodoList; onOpen(i: number): void }) {
  const others = list.groups.reduce((n, g) => n + g.rows.length, 0);
  const starts = list.groups.map((_, i) => list.now.length + list.groups.slice(0, i).reduce((n, g) => n + g.rows.length, 0));
  return (
    <section data-block="gate-todos" aria-labelledby="gt-h" className="gp-sec">
      <h2 id="gt-h" className="text-lg font-semibold">本輪盤點的 TODO</h2>
      <p className="text-sm leading-relaxed">
        <b className="text-xl font-semibold tabular-nums">{list.now.length}</b> 條這輪要帶
        {others > 0 && <>，另外看過 <b className="font-semibold tabular-nums">{others}</b> 條，依分組收在下面</>}
      </p>
      <h3 className="text-sm font-semibold">這輪要帶的</h3>
      {list.now.length ? <TodoRows rows={list.now} from={0} onOpen={onOpen} /> : <p className="gp-help">survey 這輪沒有判為 do now 的條目。</p>}
      {list.groups.map((g, i) => (
        <details key={g.key} data-block="gate-todo-group" data-group={g.key}>
          <summary className="gp-sum">{g.name} <span className="tabular-nums">{g.rows.length}</span> 條</summary>
          <TodoRows rows={g.rows} from={starts[i]} onOpen={onOpen} />
        </details>
      ))}
    </section>
  );
}
```

5. Draw it on the gate page. In `station-ui/src/components/GatePage.tsx`, in `GateScreen`, directly after `const got = useDetail(s.id);`, add:

In `station-ui/src/components/GatePage.tsx`, in `GateScreen` after `useDetail`:

```tsx
  // spec §12：只有 survey 的報告才有這輪的 TODO 清單；報告全文由 lib/gatereport.js read 帶來。
  const rep = got.detail?.gate;
  const todos = rep?.stage === 'survey' && rep.text ? gateTodosOf(rep.text) : null;
```

6. In the same `GateScreen` return, the line `{head && <GateHead s={s} waiting={waiting} />}` is followed by the board. Directly after that `GateHead` line, add:

In `station-ui/src/components/GatePage.tsx`, in `GateScreen`'s `gp-work` column:

```tsx
          {todos && <GateTodos list={todos} onOpen={() => undefined} />}
```

(Task 3 replaces this line with the list-and-panel area.)

7. Run it and watch it pass:

```
npm --prefix station-ui test -- GatePage
```

Expected: every test in `GatePage.test.tsx` passes, the four new ones included. Then `npm --prefix station-ui run check` (`tsc --noEmit`, `station-ui/package.json`) reports no type error in `GatePage.tsx`.

8. Commit:

```
git add station-ui/src/components/GatePage.tsx station-ui/src/components/GatePage.test.tsx
```

Message:

```
feat: survey gate page lists the round's TODO

- gateTodosOf parses do-now and section rows — GatePage.tsx
- gate-todos block above the board, groups folded — GatePage.tsx
- 56-row survey fixture, order and groups — GatePage.test.tsx
```

## Task 3: 點一列打開 TodoPanel，關閉回到清單

**Files:**
- Modify: `station-ui/src/components/GatePage.tsx` — 加 `flatTodos`、`todoHitOf`、`GateTodoArea`；`GateTab` 把 `p.data` 交給 `GateScreen`；Task 2 的 `GateTodos` 那一行換成 `GateTodoArea`
- Modify: `docs/90-agent/todo/survey-8.md` — 只經 `scripts/todo.js done` 關掉
- Read: `station-ui/src/components/TodoPanel.tsx` — `TodoPanel` 的 props（:72）、`TodoEntry`（:9）、`data-action` 的 `todo-prev`/`todo-next`/`close-todo`
- Read: `station-ui/src/components/Work.tsx` — `todosOf`（:83）讀 `projects[].todos` 的方式
- Read: `station-ui/src/lib/route.ts` — `StationData`、`hrefOf('gate', id)` 與 `hrefOf('work', id, 'gate')`
- Test: `station-ui/src/components/GatePage.test.tsx`

**Interfaces:**
- Consumes: `GateTodo`、`GateTodoList`、`GateTodos({ list, onOpen })`、`gateTodosOf(text)`（Task 2）；`TodoPanel({ id, entry, folder, closeHref, index, count, onStep })` 與 `type TodoEntry`（`TodoPanel.tsx`）
- Produces: `export const flatTodos = (l: GateTodoList): GateTodo[]`、`export function todoHitOf(data: StationData | null | undefined, pkey: string | undefined, id: string | null): { entry: TodoEntry; folder: string | null } | null`

**Flows:** F2

**Dispatch:** implementer, sonnet — the plan carries the component and its tests; TodoPanel is reused as it is.

1. Write the failing test. Append to the end of `station-ui/src/components/GatePage.test.tsx` (it uses `SURVEY`, `todosBlock`, `todoRows` from Task 2 and `reg`, `LOAD`, `ROUTE`, `SESSION`, `sendBtn` from above):

In `station-ui/src/components/GatePage.test.tsx`, at the end of the file:

```tsx
// station-data 的 projects[].todos（lib/station.js todoOf）：now-1、now-2 在這個專案，now-3 只在別的專案。
const PROJECTS = [{ todos: [
  { pkey: 'r/fankeel', folder: 'docs/90-agent/todo', open: [
    { id: 'now-1', title: '條目 now-1｜標題', state: 'ready', description: '只有 md', body: '來源：測試\n完成條件：點開看得到' },
    { id: 'now-2', title: '條目 now-2｜標題', state: 'ready', body: '來源：第二條' },
  ] },
  { pkey: 'r/Trovara', folder: 'x/todo', open: [{ id: 'now-3', title: '別專案的同名條目', state: 'ready' }] },
] }];
const SURVEY_SESSION = { ...SESSION, stage: 'survey', pkey: 'r/fankeel' } as Session;
const surveyPage = () => render(<GatePage data={{ sessions: [SURVEY_SESSION], nonce: 'n1', projects: PROJECTS }} load={LOAD} now={NOW}
  route={parseRoute('#/s/' + ID + '/gate')} go={() => {}} reload={() => {}} openGate={() => {}} />);
const todoPanel = () => document.querySelector('[data-block="todo-panel"]') as HTMLElement | null;
const panelTitle = () => todoPanel()!.querySelector('h2')!.textContent;

describe('GatePage 盤點清單的 TODO 面板（spec §12，F2）', () => {
  it('a row opens todo-panel in place of the list, steps in list order, and 關閉面板 brings the list back focused on that row', async () => {
    other = { status: 200, text: DETAIL(SURVEY) };
    surveyPage();
    await flush();
    fireEvent.click(todoRows()[0]);
    expect(todosBlock()).toBeNull();
    expect(panelTitle()).toBe('條目 now-1｜標題');
    expect(todoPanel()!.textContent).toContain('第 1 / 56 條');
    expect((todoPanel()!.querySelector('[data-action="todo-prev"]') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(todoPanel()!.querySelector('[data-action="todo-next"]')!);
    expect(panelTitle()).toBe('條目 now-2｜標題');
    fireEvent.click(todoPanel()!.querySelector('[data-action="todo-prev"]')!);
    expect(panelTitle()).toBe('條目 now-1｜標題');
    expect(sendBtn()).not.toBeNull();
    const close = todoPanel()!.querySelector('[data-action="close-todo"]')!;
    expect(close.getAttribute('href')).toBe(hrefOf('gate', ID));
    fireEvent.click(close);
    expect(todoPanel()).toBeNull();
    expect(todoRows()).toHaveLength(56);
    expect(document.activeElement).toBe(todoRows()[0]);
  });
  it('a row the station has no entry for in this project opens the empty panel naming its id, and closes back', async () => {
    other = { status: 200, text: DETAIL(SURVEY) };
    surveyPage();
    await flush();
    fireEvent.click(todoRows()[2]);
    expect(todoPanel()!.getAttribute('data-state')).toBe('empty');
    expect(todoPanel()!.textContent).toContain('now-3');
    fireEvent.click(todoPanel()!.querySelector('[data-action="close-todo"]')!);
    expect(todoPanel()).toBeNull();
    expect(document.activeElement).toBe(todoRows()[2]);
  });
  it('inside 工作 › Gate the panel closes to the Gate tab', async () => {
    other = { status: 200, text: DETAIL(SURVEY) };
    const tab = reg.find((t) => t.key === 'gate')!;
    render(tab.render(SURVEY_SESSION, { data: { sessions: [SURVEY_SESSION], nonce: 'n1', projects: PROJECTS }, load: LOAD, now: NOW, route: ROUTE, go: () => {}, reload: () => {}, openGate: () => {} }) as ReactElement);
    await flush();
    fireEvent.click(todoRows()[1]);
    expect(panelTitle()).toBe('條目 now-2｜標題');
    expect(todoPanel()!.querySelector('[data-action="close-todo"]')!.getAttribute('href')).toBe(hrefOf('work', ID, 'gate'));
  });
});
```

2. Run it and watch it fail:

```
npm --prefix station-ui test -- GatePage
```

Expected: the three new tests fail — clicking a row opens nothing (`onOpen` is a no-op after Task 2).

3. Write the area. In `station-ui/src/components/GatePage.tsx`, add the imports next to the existing ones (after `import { Button } from '@/components/ui/button';`):

In `station-ui/src/components/GatePage.tsx`, the import block:

```tsx
import { TodoPanel } from '@/components/TodoPanel';
import type { TodoEntry } from '@/components/TodoPanel';
```

and change the existing `import type { PageProps } from '@/lib/route';` line to:

In `station-ui/src/components/GatePage.tsx`, the route type import:

```tsx
import type { PageProps, StationData } from '@/lib/route';
```

4. In `station-ui/src/components/GatePage.tsx`, directly after the closing `}` of `export function GateTodos` (Task 2), add:

In `station-ui/src/components/GatePage.tsx`, after `GateTodos`:

```tsx
/** 清單的先後：這輪要帶的，接著各分組；上一條／下一條照這個走。 */
export const flatTodos = (l: GateTodoList): GateTodo[] => [...l.now, ...l.groups.flatMap((g) => g.rows)];

type TodoFolder = { pkey: string; folder: string | null; open?: TodoEntry[] };

/** station-data 的 projects[].todos（lib/station.js todoOf，Work.tsx todosOf 讀的同一份）裡這個 id 的那一條與它的資料夾；只看這個 session 的專案。 */
export function todoHitOf(data: StationData | null | undefined, pkey: string | undefined, id: string | null): { entry: TodoEntry; folder: string | null } | null {
  if (!id) return null;
  const raw = (data as { projects?: unknown } | null | undefined)?.projects;
  for (const p of Array.isArray(raw) ? (raw as { todos?: TodoFolder[] }[]) : []) {
    for (const t of p.todos ?? []) {
      if (!t || (pkey && t.pkey !== pkey)) continue;
      const entry = (t.open ?? []).find((x) => x.id === id);
      if (entry) return { entry, folder: t.folder ?? null };
    }
  }
  return null;
}

/** 清單與面板輪流佔同一格（mockup-F2.html：點一條之後中間換成 TodoPanel）：「關閉面板」不換網址，回到清單並把焦點放回那一列。 */
function GateTodoArea({ list, data, pkey, closeHref }: { list: GateTodoList; data: StationData | null | undefined; pkey?: string; closeHref: string }) {
  const flat = flatTodos(list);
  const [open, setOpen] = useState<number | null>(null);
  const back = useRef<number | null>(null);
  const area = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open !== null || back.current === null) return;
    area.current?.querySelector<HTMLElement>('[data-action="todo-open"][data-index="' + back.current + '"]')?.focus();
    back.current = null;
  }, [open]);
  const row = open === null ? null : flat[open] ?? null;
  const hit = row ? todoHitOf(data, pkey, row.id) : null;
  return (
    <div ref={area} className="flex min-w-0 flex-col"
      onClickCapture={(e) => {
        // TodoPanel 的「關閉面板」與空狀態的「回 TODO 清單」都是 close-todo 的連結；在這裡收起面板，href 只留給另開分頁。
        if (!(e.target as HTMLElement).closest('[data-action="close-todo"]')) return;
        e.preventDefault();
        back.current = open;
        setOpen(null);
      }}>
      {row && open !== null ? (
        <TodoPanel id={row.id ?? row.title} entry={hit?.entry ?? null} folder={hit?.folder ?? null} closeHref={closeHref}
          index={open + 1} count={flat.length} onStep={(d) => setOpen((i) => (i === null ? i : Math.min(flat.length - 1, Math.max(0, i + d))))} />
      ) : (
        <GateTodos list={list} onOpen={setOpen} />
      )}
    </div>
  );
}
```

5. Hand the data down. In `station-ui/src/components/GatePage.tsx`, in `GateTab`, the `return <GateScreen key=… s={g} now={p.now} nonce={p.data?.nonce} reload={p.reload} go={p.go} head={head} />;` line becomes:

In `station-ui/src/components/GatePage.tsx`, in `GateTab`:

```tsx
  return <GateScreen key={g.id + '@' + (last.current.id === g.id ? last.current.at : '')} s={g} data={p.data} now={p.now} nonce={p.data?.nonce} reload={p.reload} go={p.go} head={head} />;
```

6. In `station-ui/src/components/GatePage.tsx`, the `GateScreen` signature line becomes:

In `station-ui/src/components/GatePage.tsx`, `function GateScreen(…)`:

```tsx
function GateScreen({ s, data, now, nonce, reload, go, head }: { s: GateSession; data?: StationData | null; now: number; nonce?: string; reload(): void; go(hash: string): void; head: boolean }) {
```

7. In `station-ui/src/components/GatePage.tsx`, replace Task 2's line `{todos && <GateTodos list={todos} onOpen={() => undefined} />}` with:

In `station-ui/src/components/GatePage.tsx`, in `GateScreen`'s `gp-work` column:

```tsx
          {todos && <GateTodoArea list={todos} data={data} pkey={(s as { pkey?: string }).pkey} closeHref={head ? hrefOf('gate', s.id) : hrefOf('work', s.id, 'gate')} />}
```

8. Run it and watch it pass:

```
npm --prefix station-ui test -- GatePage
```

Expected: every test in `GatePage.test.tsx` passes. Then the same type check as Task 2 step 7 reports nothing in `GatePage.tsx`.

9. Commit:

```
git add station-ui/src/components/GatePage.tsx station-ui/src/components/GatePage.test.tsx
```

Message:

```
feat: gate TODO rows open TodoPanel in place

- GateTodoArea swaps list and TodoPanel, refocuses row — GatePage.tsx
- todoHitOf reads projects[].todos for the session — GatePage.tsx
- open, step, close and empty panel — GatePage.test.tsx
```

10. Close the TODO with that commit's sha (from `F:/ymlab/fankeel`):

```
node F:/ymlab/fankeel/scripts/todo.js done survey-8 --sha <sha of step 9>
```

## Coverage

| promise | task |
|---|---|
| 盤點的 survey gate 一律在 gate 前印出 station gate 頁的網址，桌面與手機各一行。 | Task 1 |
| gate 頁新增 `gate-todos` 區塊，最上面是「這輪要帶的」TODO，也就是 survey 判為 do now 的那幾條。其他看過的條目放在下面，依 Ready、待決定、卡住、Watch 分組，可以收起來。每列先寫結論，再寫標題和 id。 | Task 2 |
| 點一列（`data-action="todo-open"`）會打開 `todo-panel`，裡面有上一條／下一條，以及回到 gate 頁的「關閉面板」。 | Task 3 |
| 資料來自 survey 報告的 do now 行，以及各個 `## <heading>` 段落裡的列。 | Task 2 |
| 驗收：GatePage 的測試用一份有 56 列的 survey 報告，斷言最上面是 do now 的 13 列，下面依分組排；點一列會打開面板。另外要實跑一次盤點的 survey gate，確認 gate 前印出了網址。 | Task 2（56 列、13 條在上、分組），Task 3（點一列打開面板），Task 1（規則與網址形狀）；實跑一次盤點的 survey gate 在 verify 做，見 notes |
