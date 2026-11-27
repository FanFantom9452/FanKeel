---
status: design-intent
last_verified: 2026-11-28
---

# Pane SVG build 進度列與 tasks 分頁提早列步驟 Implementation Plan

**Goal:** Pane 總覽在 build 站、沒有題目倒數時多畫一列 16px 的 SVG build 進度列；tasks 分頁從 plan 檔寫好起就列步驟，並在 `▾ 計畫步驟 k/n` 正下方畫同一列。
**Architecture:** `hooks/pane.ts` 的 `planOf` 不再要求 ledger：有 ledger 照舊，沒有 ledger 時一個帶日期、不是 spec／index／notes 的 plan 檔也算，完成數為空。進度列整個在 `hooks/pane-svg.ts` 的 `paneParts` 裡畫（不動 `statusRows` 的文字列，所以終端與 `tests/pane-status.test.js` 的列序不變）：兩個檔內私有函式 `stepsOf`、`stepsSvg`，總覽插在 `jump-task` 之後，tasks 分頁插在 `fold-tasks` 之後。
**Tech Stack:** hooks 是 TypeScript，Node 以 type stripping 直接載入 `.ts`（`package.json` `engines.node >=22.13`）；測試是 `node:test` CommonJS，用 `import(pathToFileURL(...))` 載入 hooks。
**Spec:** [2026-11-28-gate-report-design.md](2026-11-28-gate-report-design.md)
**Planned at:** 27f1c673b

## Global Constraints

- 不加新相依、不在 `hooks/` 下加新檔（`CONTRIBUTING.md:41`）。
- 每個 export 都要有 importer（`CONTRIBUTING.md:24`）：本組不新增 export，`stepsOf`、`stepsSvg`、`planName` 都是檔內私有，測試從 `paneParts`／`planOf` 的輸出驗。
- hook 不得丟例外：`planOf` 讀檔錯照舊用 `logOnce($, logged, 'plan', …)` 記一次（`hooks/pane.ts:359`），不往外丟。
- 總覽高度：`tabs + sum <= 512`（`tests/pane-v3-overview.test.js:221`）；判決實測等待與空閒 464，加本列 480（`docs/90-agent/judgements/2026-11-27-pane-build-progress-2.md:111`）。倒數中（`askState` 回 `count`，`hooks/pane-status.ts:257-260`）已是 512，不畫。
- SVG 一份不得超過 `SVG_MAX = 131072` 字元（`hooks/pane-svg.ts:23`）；一列 `ROW_PX = 16`（`hooks/pane-svg.ts:200`）；Pane 寬 41 格 = 328px。
- 顏色照現有常數，不寫新色：`DIM = #585858`（`hooks/pane-bar.ts:38`）、`DONE = #87af5f`（`hooks/pane-status.ts:577`）、`WHERE = #8a8a8a`（`hooks/pane-status.ts:44`，`text()` 的預設色）、`LIT = #e4e4e4`（`hooks/pane-svg.ts:41`）。
- 使用者核准的列（`.fankeel/build/pane-build-progress/compare-svg.html` 的 SVG 版）：`build` 標籤 x=10、y=12；`well(52, -3, 168, …)` 底槽 `DIM`、填色 `DONE`（`hooks/pane-svg.ts:104`）；粗體 `k` 在 x=228；`/ n 步` 在 `228 + px(k) + 3.6`。
- 檔內風格：`hooks/*.ts` 兩格縮排、無分號；`tests/*.test.js` 四格縮排、有分號、開頭 `'use strict';`。
- 現有測試照過、不改：`tests/pane.test.js:447-471`（有 ledger 的計畫照列、別計畫的 ledger 不算）、`tests/pane-multi-group.test.js:120-138`（`planOf` 讀檔錯只記一次）、`tests/pane-svg.test.js:453-463`（沒有 Client 時 tasks 區塊全是文字列、沒有 Svg）、`tests/pane-svg.test.js:512-519`（Client 的 hit layer 清單）。

## Risks

- `planOf` 放寬後，claim 裡每個 `.md` 都可能被當成計畫 — Task 1 — 只收帶日期（`^\d{4}-\d{2}-\d{2}-`）且不以 `-design`、`-index`、`-notes` 結尾、檔案在磁碟上的名字，沒有 `## Task N:` 標題的檔改看更舊的 claim；先跑 `tests/pane.test.js` 確認 claims `['a.js', PLAN, 'notes.md']` 那條照過。
- 沒有 ledger 的 claim 若在 `stat` 前不先 `exists`，會對每個 tick 記一行「plan file unreadable」 — Task 1 — 新增的「不在磁碟上的 claim 不記任何一行」斷言先寫先失敗。
- build 站 fixture 的總覽可能比 design 站高（cards、route 列不同），加列後超過 512 — Task 2 — 新測試對 terminal 與 clear 兩種都先量 `tabs + sum`，超過時訊息印出每塊高度。
- 插入的進度列若帶 `hits`，會多出一層 Client，打破 `tests/pane-svg.test.js:519` 的 layer 清單 — Task 2 — `stepsSvg` 回的 part 不帶 `hits`、不帶 `cells`，像 `rule-task`（`hooks/pane-svg.ts:1300`）一樣；跑 `tests/pane-svg.test.js` 確認。
- 多組建置的 tasks 分頁已有 `groupsBlock` 的文字長條（`hooks/pane-status.ts:837-840`），再畫 SVG 會同一件事畫兩次 — Task 2 — 分頁只在單一計畫時畫，測試斷言多組時分頁沒有 `build-progress`。

## Task 1: planOf 不要求 ledger

**Files:**
- Modify: `hooks/pane.ts:333-364` — `planOf` 與它的註解；上方加檔內私有 `planName`
- Read: `hooks/pane-status.ts` — `ledgerDoneIds`（:437）、`planTasks`（:451）、`PlanInfo`（:297），不改
- Read: `tests/pane.test.js` — :447-471 有 ledger 的計畫那條要照過，不改
- Test: `tests/pane-multi-group.test.js`

**Interfaces:**
- Consumes: none
- Produces: `planOf($: EngineInterface, root: string, entry: Entry, cache: Cache, logged: Logged): Promise<PlanInfo | null>` — 簽名不變；沒有 ledger 但 claim 是磁碟上帶日期的 plan 檔時回 `{ name, done: [], tasks }`

**Flows:** none
**Components:** none
**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code.

1. Write the failing test. In `tests/pane-multi-group.test.js`, after the test `'groupsOf and planOf each log their own failure once across ticks, not overwriting one another'` (ends at :138), add:

```js
test('planOf (design §5) lists a claimed plan file before it has a ledger, every task open; a spec or an index alone lists none', async () => {
    const { planOf } = await load();
    const PLAN = `${DIR}/${STEM}-solo.md`;
    const SPEC = `${DIR}/${STEM}-design.md`;
    const files = { [`${ROOT}/${PLAN}`]: plan('one', 'two', 'three'), [`${ROOT}/${SPEC}`]: '# Spec\n\n## 1. what\n', [`${ROOT}/${INDEX}`]: INDEX_TEXT };
    const got = await planOf(fake(files), ROOT, { claims: ['a.js', PLAN] }, new Map(), logged());
    assert.deepEqual(got && [got.name, got.done, got.tasks.map((t) => t.n)], [`${STEM}-solo`, [], [1, 2, 3]]);
    // The design station: only the spec and the index claimed, no plan file — no steps.
    assert.equal(await planOf(fake(files), ROOT, { claims: [SPEC, INDEX] }, new Map(), logged()), null);
    // A spec claimed after the plan is passed over for the plan.
    const later = await planOf(fake(files), ROOT, { claims: [PLAN, SPEC] }, new Map(), logged());
    assert.equal(later && later.name, `${STEM}-solo`);
    // A claimed plan not on disk yet is no plan, and logs nothing.
    const lines = [];
    const $ = fake({});
    $.ui.log = (text) => lines.push(text);
    assert.equal(await planOf($, ROOT, { claims: [PLAN] }, new Map(), logged()), null);
    assert.deepEqual(lines, []);
});

test('planOf takes done from the plan\'s own ledger once it has one; another plan\'s ledger leaves every task open', async () => {
    const { planOf } = await load();
    const PLAN = `${DIR}/${STEM}-solo.md`;
    const LEDGER = `${ROOT}/.fankeel/build/${STEM}-solo/progress.md`;
    const files = { [`${ROOT}/${PLAN}`]: plan('one', 'two', 'three'), [LEDGER]: HEAD + PLAN + '\nTask 2: complete — two\n' };
    const own = await planOf(fake(files), ROOT, { claims: [PLAN] }, new Map(), logged());
    assert.deepEqual(own.done, [2]);
    files[LEDGER] = HEAD + 'docs/plans/other.md\nTask 2: complete — two\n';
    const other = await planOf(fake(files), ROOT, { claims: [PLAN] }, new Map(), logged());
    assert.deepEqual([other.done, other.tasks.length], [[], 3]);
});
```

2. Run it and watch it fail:

```
node --test tests/pane-multi-group.test.js
```

The first new test fails on `got` being `null` (pane.ts:343 skips a claim with no `progress.md`); the second fails on `other` being `null`.

3. Write the minimal implementation. In `hooks/pane.ts`, replace the comment and body of `planOf` (:333-364) with:

```ts
// A claim that names a plan file by its basename: dated, and no spec, index or plan notes (skills/fankeel-plan, "Where it goes").
const planName = (name: string): boolean => /^\d{4}-\d{2}-\d{2}-/.test(name) && !/-(design|index|notes)$/.test(name)

// The newest plan this task claimed: one with a build ledger of its own — the ledger is where lib/ledger.js
// ledgerPath puts it, and ledgerDoneIds refuses one whose first line names another plan — or, design §5, a dated
// plan file on disk with no ledger of its own yet, every task open. The tasks are the plan's own headings; a claim
// whose file has none (a spec, an index) is passed over for an older one.
export async function planOf($: EngineInterface, root: string, entry: Entry, cache: Cache, logged: Logged): Promise<PlanInfo | null> {
  const claims = Array.isArray(entry.claims) ? entry.claims : []
  for (let i = claims.length - 1; i >= 0; i--) {
    const claim = claims[i]
    if (typeof claim !== 'string' || !claim.endsWith('.md')) continue
    const name = claim.slice(Math.max(claim.lastIndexOf('/'), claim.lastIndexOf('\\')) + 1, -3)
    const file = `${root}/.fankeel/build/${name}/progress.md`
    const own = (await $.fs.exists(file)) ? ledgerDoneIds(String(await $.fs.read(file)), claim) : null
    const planFile = `${root}/${claim}`
    if (own === null && !(planName(name) && (await $.fs.exists(planFile)))) continue
    let tasks: PlanTask[] = []
    try {
      const stat = await $.fs.stat(planFile)
      const stamp = `${stat.mtimeMs}:${stat.size}`
      let hit = cache.get(planFile)
      if (!hit || hit.stamp !== stamp) {
        hit = { stamp, value: planTasks(String(await $.fs.read(planFile))) }
        cache.set(planFile, hit)
      }
      tasks = hit.value as PlanTask[]
    } catch (err) {
      logOnce($, logged, 'plan', `fankeel pane: plan file unreadable, ${String(err)}`)
    }
    if (tasks.length > 0) return { name, done: own ?? [], tasks }
    // A plan with a ledger of its own decides, as before: no tasks read is no plan.
    if (own !== null) return null
  }
  return null
}
```

4. Run it and watch it pass, with the two suites that read `planOf` through the whole Pane:

```
node --test tests/pane-multi-group.test.js tests/pane.test.js
```

5. Commit:

```
git add hooks/pane.ts tests/pane-multi-group.test.js
git commit -m "feat(pane): planOf lists a claimed plan before its ledger exists"
```

## Task 2: SVG build 進度列——總覽（非倒數）與 tasks 分頁

**Files:**
- Modify: `hooks/pane-svg.ts` — 檔內私有 `stepsOf`、`stepsSvg`（放在 `linesSvg` 之後，:1053）；`paneParts` 的區塊迴圈加 tasks 分頁分支（:1464 之前）、迴圈後在 `jump-task` 之後插總覽列（:1467 之前）
- Read: `hooks/pane-status.ts` — `askState`（:257-263）、`DONE`（:577）、`PlanInfo`（:297）、`groupsBlock` 的文字長條（:837-840）、`tasksBlock` 的標題列（:815），不改
- Read: `hooks/pane-bar.ts` — `DIM`（:38），不改
- Read: `docs/90-agent/judgements/2026-11-27-pane-build-progress-2.md` — 各塊高度（:105-113）
- Test: `tests/pane-v3-overview.test.js`

**Interfaces:**
- Consumes: `StatusInput.plan: PlanInfo | null`，`PlanInfo = { name: string; done: number[]; tasks: PlanTask[] }`（`hooks/pane-status.ts:297`，現有形狀，不等 Task 1）；`StatusInput.groups`、`StatusInput.total: GroupTotal`（`hooks/pane.ts:370-372`，現有）
- Produces: `paneParts` 的輸出多一個 part `{ source: string, alt: string, id: 'build-progress' }`，`source` 是 328×16 的 `<svg … data-row="build-progress">`，沒有 `hits`

**Flows:** none
**Components:** none
**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code.

1. Write the failing test. In `tests/pane-v3-overview.test.js`, after the test `'paneParts v3: the parts run the meters, the cards, the rings, then the foot …'` (ends at :264) and before the comment `// The pages .fankeel/render.json shoots …` (:265), add:

```js
// design §4–§5: the same three frames at build, the lone plan 12 of 34 done (its ledger's), for the steps row.
const BUILD_ENTRY = Object.assign({}, entry, {
    stage: 'build',
    clock: { survey: [NOW - 173 * M, NOW - 161 * M], design: [NOW - 161 * M, NOW - 120 * M], plan: [NOW - 120 * M, NOW - 90 * M], build: [NOW - 90 * M, null] },
});
const STEPS = { name: '2026-11-28-demo', done: Array.from({ length: 12 }, (_, i) => i + 1), tasks: Array.from({ length: 34 }, (_, i) => ({ n: i + 1, name: 'task ' + (i + 1), user: false, dispatch: 'sonnet' })) };
const BUILD = {
    count: frame({ entry: BUILD_ENTRY, plan: STEPS, gateAt: PENDING.at, pending: PENDING, agents: DONE }),
    terminal: frame({ entry: BUILD_ENTRY, plan: STEPS, gateAt: NOW - 16 * M, pending: null, agents: DONE }),
    clear: frame({ entry: BUILD_ENTRY, plan: STEPS, pending: null, agents: [...RUNNING, ...DONE] }),
};
const stepsRow = (ps) => ps.find((p) => p.id === 'build-progress');

test('paneParts v3 (design §4): at build, waiting or clear, a 16px steps row under the task block, inside 512; counting down, none', async () => {
    const { tabsSvg, tabCounts } = await load('pane-svg');
    for (const name of ['terminal', 'clear']) {
        const ps = await draw(BUILD[name]);
        const row = stepsRow(ps);
        assert.ok(row, `${name}: ${ps.map((p) => p.id ?? 'rows').join(',')}`);
        assert.match(row.source, /data-row="build-progress"/);
        assert.equal(heightOf(row), 16);
        assert.equal(ps[ps.indexOf(row) - 1].id, 'jump-task');
        assert.equal(row.hits, undefined);
        assert.deepEqual(words(row.source), ['build', '12', '/ 34 步']);
        // The approved row: a DIM well 168 wide at 52, its done part DONE (12/34 of the 166 inside), k bold at 228.
        assert.match(row.source, /<rect x="52" y="3" width="168" height="10" rx="2" fill="#585858"\/>/);
        assert.match(row.source, /<rect x="53" y="4" width="58\.6" height="8" rx="1\.5" fill="#87af5f"\/>/);
        assert.match(row.source, /<text x="228" y="12" fill="#e4e4e4" font-weight="700">12<\/text>/);
        assert.match(row.source, /<text x="246" y="12" fill="#8a8a8a">\/ 34 步<\/text>/);
        const tabs = tabsSvg('overview', 41, 'zh', undefined, tabCounts(BUILD[name])).rows * 16;
        const sum = ps.reduce((n, p) => n + heightOf(p), 0);
        assert.ok(tabs + sum <= 512, `${name}: tabs ${tabs} + parts ${sum} > 512 — ${ps.map((p) => `${p.id ?? 'rows'}:${heightOf(p)}`).join(' ')}`);
    }
    assert.equal(stepsRow(await draw(BUILD.count)), undefined, 'counting down draws no steps row');
    assert.equal(stepsRow(await draw(Object.assign({}, BUILD.clear, { entry }))), undefined, 'not at build');
    // No ledger yet: the plan's tasks, none done, and no DONE part in the well.
    const fresh = stepsRow(await draw(Object.assign({}, BUILD.clear, { plan: Object.assign({}, STEPS, { done: [] }) })));
    assert.deepEqual(words(fresh.source), ['build', '0', '/ 34 步']);
    assert.doesNotMatch(fresh.source, /fill="#87af5f"/);
});

test('paneParts (design §5): the tasks tab draws the same steps row right under ▾ 計畫步驟 k/n, with the same k/n', async () => {
    const input = Object.assign({}, BUILD.clear, { tab: 'tasks' });
    const ps = await draw(input);
    const head = ps.findIndex((p) => p.id === 'fold-tasks');
    assert.ok(head >= 0, ps.map((p) => p.id ?? 'rows').join(','));
    assert.match(ps[head].alt, /計畫步驟 12\/34/);
    assert.equal(ps[head + 1].id, 'build-progress');
    assert.deepEqual(words(ps[head + 1].source), ['build', '12', '/ 34 步']);
    // The task rows stay rows under it (over six: 完成 12, the next three, 還有 n 個).
    assert.ok('rows' in ps[head + 2]);
    // The overview's row says the same.
    assert.deepEqual(words(stepsRow(await draw(BUILD.clear)).source), words(ps[head + 1].source));
    // Folded: the head alone.
    assert.equal(stepsRow(await draw(Object.assign({}, input, { folded: { tasks: true } }))), undefined);
    // A group build keeps groupsBlock's text bar in the tab, and the overview counts the groups' whole.
    const g = (label, done, total) => ({ name: 'x-' + label, label, done, total, at: null, end: null, tokens: null, usd: null });
    const many = Object.assign({}, input, { groups: [g('a', 2, 3), g('b', 0, 3)], total: { done: 2, total: 6, ms: null, tokens: null, usd: null } });
    assert.equal(stepsRow(await draw(many)), undefined);
    assert.deepEqual(words(stepsRow(await draw(Object.assign({}, many, { tab: 'overview' }))).source), ['build', '2', '/ 6 步']);
});
```

2. Run it and watch it fail:

```
node --test tests/pane-v3-overview.test.js
```

Both new tests fail on `stepsRow(...)` being `undefined`; the rest of the file still passes.

3. Write the minimal implementation, three edits.

In `hooks/pane-svg.ts`, right after `linesSvg` (its closing `}` at :1053), add:

```ts
// design §4–§5 (docs/90-agent/judgements/2026-11-27-pane-build-progress-2.md; the SVG row the user approved in
// .fankeel/build/pane-build-progress/compare-svg.html): the build's steps, done of all. A group build counts its
// whole (input.total), as tabCounts does; a lone plan its own tasks, done from its ledger (none yet: 0). Null with no steps.
function stepsOf(input: StatusInput): { done: number; total: number } | null {
  const total = input.total ?? null
  if ((input.groups ?? []).length >= 2 && total) return total.total > 0 ? { done: total.done, total: total.total } : null
  const plan = input.plan
  if (!plan || !plan.tasks.length) return null
  return { done: plan.done.filter((n) => plan.tasks.some((t) => t.n === n)).length, total: plan.tasks.length }
}

// The steps as one 16px row: `build` at 10, a DIM well 168 wide at 52 filled DONE, k bold at 228, then `/ n 步`.
// No hits: it opens nothing, like rule-task.
function stepsSvg(s: { done: number; total: number }, cols: number, lang?: Lang): Part {
  const label = say(lang, 'status.build')
  const k = String(s.done)
  const tail = lang === 'en' ? `/ ${s.total}` : `/ ${s.total} 步`
  let b = text(10, 12, label)
  b += well(52, -3, 168, s.done / s.total, DONE)
  b += text(228, 12, k, { fill: LIT, bold: true })
  b += text(r1(228 + px(k) + 3.6), 12, tail)
  return { source: svgDoc(paneW(cols), ROW_PX, b, ' data-row="build-progress"'), alt: `${label} ${k} ${tail}`, id: 'build-progress' }
}
```

In `hooks/pane-svg.ts`, in `paneParts`'s block loop, replace the last two branches:

```ts
    } else if (name === 'foot') foot(rest)
    else keep(rest)
```

with, in `hooks/pane-svg.ts`:

```ts
    } else if (name === 'tasks' && client && input.tab !== 'overview' && rest !== body && rest.length && top.segs[1]?.fold === 'tasks' && !((input.groups ?? []).length >= 2 && input.total)) {
      // design §5: right under a lone plan's ▾ 計畫步驟 k/n head, the steps row; the task rows stay rows. A group
      // build's head already has groupsBlock's text bar under it, so it gets none.
      const s = stepsOf(input)
      if (s) parts.push(stepsSvg(s, cols, lang))
      keep(rest)
    } else if (name === 'foot') foot(rest)
    else keep(rest)
```

In `hooks/pane-svg.ts`, at the end of `paneParts`, replace:

```ts
  return parts
}
```

(the one closing `paneParts`, :1467-1468) with, in `hooks/pane-svg.ts`:

```ts
  // design §4: the v3 overview at build draws the steps row under the task block while no question counts down —
  // waiting and clear are 464px, 480 with it; counting down is 512 already (tests/pane-v3-overview.test.js:221).
  if (v3 && st && st.kind !== 'count' && entry && entry.stage === 'build') {
    const s = stepsOf(input)
    const at = parts.findIndex((p) => 'id' in p && p.id === 'jump-task')
    if (s && at >= 0) parts.splice(at + 1, 0, stepsSvg(s, cols, lang))
  }
  return parts
}
```

4. Run it and watch it pass, with the suites that read `paneParts`'s part list:

```
node --test tests/pane-v3-overview.test.js tests/pane-svg.test.js tests/pane-svg-groups.test.js
```

5. Commit:

```
git add hooks/pane-svg.ts tests/pane-v3-overview.test.js
git commit -m "feat(pane): SVG build steps row on the overview and the tasks tab"
```

## Coverage

| promise | task |
|---|---|
| 總覽在 build 站、且 `askState`（`hooks/pane-status.ts:257-263`）不是 `count` 時，多畫一列 16px 的 SVG 進度列（`data-row="build-progress"`）：`build` 標籤、`well()`（`hooks/pane-svg.ts:104`）底槽 `DIM`、完成段 `DONE`、`k / n 步`；倒數中不畫。 | Task 2 |
| 總覽高度仍守 `tests/pane-v3-overview.test.js:221` 的 `tabs + sum <= 512`；判決實測等待與空閒是 464，加 16 是 480。 | Task 2 |
| 步數來源：有 ledger 用 ledger 的完成數；沒有 ledger 但有 plan 時用 plan 的任務數、完成 0。 | Task 1（`planOf` 回 `done: []`）、Task 2（`stepsOf`） |
| `hooks/pane.ts:336-345` 的 `planOf` 不再要求 ledger：plan 檔存在就列步驟，完成數從 ledger 來，沒有 ledger 時全部未完成。 | Task 1 |
| `planOf` 也供 lone-plan 與 group 判斷（`hooks/pane.ts:493`、`:1182`）；這兩處的現有測試照過，沒有 plan 檔的 design 站仍不列步驟。 | Task 1（步驟 4 跑 `tests/pane.test.js`、`tests/pane-multi-group.test.js`；spec／index 只有時回 null 的斷言） |
| 標題 `▾ 計畫步驟 k/n`（`hooks/pane-status.ts:815`）正下方加同款 SVG 進度列；超過六步照現有摺法。 | Task 2 |
| design.md proves it done：`tests/pane-v3-overview.test.js`：build 站、ledger 12/34、非倒數時總覽含 `data-row="build-progress"` 且仍 `tabs + sum <= 512`；倒數時不含；同一 fixture 的 tasks 分頁標題 `k/n` 與進度列的 `12 / 34` 相同。 | Task 2 |
| design.md proves it done：tasks 分頁測試：plan 站、有 plan 檔、沒有 ledger 時列出全部步驟，完成 0；沒有 plan 檔的 design 站不列。 | Task 1（寫在 `tests/pane-multi-group.test.js`，見 notes） |
