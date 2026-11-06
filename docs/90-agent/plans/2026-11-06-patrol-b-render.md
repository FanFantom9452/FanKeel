---
status: design-intent
last_verified: 2026-11-06
---

# 渲染審查升級（group B）Implementation Plan

**Goal:** 改過畫面的 stage 一定有渲染審查結論（沒有任何 ruling 能放行），渲染本身可靠（找得到瀏覽器、每格走 CDP、載入失敗與動態內容有定論），審查多出無障礙、壓力、狀態覆蓋與品質四種判定，並補上手機頁三個狀態的實頁截圖。
**Architecture:** 總規格 `render-gate` 的條目本文已定方向（拿掉 skip、三態偵測、raw CDP、每格走 CDP、固定時鐘與關動畫、`fankeel-render-reviewer` 看截圖審品質），本計畫照它做，不另提設計。條目留給 plan 站的三個岔路，照 `docs/90-agent/judgements/2026-11-04-od-design-checks.md` 的裁決走：壓力測試在頁內改 DOM 文字節點（render-4）；「有資料」＝帶 `data-rows` 或 `data-long` 的 `data-block`，mockup 畫 `data-state` 三變體、實作端走 `render.json` 的 `states` 固定網址而不走 act（design-8）；無障礙新開 `lib/probes/a11y.js`（render-3）。使用者 11-04 的改判（品質審查由 `fankeel-render-reviewer` 看截圖、不新增 agent）蓋過判決裡「加 `fankeel-reviewer` 的 Design lens」那一句，照條目走。`scripts/render.js` 只在 Task 5、6 動，之後每個檢查都是 `lib/probes/` 下自己的檔，由 render.js 自動載入。
**Tech Stack:** Node `>=22.13`（`package.json` engines）、零依賴（`package.json` 沒有 `dependencies`）、raw Chrome DevTools Protocol 走 Node 內建 `WebSocket` 與 `fetch`、測試用 `node --test`。
**Spec:** [../records/task-20261106T132155/survey.md](../records/task-20261106T132155/survey.md)

## Global Constraints

- 本 repo 沒有 `CLAUDE.md`，慣例在 `CONTRIBUTING.md`：`lib/*.js` 是純函式，`lib/` 不得 require `scripts/` 或 `hooks/`；每個匯出的名字都要有 importer（`tests/source.test.js`）；新檔要先 `git add` 才看得到。
- 零依賴：`package.json` 沒有 `dependencies`，不得新增（`scripts/render.js` 檔頭「Zero dependencies」）。Playwright 不當必要依賴。
- 縮排跟著所在檔：`scripts/render.js`、`lib/layout.js`、`lib/shots.js` 與 `tests/render-*.test.js` 用 4 個空格，`tests/ledger.test.js` 用 2 個空格。
- 規則文字（skills、agents）是每輪注入的成本：只改必要的句子，偏好由程式保證（`docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md` 的 pick）。
- 要開瀏覽器的測試標題帶 `@slow`，並寫成 `{ skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }`（`tests/render-layout.test.js:52` 的形式）；`suite.js --fast` 會略過 `@slow`。跑全套前把 `FANKEEL_BROWSER` 設成 chrome.exe 的完整路徑並帶 `--session`。
- 渲染審查回傳通過的條件現值：第一個非空行為 `disposition: ship`（`lib/ledger.js:119`，`renderShips`）；本計畫 Task 11 之後還要有一行 `quality: ship`。
- 佈局容差 `SLACK = 1`（`lib/layout.js:49`）；`index.json` 每格欄位 `role page url png html ok [error] [viewport] [theme] [layout] width height`。
- 無障礙門檻（判決 ②）：點擊目標 44×44、間距 8；對比 4.5:1（大字 3:1）；重排在寬 320；`prefers-reduced-motion` 超過 200ms 的動畫要有對應規則。
- 壓力值（`render-4` 條目）：名稱 60 字、數字 `9,999,999`、文字 2.5 倍、根字級 `20px`。
- 載入失敗流程（`render-gate` §4）：輪詢網址到 2xx/3xx/400–403，預設 60 秒；不用 networkidle；失敗重試一次。
- 計畫檔限制：`READ_CAP` 1500 行、每個 task 的 `Modify:` 至多 `FILE_CAP` 3 個（`lib/plantasks.js`）。
- 歷史紀錄與 `docs/90-agent/99-archive` 不動（`render-gate` §1）。
- 發版（`scripts/version.js`，功能升 minor）是 land 的事，本計畫的 task 不改版號。

## Risks

- 三態偵測讓「render.json 存在、檔案落在 `src` 之外」的變更也要審，既有測試用 `lib/x.js` 當「不在任何 src」的樣本（`tests/task-render-gate.test.js` 的 CONF、`tests/ledger.test.js` 的 `RENDER_JSON`）會變紅 — Task 4 — 先跑這兩個檔，把樣本的 render.json 補 `untraced: ["lib/**"]`，再動別的。
- 條目 §2 說「判不出就審」；沒有 `.fankeel/render.json` 的專案現行契約是「從不檢查」（`lib/shots.js` 檔頭、`scripts/ledger.js` renderRefusal 註解），本計畫維持該契約，偵測只在找得到 render.json 時生效，比條目字面窄 — Task 4 — 測試要斷言「沒有 render.json 時 `.js` 變更不被拒」。
- 條目 §2 的證據規則是研究者推論、沒有來源（條目自己標 unverified）；`maybe` 一律照審，所以誤判率只影響噪音不影響放行 — Task 4 — 最後一步在 FanKeel 的 `scripts/` 實測並把數字交給 verify 紀錄。
- 判決把「硬停」寫成：登入角色改吃 `profiles/<role>`，若 `render.js login` 的視窗還開著會鎖住 profile — Task 6 — 該格以 `unmeasured:` 開頭的 error 收尾、不擋其他格，測試斷言該字樣。
- 固定時鐘會讓依賴真實時間的頁面顯示固定時間 — Task 6 — 條目要求如此（「goto 前注入固定時鐘」）；要看真實時間的元素用 `data-render-mask` 遮掉。
- 兩幀相同可能永遠不成立（即時圖表）— Task 6 — 逾時就繼續拍，在 index.json 記 `settled: false`，不判失敗。
- hover 態的對比需要 `CSS.forcePseudoState`，本計畫只量預設與聚焦態 — Task 8 — 在 `lib/probes/a11y.js` 檔頭寫明，index.json 的 `a11y.measured` 只列真的量過的項目。
- 條目 design-8 的 `dead-control`、`sample-data-thin` 是「可加」，本計畫不做 — Task 10 — Coverage 以 struck 記。
- 判決曾排 `scripts/design-lint.js` 的 `state-missing`；該檔屬 group I，本計畫改在 `--states` 探針查缺 — Task 10 — 不碰 `design-lint.js`。
- design-7 完成條件的「故意違反兩條規則的 fixture 被判成 polish 並點名」要真的跑 reviewer 才驗得到，單元測試只能驗文字與 fixture 的存在 — Task 12 — 該項在 verify 站由派出 reviewer 實跑，Task 12 的最後一步先印出 fixture 與預期規則 id。
- 本計畫要改的檔落在別組的 files 欄：`scripts/ledger.js`（group C，只動 renderRefusal 一段，不碰 brief 段）、`agents/fankeel-brain.md`（group C，只刪一句）、`scripts/task.js`（group F，只動 `renderRefusal` 一帶約第 920 行）— Task 1、3 — build 依 `ledger.js ready` 把兩邊的 task 排成先後；兩邊都動同檔時，後到的先看 `git diff` 再改。
- 手機頁 401 保留期間的測試若紅，代表 `assets/station/mobile.js`（group E）的 `answer()` 真的有缺口 — Task 13 — 不在本計畫修，回報給 group E 並把測試留成紅的證據。
- `tests/fixtures/mobile-station.js` 的詳情頁資料形狀（`phone.json`）要抄 `tests/station-mobile-compact-flow.test.js` 的 `M` 與 `reply` — Task 13 — 抄不出可用形狀就只拍三個畫面並在 verify 紀錄寫「詳情頁未拍」，不假裝全拍。

## Task 1: 渲染判定不再有 skip 出口（拒絕路徑）

**Files:**
- Modify: `lib/shots.js` — `verdictRefusal` 去掉第三個參數與「or skip」那句；`renderFileRefusal` 的訊息一次寫成最終版（兩行都要）
- Modify: `scripts/ledger.js:525-590` — `renderRefusal` 與 `SKIP_HOW` 去掉 skip 路徑
- Modify: `scripts/task.js:44-923` — 刪 `renderSkipped` 的 import，並去掉第 920 行一帶 stage 拒絕裡的 skip
- Test: `tests/shots.test.js`
- Test: `tests/task-render-gate.test.js`
- Test: `tests/ledger.test.js`

**Interfaces:**
- Consumes: none
- Produces: `verdictRefusal(reached, pass) → string | null`（兩個參數）；ledger 函式庫裡讀 skip ruling 的那個函式此時已無呼叫者，Task 2 刪它

**Dispatch:** implementer, sonnet — 三處刪除加改測試，程式碼已逐行寫在計畫裡。

1. 先寫失敗的測試。In `tests/shots.test.js`, replace the `verdictRefusal names the pages…` test with:

```js
test('verdictRefusal names the pages and only the paths that reach them, and offers no ruling', () => {
    assert.equal(verdictRefusal({ pages: [], hits: [] }, 'PASS'), null);
    const said = verdictRefusal({ pages: ['home'], hits: ['site/index.html'] }, 'PASS');
    assert.match(said, /home \(site\/index\.html\) and carries no render verdict/);
    assert.match(said, /PASS/);
    assert.doesNotMatch(said, /skipped/);
});
```

2. In `tests/task-render-gate.test.js`, change the line `assert.match(out, /Ruling: render skipped — <why>/);` to `assert.doesNotMatch(out, /render skipped/);`, and replace the `a note reading Ruling: render skipped…` test with:

```js
test('a note reading Ruling: render skipped — <why> no longer lets a page change through', () => {
    const dir = atBuild('build,verify', ['site/index.html']);
    run(dir, ['note', 'Ruling: render skipped — tuned live with the user', '--session', A]);
    const { out, code } = run(dir, ['stage', 'verify', '--session', A]);
    assert.equal(code, 1, out);
    assert.doesNotMatch(out, /render skipped/);
});
```

   In the same file, the `--render passes only a file whose first non-blank line is disposition: ship` test writes `ship.md` as `'\n\ndisposition: ship\n'`; make it `'\n\ndisposition: ship\nquality: ship\n'` (Task 11 starts requiring the second line). In `tests/shots.test.js` do the same for the `ship.md` written at `'\n  \ndisposition: ship\n'`.
3. In `tests/ledger.test.js` (2-space indent): delete the whole test `renderSkipped is the why of a skip ruling written since the last complete or fix line`; in the test whose title starts `complete refuses a range that changed a src page`, change `assert.match(out, /Ruling: render skipped — <why>/);` to `assert.doesNotMatch(out, /render skipped/);`; in every place the file writes a ship return (`'\ndisposition: ship\n'` and `'disposition: ship\n'`, grep `disposition: ship`) make it carry `quality: ship\n` on the next line, and in `renderShips reads the first non-blank line, and only disposition: ship passes` give the passing sample a `quality: ship` line too (`'\n  \ndisposition: ship\nquality: ship\nthe rest'`). In `tests/ledger.test.js`, replace `a skip ruling lets one task through, and the next task is refused despite it` with:

```js
test('a skip ruling no longer lets a page task through', () => {
  const { dir, base } = pageRepo();
  const one = commitAt(dir, 'site/index.html');
  inRepo(dir, 'ruling', 'render skipped', 'tuned live with the user', 'a broken page ships');
  const { out, code } = inRepo(dir, '--range', base + '..' + one, 'complete', '1', 'the page');
  assert.equal(code, 1, out);
  assert.doesNotMatch(out, /render skipped/);
});
```

   In `tests/ledger.test.js`, in the test `a src file with a non-ASCII name, or one renamed out of the glob, is refused`, replace the two lines `inRepo(dir, 'ruling', 'render skipped', …)` and `assert.equal(inRepo(dir, '--range', base + '..' + named, 'complete', '1', 'the page').code, 0);` with:

```js
  fs.writeFileSync(path.join(dir, 'ship.md'), '\ndisposition: ship\nquality: ship\n');
  assert.equal(inRepo(dir, '--range', base + '..' + named, '--render', 'ship.md', 'complete', '1', 'the page').code, 0);
```

   In `tests/ledger.test.js`, replace the test `complete with no --range, where a render.json page names its src, is refused until a skip ruling covers the task` with:

```js
test('complete with no --range, where a render.json page names its src, is refused; no ruling covers it', () => {
  const { dir } = pageRepo();
  const { out, code } = inRepo(dir, 'complete', '1', 'no range');
  assert.equal(code, 1, out);
  assert.match(out, /--range/);
  assert.match(out, /render check/);
  assert.equal(fs.existsSync(ledger.ledgerPath(dir, 'p.md')), false, 'nothing was recorded');
  inRepo(dir, 'ruling', 'render skipped', 'tuned live with the user', 'a broken page ships');
  assert.equal(inRepo(dir, 'complete', '1', 'no range').code, 1);
  const plain = pageRepo();
  fs.writeFileSync(path.join(plain.dir, '.fankeel', 'render.json'),
    JSON.stringify({ pages: [{ name: 'home', url: 'site/index.html' }], roles: [{ name: 'guest' }] }));
  assert.equal(inRepo(plain.dir, 'complete', '1', 'no range').code, 0);
  assert.equal(inRepo(pageRepo(false).dir, 'complete', '1', 'no range').code, 0);
});
```

   In `complete with no --range is refused when the plan sits under a project…` delete the last two lines (the `ledgerIn(… 'ruling' …)` and the `.code, 0` assertion).
4. Run `node --test tests/shots.test.js tests/task-render-gate.test.js tests/ledger.test.js` and watch the edited tests fail.
5. In `lib/shots.js`, replace `verdictRefusal` with:

```js
function verdictRefusal(reached, pass) {
    if (!reached.pages.length) return null;
    return 'fankeel — this change reaches ' + reached.pages.join(', ') + ' (' + reached.hits.join(', ') + ') and carries no render verdict.'
        + '\nPass ' + pass + ', the render reviewer\'s return, whose first line is `disposition: ship`. No ruling stands in for it.';
}
```

   fix its comment above (`pass` and `skip` become `pass` only), and in `renderFileRefusal` in `lib/shots.js` replace the refusal string with:

```js
        : '--render ' + file + ': its first line is not `disposition: ship`, or its `quality:` line is not `quality: ship`. What it found goes back to the implementer before this is recorded.';
```

6. In `scripts/ledger.js`, delete the line `const SKIP_HOW = …;` and rewrite the comment above `renderRefusal` to say a range that changed a `src` file with no `--render` is refused, with no ruling that covers it. Delete the block from `let contents = '';` through `if (ledger.owns(contents, opts.plan) && ledger.renderSkipped(contents) !== null) return null;`. Then in `scripts/ledger.js`, end `renderRefusal` with:

```js
    if (range === undefined) {
        return 'fankeel ledger — .fankeel/render.json names the files that draw its pages, and --range <base>..<head> is what lets the render check run.'
            + '\nComplete with --range <base>..<head> and --render <file>.';
    }
    return verdictRefusal(reached, '--render <file>');
```

7. In `scripts/task.js`, delete line 48 (`const { renderSkipped } = require('../lib/ledger.js');`). Then in `scripts/task.js`, replace the two lines at ~922–923 (the `opts.render !== undefined || renderSkipped(…)` guard and the `verdictRefusal(…)` return) with:

```js
    if (opts.render !== undefined) return null;
    return verdictRefusal(reached, '`stage ' + next + ' --render <file>`');
```

8. Run the three test files again and watch them pass; then `node --test tests/detail-tasks.test.js` (it only uses the ruling text as sample data and must stay green).
9. Commit `fix: no ruling lets a page change skip the render verdict`.

## Task 2: 刪掉 ledger 裡的 skip 讀取函式

**Files:**
- Modify: `lib/ledger.js:100-145` — 刪 `RENDER_SKIP`、`renderSkipped` 與其匯出
- Test: `tests/render-skip-gone.test.js`

**Interfaces:**
- Consumes: Task 1 已讓 `scripts/ledger.js`、`scripts/task.js` 不再呼叫 `renderSkipped`
- Produces: `lib/ledger.js` 不再匯出 `renderSkipped`；`lib/`、`scripts/`、`agents/`、`skills/` 的文字都不含 `render skipped`（Task 3 做完才成立）

**Dispatch:** implementer, sonnet — 刪除一個函式，守門測試一次寫兩件事。

1. Write `tests/render-skip-gone.test.js`:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ledger = require('../lib/ledger.js');

const root = path.join(__dirname, '..');

test('the ledger library has no render-skip reader left', () => {
    assert.equal(ledger.renderSkipped, undefined);
});

// render-gate §1: no ruling lets a page change past the render check.
test('nothing under lib, scripts, agents or skills names a render-skip ruling', () => {
    const hits = [];
    const walk = (dir) => {
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
            const p = path.join(dir, e.name);
            if (e.isDirectory()) walk(p);
            else if (/\.(js|md|json|ts)$/.test(e.name) && fs.readFileSync(p, 'utf8').includes('render skipped')) hits.push(path.relative(root, p));
        }
    };
    for (const d of ['lib', 'scripts', 'agents', 'skills']) walk(path.join(root, d));
    assert.deepEqual(hits, []);
});
```

2. Run `node --test tests/render-skip-gone.test.js`; both tests fail (the second keeps failing until Task 3).
3. In `lib/ledger.js`, delete the comment block and constants from `// The \`<why>\` of a \`Ruling: render skipped — <why>\`` down to the closing brace of `renderSkipped` (lines ~124–141), and remove `, renderSkipped` from `module.exports`. Check `COMPLETE` and `FIX_RANGE` are still used by another function in the file (`grep -n "COMPLETE\|FIX_RANGE" lib/ledger.js`); if only `renderSkipped` used one, delete that constant too.
4. Run `node --test tests/render-skip-gone.test.js tests/ledger.test.js tests/source.test.js`; the first test is green, the second still red until Task 3.
5. Commit `refactor: drop the render-skip reader`.

## Task 3: 三份規則文字去掉 skip，守門測試

**Files:**
- Modify: `skills/fankeel-build/SKILL.md` — 第 426–451 行與第 523–524 行
- Modify: `skills/fankeel-verify/SKILL.md` — 第 268–275 行
- Modify: `agents/fankeel-brain.md` — 第 240 行
- Test: `tests/skills.test.js`
- Test: `tests/render-json-repo.test.js`
- Test: `tests/render-skip-gone.test.js`

**Interfaces:**
- Consumes: Task 1、2 的行為（沒有 ruling 能放行）
- Produces: `grep -rn 'render skipped' lib scripts agents skills` 零筆

**Dispatch:** implementer, sonnet — 文字替換，新句子已寫在計畫裡，測試先紅後綠。

1. Write the failing guards. In `tests/skills.test.js`, replace the test `build and verify name --render and the per-task skip ruling…` (~line 1455) with:

```js
test('build and verify name --render, and neither names a skip ruling', () => {
  const build = read('fankeel-build').replace(/\s+/g, ' ');
  assert.match(build, /--render <file> complete <n>/);
  assert.match(build, /`task\.js stage <next> --session <id> --render <file>`/);
  assert.doesNotMatch(build, /render skipped/);
  assert.doesNotMatch(build, /recorded once at the top of the ledger/);
  const verify = read('fankeel-verify').replace(/\s+/g, ' ');
  assert.match(verify, /--render <file> fix/);
  assert.doesNotMatch(verify, /render skipped/);
});
```

   In `tests/render-json-repo.test.js`, replace the last test with:

```js
test('the three rule files say no render.json is not a reason to skip, and name no skip ruling', () => {
    for (const f of ['skills/fankeel-build/SKILL.md', 'skills/fankeel-verify/SKILL.md', 'agents/fankeel-brain.md']) {
        const t = fs.readFileSync(path.join(root, f), 'utf8');
        assert.ok(t.includes('is not a reason to skip the render reviewer'), f);
        assert.ok(!t.includes('render skipped'), f);
    }
});
```

2. Run `node --test tests/skills.test.js tests/render-json-repo.test.js`; both fail.
3. In `skills/fankeel-build/SKILL.md`: (a) in the paragraph that begins `the project has one — a page path otherwise.` delete the sentences `The user may also say, this session, to skip it (or to run it) for any page task; that is a ruling, not a stopper, and a skip is written for each page task it covers.` and, at the end of that paragraph, replace `Skipping needs a prior \`Ruling: render skipped — <why>\`, never a gate option such as "look manually" or "back to build".` with `It has no way past: not a ruling, and never a gate option such as "look manually" or "back to build".` Keep the sentence about the tuning-loop request, which says the render reviewer is skipped for that request — it is not a ruling. (b) In `**The render verdict is what lets a page task complete.**` delete `, or the ledger holds a \`Ruling: render skipped — <why>\` written since the last task's line: \`ledger.js --plan <file> ruling "render skipped" "<why>" "<cost if wrong>"\`.` and make the sentence end after `whose first line is \`disposition: ship\`` plus `.`; change `and \`--render\` alone does not clear it; only that skip ruling does.` to `and \`--render\` alone does not clear it.`; change `\`task.js stage <next> --session <id> --render <file>\`, or\n   \`task.js note "Ruling: render skipped — <why>" --session <id>\` first.` to `\`task.js stage <next> --session <id> --render <file>\`.` (c) Replace the step 7 tail `it is refused unless a \`Ruling: render skipped — <why>\` covers the task.` with `it is refused without \`--render <file>\`.`
4. In `skills/fankeel-verify/SKILL.md` (~lines 268–275): replace `Skipping needs a prior \`Ruling: render skipped — <why>\`, never a gate option such as "look manually" or "back to build".` with `It has no way past: not a ruling, and never a gate option such as "look manually" or "back to build".`, and change `without it, or a\n\`Ruling: render skipped — <why>\` written for that fix, the fix is refused.` to `without it the fix is refused.`
5. In `agents/fankeel-brain.md` line 240, replace `A stage that changed a page may not write its gate with neither a render verdict nor a skip ruling: no \`.fankeel/render.json\` is not a reason to skip the render reviewer (give it a page path); skipping needs a prior \`Ruling: render skipped — <why>\`, never a gate option such as "look manually" or "back to build".` with `A stage that changed a page may not write its gate without a render verdict: no \`.fankeel/render.json\` is not a reason to skip the render reviewer (give it a page path), and nothing else is — never a ruling, never a gate option such as "look manually" or "back to build".`
6. Run `node --test tests/skills.test.js tests/render-json-repo.test.js tests/agents.test.js tests/render-skip-gone.test.js`; green — the second test of `tests/render-skip-gone.test.js` (no file under `lib`, `scripts`, `agents`, `skills` names a render-skip ruling) is red since Task 2 and goes green here. Then `grep -rn "render skipped" lib scripts agents skills` must print nothing.
7. Commit `docs: the render reviewer has no skip ruling`.
8. `node F:/ymlab/fankeel-dist/scripts/todo.js done render-gate` is NOT run here; this task is part of render-gate, which closes in Task 12.

## Task 4: render.json 的新鍵與三態前端偵測

**Files:**
- Modify: `lib/uidetect.js` — 新檔：`kindOf`、`scriptRefs`、`readText`
- Modify: `lib/shots.js` — `parseTargets` 讀 `untraced`、`ready`、`act`、`states`；`cells` 展開 states；`pagesReached` 接偵測
- Modify: `.fankeel/render.json` — 加 `"untraced": ["scripts/**", "lib/**", "hooks/**"]`
- Test: `tests/uidetect.test.js`
- Test: `tests/render-json-keys.test.js`
- Test: `tests/task-render-gate.test.js`
- Test: `tests/ledger.test.js`

**Interfaces:**
- Consumes: `lib/act.js` 的 `parseSteps(text) → [{kind, …}]`（已存在）
- Produces: `kindOf(rel, text, { untraced, scriptRefs }) → 'ui' | 'maybe' | 'skip'`；`parseTargets(text)` 多回 `untraced: string[]`；`cells(targets, baseDir)` 的每格可帶 `ready: string`、`act: step[]`、`state: 'empty'|'loading'|'error'`（帶 `state` 的格子 `page` 名為 `<page>__<state>`）

**Dispatch:** implementer, sonnet — 規則與程式都在計畫裡，要小心的是先改既有測試樣本（見 Risks）。

1. 先讓既有樣本不被新規則誤傷。In `tests/task-render-gate.test.js`, change `CONF` to add `untraced: ['lib/**']`; in `tests/ledger.test.js`, add `"untraced": ["lib/**"]` to the `RENDER_JSON` constant. Run both; green still.
2. Write `tests/uidetect.test.js` (4-space indent), one fixture per class:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { kindOf } = require('../lib/uidetect.js');

test('explicit UI files are always reviewed', () => {
    for (const f of ['site/a.html', 'site/a.css', 'app/x.tsx', 'app/x.vue', 'img/logo.png', 'fonts/a.woff2']) assert.equal(kindOf(f, ''), 'ui', f);
});

test('declared non-UI is skipped: docs, tests, CI, untraced globs', () => {
    for (const f of ['docs/a.html', 'tests/x.test.js', '.github/workflows/a.yml', 'README.md', 'package.json']) assert.equal(kindOf(f, ''), 'skip', f);
    assert.equal(kindOf('scripts/a.js', 'document.title', { untraced: ['scripts/**'] }), 'skip');
});

test('an ambiguous .js/.ts is ui on evidence and maybe otherwise; both are reviewed', () => {
    assert.equal(kindOf('x/a.js', 'el.innerHTML = 1'), 'ui');
    assert.equal(kindOf('x/a.ts', 'import React from "react"'), 'ui');
    assert.equal(kindOf('x/a.js', 'x', { scriptRefs: new Set(['a.js']) }), 'ui');
    assert.equal(kindOf('x/a.js', 'module.exports = 1'), 'maybe');
});
```

3. Write `tests/render-json-keys.test.js`:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseTargets, cells } = require('../lib/shots.js');

const conf = (page, extra) => JSON.stringify(Object.assign({ pages: [Object.assign({ name: 'home', url: 'http://x/' }, page)], roles: [{ name: 'guest' }] }, extra));

test('untraced, ready, act and states are read; a bad one is refused naming the page', () => {
    const t = parseTargets(conf({ ready: '#app', act: [{ click: '#b' }], states: { empty: 'http://x/e', error: 'http://x/r' } }, { untraced: ['lib/**'] }));
    assert.deepEqual(t.untraced, ['lib/**']);
    const out = cells(t, '.');
    assert.equal(out[0].ready, '#app');
    assert.deepEqual(out[0].act, [{ kind: 'click', sel: '#b' }]);
    assert.deepEqual(out.map((c) => [c.page, c.state, c.url]), [['home', undefined, 'http://x/'], ['home__empty', 'empty', 'http://x/e'], ['home__error', 'error', 'http://x/r']]);
    assert.throws(() => parseTargets(conf({ states: { sad: 'http://x/' } })), /states/);
    assert.throws(() => parseTargets(conf({ ready: 5 })), /ready/);
    assert.throws(() => parseTargets(conf({}, { untraced: 'lib' })), /untraced/);
    assert.deepEqual(parseTargets(conf({})).untraced, []);
});
```

4. Run both new files; they fail (no module, no keys).
5. Create `lib/uidetect.js`:

```js
'use strict';
// render-gate §2: which changed files draw a screen. `ui` and `maybe` are both
// reviewed; `maybe` is an ambiguous .js/.ts with no evidence either way, kept
// apart so the false-positive rate on a real tree can be counted.
const fs = require('node:fs');
const path = require('node:path');

const UI_EXT = /\.(html?|css|scss|sass|less|jsx|tsx|vue|svelte|astro|ejs|hbs|njk|pug|liquid|png|jpe?g|gif|webp|svg|ico|avif|woff2?|ttf|otf)$/i;
const SCRIPT_EXT = /\.(m?[jt]s|c[jt]s)$/i;
const NON_UI = /(^|\/)(docs?|tests?|__tests__|spec|e2e|\.github|\.gitea|\.fankeel|node_modules)\/|\.(test|spec)\.[cm]?[jt]sx?$/i;
const EVIDENCE = [
    /\bdocument\s*\./, /\bwindow\s*\./, /\.innerHTML\b/, /\bcreateElement\s*\(/,
    /from\s+['"](?:react|preact|vue|svelte|solid-js|lit|@angular\/[\w-]+)['"]/,
    /require\(\s*['"](?:react|preact|vue|svelte|solid-js|lit)['"]\s*\)/,
];

function kindOf(rel, text, o) {
    const opts = o || {};
    const f = String(rel).replace(/\\/g, '/');
    if ((opts.untraced || []).some((g) => path.posix.matchesGlob(f, g)) || NON_UI.test(f)) return 'skip';
    if (UI_EXT.test(f)) return 'ui';
    if (!SCRIPT_EXT.test(f)) return 'skip';
    if ((opts.scriptRefs && opts.scriptRefs.has(path.posix.basename(f))) || EVIDENCE.some((re) => re.test(text || ''))) return 'ui';
    return 'maybe';
}

function readText(file) {
    try { return fs.readFileSync(file, 'utf8'); } catch (e) { return ''; }
}

// The file names `<script src>` points at, from the .html files in `dir` and its parent.
function scriptRefs(dir) {
    const refs = new Set();
    for (const d of [dir, path.dirname(dir)]) {
        let names;
        try { names = fs.readdirSync(d).filter((n) => /\.html?$/i.test(n)); } catch (e) { continue; }
        for (const n of names) {
            for (const m of readText(path.join(d, n)).matchAll(/<script\b[^>]*\ssrc=["']([^"']+)["']/gi)) refs.add(path.posix.basename(m[1].split(/[?#]/)[0]));
        }
    }
    return refs;
}

module.exports = { kindOf, readText, scriptRefs };
```

6. In `lib/shots.js`, `parseTargets`: after the `roles` loop is built, read the new keys. Inside the `conf.pages.forEach` callback, before `pages.set(p.name, p.url);`, add:

```js
        if (p.ready !== undefined && (typeof p.ready !== 'string' || !p.ready)) fail('pages[' + i + '] ("' + p.name + '") has a `ready` that is not a CSS selector string');
        if (p.act !== undefined && typeof p.act !== 'string' && !Array.isArray(p.act)) fail('pages[' + i + '] ("' + p.name + '") has an `act` that is neither a steps file path nor a steps array');
        if (p.states !== undefined) {
            const bad = !p.states || typeof p.states !== 'object' || Array.isArray(p.states)
                || Object.entries(p.states).some(([k, v]) => !STATES.includes(k) || typeof v !== 'string' || !v);
            if (bad) fail('pages[' + i + '] ("' + p.name + '") has a `states` that is not { empty|loading|error: url }');
        }
        if (p.ready !== undefined || p.act !== undefined || p.states !== undefined) extra.set(p.name, { ready: p.ready, act: p.act, states: p.states });
```

   declare `const STATES = ['empty', 'loading', 'error'];` beside `NAME`, `const extra = new Map();` beside `const look = new Map();`, validate `untraced` before the pages loop (`if (conf.untraced !== undefined && (!Array.isArray(conf.untraced) || conf.untraced.some((g) => typeof g !== 'string' || !g))) fail('`untraced` must be an array of non-empty glob strings');`), and return `{ pages, roles, src, look, extra, untraced: conf.untraced || [] }`.

7. In `lib/shots.js`, replace `cells` with:

```js
const { parseSteps } = require('./act.js');

function cells(targets, baseDir) {
    const out = [];
    const resolve = (u) => (/^https?:\/\//.test(u) ? u : path.resolve(baseDir, u));
    for (const role of targets.roles) {
        for (const page of role.pages) {
            const url = targets.pages.get(page);
            const x = targets.extra.get(page) || {};
            let act;
            if (x.act !== undefined) act = parseSteps(typeof x.act === 'string' ? fs.readFileSync(path.resolve(baseDir, x.act), 'utf8') : JSON.stringify(x.act));
            const base = Object.assign({ role: role.name, page, url: resolve(url) }, targets.look.get(page));
            if (x.ready) base.ready = x.ready;
            if (act) base.act = act;
            out.push(base);
            for (const [state, u] of Object.entries(x.states || {})) {
                out.push(Object.assign({}, base, { page: page + '__' + state, url: resolve(u), state }, { act: undefined }));
            }
        }
    }
    return out.map((c) => { if (c.act === undefined) delete c.act; return c; });
}
```

   (the `parseSteps` require goes with the other requires at the top of `lib/shots.js`.)

8. In `lib/shots.js`, `pagesReached`: add `const uidetect = require('./uidetect.js');` at the top and replace the per-file loop with:

```js
    for (const file of files) {
        const found = nearestTargets(path.dirname(path.resolve(file)), stop, cache);
        if (!found) continue;
        if (found.refusal) return { refusal: found.refusal };
        const rel = posix(path.relative(found.dir, path.resolve(file)));
        let detected = false;
        if (!pagesTouched(found.targets, [rel]).length) {
            const kind = uidetect.kindOf(rel, uidetect.readText(path.resolve(file)), { untraced: found.targets.untraced, scriptRefs: uidetect.scriptRefs(path.dirname(path.resolve(file))) });
            if (kind === 'skip') continue;
            detected = true;
        }
        if (!reached.has(found.dir)) reached.set(found.dir, { targets: found.targets, rels: [], detected: false });
        const got = reached.get(found.dir);
        got.rels.push(rel);
        if (detected) got.detected = true;
    }
    const many = reached.size > 1;
    const pages = [];
    const hits = [];
    for (const [dir, { targets, rels, detected }] of reached) {
        const at = posix(path.relative(stop, dir));
        for (const p of pagesTouched(targets, rels)) pages.push(many ? p + ' (' + (at || '.') + ')' : p);
        if (detected) pages.push(many ? '(detected UI) (' + (at || '.') + ')' : '(detected UI)');
        for (const r of rels) hits.push(many && at ? at + '/' + r : r);
    }
    return { pages, hits };
```

9. In `.fankeel/render.json`, add after the closing `]` of `"pages"` a sibling key (keep the file's existing one-line-per-page style):

```json
  "untraced": ["scripts/**", "lib/**", "hooks/**"],
```

   `src` globs listing `lib/station.js`, `scripts/station.js` and the other `lib/…` files keep winning because `pagesTouched` runs before `kindOf`.
10. Add three tests to `tests/render-json-keys.test.js` for `pagesReached` (use `tests/tmp.js`'s `tmp()` for a directory holding `.fankeel/render.json` with one page whose `src` is `["site/**"]` and `untraced: ["lib/**"]`): a changed `site/a.css` reaches `home`; a changed `other/b.js` (no evidence) reaches `(detected UI)`; a changed `lib/c.js` and a changed `notes.md` reach nothing; and a directory with no render.json returns `{ pages: [], hits: [] }` for a changed `x.js`.
11. Run `node --test tests/uidetect.test.js tests/render-json-keys.test.js tests/render-json-repo.test.js tests/shots.test.js tests/task-render-gate.test.js tests/ledger.test.js`; green.
12. Measure the false-positive rate for the verify record (render-gate §2, `unverified`). Run, from the repository root, and keep the printed line for the verify record:

```sh
node -e "const u=require('./lib/uidetect.js');const fs=require('fs');const c={ui:0,maybe:0,skip:0};for(const n of fs.readdirSync('scripts').filter(f=>f.endsWith('.js'))){c[u.kindOf('scripts/'+n,u.readText('scripts/'+n),{})]++}console.log('scripts/ with no untraced:',JSON.stringify(c))"
```

13. Commit `feat: render check reads the file kind, and render.json takes untraced, ready, act, states`.

## Task 5: 瀏覽器探索

**Files:**
- Modify: `lib/browser.js` — 新檔：`findBrowser({ env, platform, home })`、`NONE_FOUND`
- Modify: `scripts/render.js` — 刪掉自己的 `newestPlaywrightChromium`／`findBrowser`，改 require
- Test: `tests/render-browser.test.js`

**Interfaces:**
- Consumes: none
- Produces: `findBrowser(opts?) → string | null`（`opts = { env, platform, home }`，缺省取 process）；`NONE_FOUND: string`；`scripts/render.js` 仍匯出 `findBrowser`（無參數呼叫）

**Dispatch:** implementer, sonnet — 路徑清單與測試都在計畫裡。

1. Write `tests/render-browser.test.js` first:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { findBrowser, NONE_FOUND } = require('../lib/browser.js');
const tmp = require('./tmp.js');

const touch = (...p) => { const f = path.join(...p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, ''); return f; };
const NO = { FANKEEL_NO_FALLBACK: undefined };

test('CHROME_PATH and PUPPETEER_EXECUTABLE_PATH are tried, in that order, after FANKEEL_BROWSER', () => {
    const d = tmp('fankeel-browser-');
    const a = touch(d, 'a'); const b = touch(d, 'b');
    assert.equal(findBrowser({ env: { CHROME_PATH: a, PUPPETEER_EXECUTABLE_PATH: b }, platform: 'linux', home: d }), a);
    assert.equal(findBrowser({ env: { PUPPETEER_EXECUTABLE_PATH: b }, platform: 'linux', home: d }), b);
    assert.equal(findBrowser({ env: { FANKEEL_BROWSER: b, CHROME_PATH: a }, platform: 'linux', home: d }), b);
});

test('Windows: Chrome under LOCALAPPDATA, then the newest ms-playwright build', () => {
    const d = tmp('fankeel-browser-');
    const pw = touch(d, 'ms-playwright', 'chromium-1100', 'chrome-win', 'chrome.exe');
    const newer = touch(d, 'ms-playwright', 'chromium-1200', 'chrome-win', 'chrome.exe');
    assert.equal(findBrowser({ env: { LOCALAPPDATA: d }, platform: 'win32', home: d }), newer);
    fs.rmSync(path.dirname(path.dirname(newer)), { recursive: true });
    assert.equal(findBrowser({ env: { LOCALAPPDATA: d }, platform: 'win32', home: d }), pw);
    const own = touch(d, 'Google', 'Chrome', 'Application', 'chrome.exe');
    assert.equal(findBrowser({ env: { LOCALAPPDATA: d }, platform: 'win32', home: d }), own);
});

test('Linux: ~/.cache/ms-playwright and ~/.cache/puppeteer', () => {
    const d = tmp('fankeel-browser-');
    const pup = touch(d, '.cache', 'puppeteer', 'chrome', 'linux-131.0.1', 'chrome-linux64', 'chrome');
    assert.equal(findBrowser({ env: { PATH: '' }, platform: 'linux', home: d }), pup);
    const pw = touch(d, '.cache', 'ms-playwright', 'chromium-1100', 'chrome-linux', 'chrome');
    assert.equal(findBrowser({ env: { PATH: '' }, platform: 'linux', home: d }), pw);
});

test('macOS: ~/Library/Caches/ms-playwright and ~/.cache/puppeteer', () => {
    const d = tmp('fankeel-browser-');
    const pw = touch(d, 'Library', 'Caches', 'ms-playwright', 'chromium-1100', 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium');
    assert.equal(findBrowser({ env: {}, platform: 'darwin', home: d }), pw);
});

test('FANKEEL_NO_FALLBACK=1 turns every lookup off but FANKEEL_BROWSER', () => {
    const d = tmp('fankeel-browser-');
    const a = touch(d, 'a');
    assert.equal(findBrowser({ env: { FANKEEL_NO_FALLBACK: '1', CHROME_PATH: a }, platform: 'linux', home: d }), null);
});

test('with none found, the command names npx playwright install chromium and exits non-zero', () => {
    assert.match(NONE_FOUND, /npx playwright install chromium/);
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'render.js'), 'x.html'], { encoding: 'utf8', windowsHide: true, env: Object.assign({}, process.env, { FANKEEL_NO_FALLBACK: '1', FANKEEL_BROWSER: path.join(tmp('fankeel-browser-'), 'none') }) });
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /npx playwright install chromium/);
});
```

2. Run `node --test tests/render-browser.test.js`; fails (no module).
3. Create `lib/browser.js`:

```js
'use strict';
// render-gate §3: where a Chromium-family browser might be. raw CDP stays the
// driver, so nothing here installs anything; it only looks, and says what to
// run when it finds nothing.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const NONE_FOUND = 'render: no Chromium-family browser found (FANKEEL_BROWSER, CHROME_PATH, PUPPETEER_EXECUTABLE_PATH, Edge, Chrome, or a ms-playwright / puppeteer cache)\n'
    + 'render: to get one, run `npx playwright install chromium` — ask the user once before running it; the next run finds it and nothing is asked again\n';

const versionKey = (name) => (name.match(/\d+/g) || []).map(Number);
function newerFirst(a, b) {
    const x = versionKey(a);
    const y = versionKey(b);
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
        const d = (y[i] || 0) - (x[i] || 0);
        if (d) return d;
    }
    return 0;
}

// `dir`'s sub-directories matching `re`, newest first, each joined with every tail.
function builds(dir, re, tails) {
    let names;
    try {
        names = fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory() && re.test(d.name)).map((d) => d.name);
    } catch (e) {
        return [];
    }
    return names.sort(newerFirst).flatMap((n) => tails.map((t) => path.join(dir, n, ...t)));
}

function candidates({ env, platform, home }) {
    const out = [];
    if (env.FANKEEL_BROWSER) out.push(env.FANKEEL_BROWSER);
    if (env.FANKEEL_NO_FALLBACK === '1') return out;
    for (const k of ['CHROME_PATH', 'PUPPETEER_EXECUTABLE_PATH']) if (env[k]) out.push(env[k]);
    const puppeteer = path.join(home, '.cache', 'puppeteer', 'chrome');
    if (platform === 'win32') {
        const local = env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
        out.push('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
            path.join(local, 'Google', 'Chrome', 'Application', 'chrome.exe'));
        out.push(...builds(path.join(local, 'ms-playwright'), /^chromium-\d+$/, [['chrome-win', 'chrome.exe'], ['chrome-win64', 'chrome.exe']]));
        out.push(...builds(puppeteer, /^win(32|64)-/, [['chrome-win64', 'chrome.exe'], ['chrome-win32', 'chrome.exe']]));
    } else if (platform === 'darwin') {
        out.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium');
        out.push(...builds(path.join(home, 'Library', 'Caches', 'ms-playwright'), /^chromium-\d+$/, [['chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium']]));
        out.push(...builds(puppeteer, /^mac(_arm)?-/, [['chrome-mac-arm64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'], ['chrome-mac-x64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing']]));
    } else {
        for (const name of ['chromium', 'google-chrome']) {
            const found = spawnSync('which', [name], { encoding: 'utf8', env });
            if (found.status === 0 && found.stdout.trim()) out.push(found.stdout.trim());
        }
        out.push(...builds(path.join(home, '.cache', 'ms-playwright'), /^chromium-\d+$/, [['chrome-linux', 'chrome']]));
        out.push(...builds(puppeteer, /^linux-/, [['chrome-linux64', 'chrome']]));
    }
    return out;
}

function findBrowser(opts) {
    const o = Object.assign({ env: process.env, platform: process.platform, home: os.homedir() }, opts);
    for (const c of candidates(o)) if (fs.existsSync(c)) return c;
    return null;
}

module.exports = { findBrowser, NONE_FOUND };
```

4. In `scripts/render.js`: delete `newestPlaywrightChromium` and `findBrowser` (lines 62–108) and add after the other requires `const browserLookup = require('../lib/browser.js');` and `const findBrowser = () => browserLookup.findBrowser();`; change `needBrowser` to `process.stderr.write(browserLookup.NONE_FOUND);` before `process.exit(2)`; update the header comment about lookup (list `CHROME_PATH`, `PUPPETEER_EXECUTABLE_PATH`, the three OS caches). `module.exports` keeps `findBrowser`.
5. Run `node --test tests/render-browser.test.js tests/render-cli.test.js tests/render-act.test.js tests/render-look.test.js`; green (the cli test at line 127 still matches `no Chromium-family browser found`).
6. Commit `feat: render looks for a browser in more places and says what to install`.

## Task 6: 每格走 CDP：載入失敗流程、畫面穩定、探針框架

**Files:**
- Modify: `lib/pageload.js` — 新檔：`pollUp`、`collector`、`waitReady`、`failure`、`PAGE_EXPRESSION`
- Modify: `lib/stable.js` — 新檔：`INIT`（固定時鐘、關動畫與游標、遮罩）
- Modify: `scripts/render.js` — `connect` 加 `on`；`runAct` 接上述兩檔與探針；`runConfig` 每格走 `runAct`、重試一次、寫 evidence
- Test: `tests/render-pageload.test.js`
- Test: `tests/render-stable.test.js`
- Test: `tests/render-look.test.js`
- Test: `tests/render-cli.test.js`
- Test: `tests/render-layout.test.js`

**Interfaces:**
- Consumes: Task 4 的 `cells()` 輸出（`ready`、`act` 步驟陣列、`state`）；Task 5 的 `findBrowser`
- Produces: 探針約定（探針目錄下每個檔）— `module.exports = { key: string, flag: string, order?: number, run(cdp, ctx) → Promise<{ findings: string[] }> }`，`ctx = { stem, outDir, size: [w, h], layout }`；render.js 啟動時載入探針目錄的每個 .js，以 `--<flag>` 開啟，結果寫成 `<stem>.<key>.json` 並進 `index.json` 該格的 `row[key]`，`findings` 非空即審查的一條 fix；`runAct(…)` 回傳的陣列帶 `.evidence = { console: string[], pageerror: string[], http: string[], crash: boolean }`；`index.json` 每格多 `evidence`、`attempts`、`settled`；`pageload.failure(requestedUrl, page) → string | null`

**Dispatch:** implementer, opus — 重試語意、CDP 事件訂閱與「失敗要帶證據」要一起推理，而且會動 `runAct` 全體；sonnet 對這種跨事件的狀態處理常要兩輪。

1. Write the pure tests first, `tests/render-pageload.test.js`:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { pollUp, collector, failure, okStatus } = require('../lib/pageload.js');

test('2xx, 3xx and 400-403 count as up; 404 and 5xx do not', () => {
    for (const s of [200, 204, 301, 302, 400, 401, 403]) assert.equal(okStatus(s), true, String(s));
    for (const s of [404, 500, 503, 0]) assert.equal(okStatus(s), false, String(s));
});

test('pollUp waits through a 503 and succeeds on the 200, and gives up with the last reason', async () => {
    const seq = [503, 503, 200];
    const r = await pollUp('http://x/', { fetchFn: async () => ({ status: seq.shift() }), sleep: async () => {}, now: () => 0 });
    assert.deepEqual(r, { ok: true, status: 200 });
    let t = 0;
    const gone = await pollUp('http://x/', { fetchFn: async () => ({ status: 503 }), sleep: async () => { t += 1000; }, now: () => t, timeoutMs: 3000 });
    assert.equal(gone.ok, false);
    assert.match(gone.reason, /not up after 3 s: HTTP 503/);
});

test('a blank page and a redirect to a login page are failures; a page with text is not', () => {
    const page = (o) => Object.assign({ text: 5, media: 0, href: 'http://x/a' }, o);
    assert.equal(failure('http://x/a', page()), null);
    assert.match(failure('http://x/a', page({ text: 0 })), /blank page/);
    assert.equal(failure('http://x/a', page({ text: 0, media: 1 })), null);
    assert.match(failure('http://x/a', page({ href: 'http://x/login?next=/a' })), /redirected to a login page/);
    assert.equal(failure('http://x/login', page({ href: 'http://x/login' })), null);
});

test('the collector keeps console errors, page errors, HTTP >= 400 and a crash', () => {
    const c = collector();
    const subs = {};
    c.attach({ on: (m, fn) => { subs[m] = fn; } });
    subs['Runtime.consoleAPICalled']({ type: 'log', args: [{ value: 'fine' }] });
    subs['Runtime.consoleAPICalled']({ type: 'error', args: [{ value: 'boom' }] });
    subs['Runtime.exceptionThrown']({ exceptionDetails: { text: 'Uncaught', exception: { description: 'ReferenceError: x' } } });
    subs['Network.responseReceived']({ response: { status: 404, url: 'http://x/a.js' } });
    subs['Network.responseReceived']({ response: { status: 200, url: 'http://x/ok' } });
    subs['Inspector.targetCrashed']({});
    assert.deepEqual(c.ev, { console: ['boom'], pageerror: ['ReferenceError: x'], http: ['404 http://x/a.js'], crash: true });
});
```

2. Create `lib/pageload.js` (4-space indent):

```js
'use strict';
// render-gate §4: what a cell has to get through before its shot counts.
const crypto = require('node:crypto');

const okStatus = (s) => (s >= 200 && s < 400) || (s >= 400 && s <= 403);

// Poll `url` until it answers with an ok status or `timeoutMs` (60 s) passes.
async function pollUp(url, o) {
    const { fetchFn = fetch, sleep, now = Date.now, timeoutMs = 60000, intervalMs = 1000 } = o;
    const until = now() + timeoutMs;
    let last = 'no answer';
    for (;;) {
        try {
            const r = await fetchFn(url, { redirect: 'manual' });
            if (okStatus(r.status)) return { ok: true, status: r.status };
            last = 'HTTP ' + r.status;
        } catch (e) {
            last = (e.cause && e.cause.code) || e.message;
        }
        if (now() >= until) return { ok: false, reason: 'not up after ' + timeoutMs / 1000 + ' s: ' + last };
        await sleep(intervalMs);
    }
}

// Console errors, page errors, HTTP >= 400 and a crash, kept as the cell's evidence.
function collector() {
    const ev = { console: [], pageerror: [], http: [], crash: false };
    const text = (a) => (a.value !== undefined ? String(a.value) : a.description || '');
    return {
        ev,
        attach(cdp) {
            cdp.on('Runtime.consoleAPICalled', (p) => { if (p.type === 'error') ev.console.push((p.args || []).map(text).join(' ')); });
            cdp.on('Runtime.exceptionThrown', (p) => { const d = p.exceptionDetails || {}; ev.pageerror.push((d.exception && d.exception.description) || d.text || 'exception'); });
            cdp.on('Network.responseReceived', (p) => { if (p.response && p.response.status >= 400) ev.http.push(p.response.status + ' ' + p.response.url); });
            cdp.on('Inspector.targetCrashed', () => { ev.crash = true; });
        },
    };
}

// Runs in the page.
const PAGE_EXPRESSION = '(() => ({ text: ((document.body && document.body.innerText) || "").trim().length,'
    + ' media: document.querySelectorAll("img,canvas,svg,video,iframe").length, href: location.href }))()';

const LOGIN = /(^|\/)(log-?in|sign-?in|auth|sso|oauth)(\/|$|\.)/i;
function failure(requested, page) {
    if (page.text === 0 && page.media === 0) return 'blank page: no text and no image, canvas, svg or frame';
    const at = (u) => { try { return new URL(u).pathname; } catch (e) { return ''; } };
    if (LOGIN.test(at(page.href)) && !LOGIN.test(at(requested))) return 'redirected to a login page: ' + page.href;
    return null;
}

// Fonts loaded, then two screenshots in a row that are the same bytes; no networkidle.
// With a `ready` selector, wait for that instead. Never throws for "not settled".
async function waitReady(cdp, selector, o) {
    const { sleep, timeoutMs = 15000 } = o;
    if (selector) {
        const until = Date.now() + timeoutMs;
        for (;;) {
            const r = await cdp.send('Runtime.evaluate', { expression: '!!document.querySelector(' + JSON.stringify(selector) + ')', returnByValue: true });
            if (r.result && r.result.value === true) return { settled: true };
            if (Date.now() > until) throw new Error('ready selector ' + selector + ' did not appear within ' + timeoutMs / 1000 + ' s');
            await sleep(100);
        }
    }
    await cdp.send('Runtime.evaluate', { expression: 'document.fonts ? document.fonts.ready.then(() => true) : true', awaitPromise: true, returnByValue: true });
    let prev = '';
    for (let i = 0; i < 20; i++) {
        const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
        const sum = crypto.createHash('sha1').update(shot.data).digest('hex');
        if (sum === prev) return { settled: true };
        prev = sum;
        await sleep(100);
    }
    return { settled: false };
}

module.exports = { okStatus, pollUp, collector, failure, waitReady, PAGE_EXPRESSION };
```

3. Write `tests/render-stable.test.js` (4-space indent):

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { findBrowser } = require('../lib/browser.js');
const { INIT } = require('../lib/stable.js');
const tmp = require('./tmp.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');

test('the init script freezes Date, stops animation and masks data-render-mask', () => {
    assert.match(INIT, /Date\.now|F\.now/);
    assert.match(INIT, /animation:none!important/);
    assert.match(INIT, /\[data-render-mask\]\{visibility:hidden!important\}/);
});

test('an animation, Date.now() and a data-render-mask element shoot the same twice @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-stable-');
    const page = path.join(dir, 'p.html');
    fs.writeFileSync(page, '<!doctype html><meta charset="utf-8"><style>@keyframes s{from{margin-left:0}to{margin-left:90px}}#a{animation:s 2s infinite;width:20px;height:20px;background:#c00}</style>'
        + '<div id="a"></div><p id="t"></p><p data-render-mask id="m"></p>'
        + '<script>document.getElementById("t").textContent=String(Date.now());document.getElementById("m").textContent=String(Math.random())</script>');
    const cfg = path.join(dir, 'render.json');
    fs.writeFileSync(cfg, JSON.stringify({ pages: [{ name: 'p', url: page }], roles: [{ name: 'guest' }] }));
    const shoot = (out) => {
        const r = spawnSync(process.execPath, [RENDER, '--config', cfg, '--out', out], { encoding: 'utf8', windowsHide: true, timeout: 120000 });
        assert.equal(r.status, 0, r.stderr + r.stdout);
        return fs.readFileSync(path.join(out, 'guest', 'p.png'));
    };
    assert.ok(shoot(path.join(dir, 'one')).equals(shoot(path.join(dir, 'two'))), 'two shots differ');
});
```

4. Create `lib/stable.js`:

```js
'use strict';
// render-gate §5: what is injected before the page's own script runs, so two
// shots of one page are the same pixels. Date is frozen at 2026-01-01T12:00:00Z,
// animation, transition and the caret are off, and anything marked
// data-render-mask is hidden. Random and live data are the project's to seed.
const FROZEN = Date.UTC(2026, 0, 1, 12);
const CSS = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}[data-render-mask]{visibility:hidden!important}';

const INIT = '(function () {'
    + ' var T = ' + FROZEN + ', N = Date;'
    + ' function F() { var a = [].slice.call(arguments); return a.length ? new (Function.prototype.bind.apply(N, [null].concat(a)))() : new N(T); }'
    + ' F.prototype = N.prototype; F.now = function () { return T; }; F.UTC = N.UTC; F.parse = N.parse; window.Date = F;'
    + ' function put() { var s = document.createElement("style"); s.textContent = ' + JSON.stringify(CSS) + '; (document.head || document.documentElement).appendChild(s); }'
    + ' if (document.documentElement) put(); else document.addEventListener("DOMContentLoaded", put);'
    + ' })();';

module.exports = { INIT };
```

5. Write `tests/render-pageload.test.js`'s browser half (append, 4-space indent): a local `http.createServer` fixture and `spawnSync` of `render.js --config`, each `@slow` with the same `skip:` form. Four cases, each writing a `render.json` whose page url points at the local server: (a) a server answering 503 for the first two requests of `/` and then a page with text — the cell has `ok: true`; (b) `/blank` answering an empty `<body>` — `ok: false` and `error` matches `blank page`; (c) `/app` answering `302` to `/login` whose page has text — `ok: false` and `error` matches `login page`; (d) `/err` whose script calls `console.error('boom')` — `ok: true` and `evidence.console` is `['boom']`; plus (e) a role `admin` added next to `guest` on the text page — its row has `layout` an object, not `null`, when run with `--layout`. Read `index.json` with `JSON.parse(fs.readFileSync(<printed path>))`; the process exits 1 when any cell fails, so (b) and (c) assert `status === 1`.
6. Run `node --test tests/render-pageload.test.js tests/render-stable.test.js`; the pure tests fail for lack of `lib/pageload.js`/`lib/stable.js` before step 2–4, then the `@slow` ones fail for lack of wiring.
7. In `scripts/render.js`: add `const pageload = require('../lib/pageload.js'); const stable = require('../lib/stable.js');` and, after them, the probe loader:

```js
// Each file in lib/probes/ exports { key, flag, order?, run(cdp, ctx) }; every one is a
// flag (--a11y, --stress, --states) whose result lands in <stem>.<key>.json
// and in that cell's index.json row; its `findings` are what the reviewer turns into fixes. They run after the last step, the shot and the
// DOM dump, in `order` (default 0; --stress is last because it rewrites the page).
function loadProbes() {
    const dir = path.join(__dirname, '..', 'lib', 'probes');
    let names = [];
    try { names = fs.readdirSync(dir).filter((n) => n.endsWith('.js')); } catch (e) { /* none yet */ }
    return names.map((n) => require(path.join(dir, n))).sort((a, b) => (a.order || 0) - (b.order || 0));
}
const PROBES = loadProbes();
```

   Put `for (const p of PROBES) OPTIONS[p.flag] = { type: 'boolean' };` right after `OPTIONS`, and in `parseArgs` return add `probes: PROBES.filter((p) => values[p.flag] === true)`.
8. In `scripts/render.js`, `connect`: add a persistent subscription list and return it — before `ws.addEventListener('message'…)` add `const subs = [];`, in the message handler replace the final `for (const l of listeners.slice())…` line with:

```js
        for (const s of subs) if (s.method === msg.method) s.fn(msg.params);
        for (const l of listeners.slice()) if (l.method === msg.method) l.fire();
```

   and change the open handler to `resolve({ send, once, on: (method, fn) => { subs.push({ method, fn }); } })`.
9. In `scripts/render.js`, replace `runAct` with the version below (`look` gains `ready`, `profile`, `probes`; the returned array carries `.evidence`):

```js
async function runAct(browser, url, steps, outDir, size, look) {
    const { viewport, theme, stem = 'render', layout: measure, ready, profile, probes = [] } = look || {};
    if (viewport) size = viewport;
    const [w, h] = size.split(',').map(Number);
    if (profile) fs.mkdirSync(profile, { recursive: true });
    const profileDir = profile || fs.mkdtempSync(path.join(os.tmpdir(), 'fankeel-render-'));
    const watch = pageload.collector();
    const wrote = [];
    let ws = null;
    let child = null;
    try {
        if (/^https?:\/\//.test(url)) {
            const up = await pageload.pollUp(url, { sleep });
            if (!up.ok) throw new Error('page did not load: ' + up.reason);
        }
        child = spawn(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0',
            '--user-data-dir=' + profileDir, '--window-size=' + size, 'about:blank'], { stdio: 'ignore', windowsHide: true });
        const port = await devtoolsPort(profileDir, 15000);
        const targets = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
        const target = targets.find((t) => t.type === 'page');
        if (!target) throw new Error('the browser opened no page');
        ws = new WebSocket(target.webSocketDebuggerUrl);
        const cdp = await connect(ws);
        watch.attach(cdp);
        for (const domain of ['Page', 'Runtime', 'Network', 'Inspector']) await cdp.send(domain + '.enable');
        await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
        const features = [{ name: 'prefers-reduced-motion', value: 'reduce' }];
        if (theme) features.push({ name: 'prefers-color-scheme', value: theme });
        await cdp.send('Emulation.setEmulatedMedia', { features });
        await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: stable.INIT });
        const loaded = cdp.once('Page.loadEventFired', 30000);
        loaded.catch(() => {});
        const nav = await cdp.send('Page.navigate', { url });
        if (nav.errorText) throw new Error('page did not load: ' + nav.errorText);
        await loaded;
        const settled = await pageload.waitReady(cdp, ready, { sleep });
        for (const [n, step] of steps.entries()) {
            const label = 'step ' + (n + 1) + ' (' + step.kind + (step.sel ? ' ' + step.sel : '') + ')';
            if (step.kind === 'wait') { await sleep(step.ms); continue; }
            if (step.kind === 'shot') { wrote.push(await shotTo(cdp, path.join(outDir, step.name + '.png'))); continue; }
            const at = await centre(cdp, step.sel).catch((e) => { throw new Error(label + ': ' + e.message); });
            if (!at) throw new Error(label + ': no element matches');
            const [x, y] = at;
            await mouse(cdp, 'mouseMoved', x, y, 0);
            await mouse(cdp, 'mousePressed', x, y, 1);
            if (step.kind === 'drag') {
                for (let k = 1; k <= 10; k++) await mouse(cdp, 'mouseMoved', x + (step.dx * k) / 10, y + (step.dy * k) / 10, 1);
                await mouse(cdp, 'mouseReleased', x + step.dx, y + step.dy, 0);
            } else {
                await mouse(cdp, 'mouseReleased', x, y, 0);
                if (step.kind === 'type') await cdp.send('Input.insertText', { text: step.text });
            }
            await sleep(150);
        }
        const seen = (await cdp.send('Runtime.evaluate', { expression: pageload.PAGE_EXPRESSION, returnByValue: true })).result.value;
        const bad = pageload.failure(url, seen);
        if (bad) throw new Error(bad);
        wrote.push(await shotTo(cdp, path.join(outDir, stem + '.png')));
        const dom = await cdp.send('Runtime.evaluate', { expression: 'document.documentElement.outerHTML', returnByValue: true });
        const html = path.join(outDir, stem + '.html');
        fs.writeFileSync(html, '<!doctype html>\n' + dom.result.value);
        wrote.push(html);
        if (measure) {
            const got = await cdp.send('Runtime.evaluate', { expression: layout.EXPRESSION, returnByValue: true });
            if (got.exceptionDetails) throw new Error('layout: ' + ((got.result && got.result.description) || got.exceptionDetails.text));
            const file = path.join(outDir, stem + '.layout.json');
            fs.writeFileSync(file, JSON.stringify(layout.classify(got.result.value), null, 2) + '\n');
            wrote.push(file);
        }
        for (const p of probes) {
            const value = await p.run(cdp, { stem, outDir, size: [w, h], layout });
            const file = path.join(outDir, stem + '.' + p.key + '.json');
            fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
            wrote.push(file);
        }
        wrote.evidence = watch.ev;
        wrote.settled = settled.settled;
    } catch (e) {
        e.evidence = watch.ev;
        throw e;
    } finally {
        if (ws) { try { ws.close(); } catch (e) { /* closing anyway */ } }
        if (child) {
            child.kill();
            await new Promise((r) => {
                if (child.exitCode !== null) return r();
                child.once('exit', r);
                setTimeout(r, 5000).unref();
            });
        }
        if (!profile) fs.rmSync(profileDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
    return wrote;
}
```

10. In `scripts/render.js`, replace the per-cell body of `runConfig` (from `const png = …` to `rows.push(row);`) with the version below, and wrap `cells(...)` in a try that writes `render: <message>` and exits 2 (a bad `act` file path comes out of `cells` in Task 4):

```js
        const png = path.join(dir, c.page + '.png');
        const html = path.join(dir, c.page + '.html');
        const look = { viewport: c.viewport || args.viewport, theme: c.theme || args.theme };
        const opts = Object.assign({ stem: c.page, layout: args.layout, ready: c.ready, probes: args.probes,
            profile: c.role === 'guest' ? null : path.join(outDir, 'profiles', c.role) }, look);
        let err = null;
        let got = null;
        let attempts = 0;
        let evidence = null;
        for (attempts = 1; attempts <= 2; attempts++) {
            try {
                got = await runAct(browser, toUrl(c.url), c.act || [], dir, args.size, opts);
                err = null;
                evidence = got.evidence;
                break;
            } catch (e) {
                const lock = c.role !== 'guest' && /DevTools port|closed the DevTools/.test(e.message);
                err = { label: 'screenshot', status: 1, message: (lock ? 'unmeasured: ' : '') + e.message };
                evidence = e.evidence || evidence;
            }
        }
        const row = { role: c.role, page: c.page, url: c.url, png, html, ok: !err, attempts: Math.min(attempts, 2) };
        if (c.state) row.state = c.state;
        if (look.viewport) row.viewport = look.viewport;
        if (look.theme) row.theme = look.theme;
        if (evidence) row.evidence = evidence;
        if (got && got.settled === false) row.settled = false;
        const read = (key) => JSON.parse(fs.readFileSync(path.join(dir, c.page + '.' + key + '.json'), 'utf8'));
        if (args.layout) row.layout = err ? null : read('layout');
        for (const p of args.probes) row[p.key] = err ? null : read(p.key);
        if (err) row.error = err.label + ': ' + String(err.message).trim();
        else Object.assign(row, pngSize(png));
        rows.push(row);
```

   Delete the now-unused `shoot(…)` call in `runConfig` (single-page mode keeps `shoot`). In `main`, change the `runAct(…)` call's last argument to `{ viewport: args.viewport, theme: args.theme, layout: args.layout, probes: args.probes }`.
11. Update the header comment of `scripts/render.js`: `--config` shoots every cell through DevTools; a cell is retried once; `index.json` rows carry `attempts`, `evidence`, `settled`; the probes (`--a11y --stress --states`) and where they live. Drop the sentences that say a login role keeps `--screenshot` and gets `layout: null` and that viewport/theme fail for any role but guest.
12. Three existing tests assert the old split between guest and login roles; update them in the same commit. In `tests/render-look.test.js`, replace the test `--config fails a viewport cell for a non-guest role instead of shooting the login page @slow` (lines ~99-112) with:

```js
test('--config shoots a viewport cell for a non-guest role from its own profile @slow', { skip: NO_BROWSER }, () => {
    const { dir } = fixture();
    const conf = path.join(dir, 'render.json');
    fs.writeFileSync(conf, JSON.stringify({
        pages: [{ name: 'narrow', url: 'p.html', viewport: '412,700' }],
        roles: [{ name: 'guest' }, { name: 'admin' }],
    }));
    const r = run(['--config', conf, '--out', path.join(dir, 'out')]);
    assert.equal(r.status, 0, r.stderr);
    const rows = JSON.parse(fs.readFileSync(r.stdout.trim(), 'utf8')).cells;
    const by = Object.fromEntries(rows.map((c) => [c.role, c]));
    assert.equal(by.guest.ok, true);
    assert.equal(by.admin.ok, true);
    assert.equal(by.admin.viewport, '412,700');
});
```

   In `tests/render-cli.test.js` (~line 170), a guest cell now uses a throwaway profile, so only the login role keeps a directory; replace the `for (const role of ['guest', 'admin'])` line with:

```js
    assert.ok(fs.existsSync(path.join(out, 'profiles', 'admin')), 'no profile dir for admin');
    assert.ok(!fs.existsSync(path.join(out, 'profiles', 'guest')), 'guest has no saved profile');
```

   In `tests/render-layout.test.js`, rename the test at line ~76 to `--config --layout gives the guest row and a login role their layout @slow` and replace its last line `assert.equal(by.admin.layout, null);` with:

```js
    assert.deepEqual(by.admin.layout, by.guest.layout);
```

   The "every shot fails" test in `tests/render-cli.test.js` hands `FANKEEL_BROWSER` a non-browser; with DevTools cells each try would wait the 15 s port timeout. In `scripts/render.js`, make `devtoolsPort` give up as soon as the browser process has exited — change its signature to `devtoolsPort(profileDir, ms, exited)`, add `if (exited && exited()) throw new Error('the browser exited before opening a DevTools port');` at the top of its loop, and call it in `runAct` as `devtoolsPort(profileDir, 15000, () => child.exitCode !== null)`. That message must also count as "unmeasured" for a login role: extend the `lock` regex in step 10 to `/DevTools port|closed the DevTools|exited before opening/`.
13. Run `node --test tests/render-pageload.test.js tests/render-stable.test.js tests/render-layout.test.js tests/render-look.test.js tests/render-act.test.js tests/render-cli.test.js` with `FANKEEL_BROWSER` set; fix until green (if the every-shot-fails test's remaining assertions name a screenshot error wording, keep its `error` starting with `screenshot:`, which step 10 already writes).
14. Commit `feat: every render cell goes through DevTools, waits for the page, and keeps its evidence`.

## Task 7: 渲染審查員讀探針的 findings

**Files:**
- Modify: `agents/fankeel-render-reviewer.md` — 每格加探針旗標、`findings` 非空即 `fix`、矩陣多一欄狀態、壓力另跑一次
- Test: `tests/render-reviewer-layout.test.js`

**Interfaces:**
- Consumes: Task 6 的探針約定（每個探針回 `{ findings: string[] }`，旗標 `--a11y`、`--stress`、`--states`）
- Produces: reviewer 的規則 — 變更的每一格帶 `--a11y`；變更的 `--config` 另跑一次 `--stress`；mockup 帶 `--states`；`a11y`、`stress`、`states` 任一物件的 `findings` 非空即 `disposition: fix`

**Dispatch:** implementer, sonnet — 只改一份 agent 文字與它的文字測試，句子已寫好。

1. Write the failing test. In `tests/render-reviewer-layout.test.js`, append:

```js
test('probe findings are fixes: a11y, stress and states', () => {
    assert.match(AGENT, /Add `--a11y` to every shot of the change\./);
    assert.match(AGENT, /run the same `--config` once more with `--stress`/);
    assert.match(AGENT, /shoot the mockup with `--states`/);
    assert.match(AGENT, /any non-empty `findings` in the `a11y`, `stress` or `states` object of a row is a fix/);
    assert.match(AGENT, /or any probe finding/);
});
```

2. Run `node --test tests/render-reviewer-layout.test.js`; the new test fails and the existing `--layout` test keeps passing (its sentence stays as it is).
3. In `agents/fankeel-render-reviewer.md`, `## Input`, after the paragraph that ends `…read them as notes; they never decide the disposition.`, add:

```md
Add `--a11y` to every shot of the change. After the layout shots, run the same `--config` once more with `--stress`. Shoot the mockup with `--states`. Each of these adds an object to a row of `index.json` — `a11y` (`errors`, `measured`), `stress` (`added`) and `states` (`missing`, `shots`) — and each carries `findings`, one string per problem. Any non-empty `findings` in the `a11y`, `stress` or `states` object of a row is a fix naming the block or selector in it and the row's role; it never lets the disposition be `ship`. A mockup's own `states.missing` is a fix too: a block that carries `data-rows` or `data-long` without its `empty`, `loading` and `error` variants was never drawn. An `unmeasured:` error on a login role is a note, not a fix.
```

   Still in `agents/fankeel-render-reviewer.md`, under `## Matrix`, add the bullet:

```md
- Each row is also split by state: `populated` plus the states the mockup draws (`states.shots`). For the change, the states are the `render.json` page's `states` urls, shot as cells named `<page>__<state>`; a state the mockup draws that the change has no cell for is `missing` in that column, written `not shot` when `render.json` declares no `states` for the page.
```

   In `## Return`, change `or any \`layout\` lists an \`overflow\` or an \`overlap\` — the change's layout only (…)` by appending, right after that parenthesised clause and before `, \`ship\` only when none is`, the words `, or any probe finding`.
4. Run `node --test tests/render-reviewer-layout.test.js tests/agents.test.js`; green.
5. Commit `docs: the render reviewer turns probe findings into fixes`.

## Task 8: 無障礙五項檢查（render-3）

**Files:**
- Modify: `lib/probes/a11y.js` — 新檔：頁內 `collect`、純函式 `classify`、探針 `run`
- Test: `tests/render-a11y.test.js`

**Interfaces:**
- Consumes: Task 6 的探針約定（`{ key, flag, run(cdp, ctx) }`，`ctx.size`、`cdp.send`）
- Produces: `--a11y` 旗標；每格 `row.a11y = { errors: [{ check, sel, detail }], measured: string[], findings: string[] }`，`check` 取 `reflow | focus-visible | contrast | tap-target | tap-spacing | reduced-motion`；`classify(raw) → { errors, measured, findings }`；`ratio(fg, bg) → number`

**Dispatch:** implementer, sonnet — 每項檢查的判準與資料形狀都在計畫裡，純函式先測。

1. Write `tests/render-a11y.test.js`. The pure half:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { classify, ratio } = require('../lib/probes/a11y.js');
const { findBrowser } = require('../lib/browser.js');
const tmp = require('./tmp.js');

const raw = (o) => Object.assign({ reflow: { sw: 320, cw: 320 }, focus: [], contrast: [], targets: [], motion: { declared: 0, media: false } }, o);

test('a page wider than 320 at 320 is a reflow error', () => {
    assert.deepEqual(classify(raw({ reflow: { sw: 400, cw: 320 } })).errors.map((e) => e.check), ['reflow']);
    assert.deepEqual(classify(raw({ reflow: { sw: 321, cw: 320 } })).errors, []);
});

test('a focusable with no indicator is a focus-visible error', () => {
    const got = classify(raw({ focus: [{ sel: 'button#go', indicator: false }, { sel: 'a#ok', indicator: true }] }));
    assert.deepEqual(got.errors, [{ check: 'focus-visible', sel: 'button#go', detail: 'no outline, shadow or colour change when focused' }]);
    assert.deepEqual(got.findings, ['focus-visible button#go: no outline, shadow or colour change when focused']);
});

test('contrast below 4.5:1 (3:1 for large text) is an error, per state', () => {
    assert.ok(Math.abs(ratio([0, 0, 0], [255, 255, 255]) - 21) < 0.01);
    const got = classify(raw({ contrast: [
        { sel: 'p#a', state: 'default', fg: [119, 119, 119], bg: [255, 255, 255], large: false },
        { sel: 'h1#b', state: 'default', fg: [119, 119, 119], bg: [255, 255, 255], large: true },
    ] }));
    assert.deepEqual(got.errors.map((e) => [e.check, e.sel]), [['contrast', 'p#a']]);
});

test('a target under 44x44 is a tap-target error; two targets under 8px apart are tap-spacing', () => {
    const t = (sel, x, y, w, h) => ({ sel, x, y, w, h });
    const got = classify(raw({ targets: [t('a', 0, 0, 30, 30), t('b', 0, 100, 44, 44), t('c', 50, 100, 44, 44)] }));
    assert.deepEqual(got.errors.map((e) => [e.check, e.sel]), [['tap-target', 'a'], ['tap-spacing', 'b|c']]);
});

test('motion declared over 200ms with no prefers-reduced-motion rule is an error', () => {
    assert.deepEqual(classify(raw({ motion: { declared: 2, media: false } })).errors.map((e) => e.check), ['reduced-motion']);
    assert.deepEqual(classify(raw({ motion: { declared: 2, media: true } })).errors, []);
});

// Before the probe existed the same run wrote no `a11y` key at all, so the two
// entries below were never in index.json (the condition's "before" half).
test('a button with outline:none and a 400px block at width 320 give two errors in index.json @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-a11y-');
    const page = path.join(dir, 'p.html');
    fs.writeFileSync(page, '<!doctype html><meta charset="utf-8"><body><button id="b" style="outline:none;border:0;background:#eee">go</button><div data-block="wide" style="width:400px;height:20px;background:#ccc"></div></body>');
    const cfg = path.join(dir, 'render.json');
    fs.writeFileSync(cfg, JSON.stringify({ pages: [{ name: 'p', url: page }], roles: [{ name: 'guest' }] }));
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'render.js'), '--config', cfg, '--out', dir, '--a11y'], { encoding: 'utf8', windowsHide: true, timeout: 120000 });
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const checks = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).cells[0].a11y.errors.map((e) => e.check);
    assert.ok(checks.includes('focus-visible') && checks.includes('reflow'), checks.join(','));
});
```

2. Run the pure tests; they fail (no module).
3. Create `lib/probes/a11y.js` (4-space indent):

```js
'use strict';
// render-3: five checks, run in the page by --a11y. The thresholds are fankeel's
// own (guide: 44x44 targets, 8px between them), not Open Design's 24px.
// Measured: reflow at width 320, focus indicator, contrast in the default and
// focused states, target size and spacing, reduced-motion. A hover state needs
// CSS.forcePseudoState and is not measured; `measured` lists only what ran.
const TAP = 44;
const GAP = 8;
const SLACK = 1;

const lum = (c) => {
    const f = (v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
};
const ratio = (a, b) => { const x = lum(a); const y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

function classify(raw) {
    const errors = [];
    if (raw.reflow.sw > raw.reflow.cw + SLACK) errors.push({ check: 'reflow', sel: 'page', detail: 'scrolls sideways at width ' + raw.reflow.cw + ' (' + raw.reflow.sw + ' wide)' });
    for (const f of raw.focus) if (!f.indicator) errors.push({ check: 'focus-visible', sel: f.sel, detail: 'no outline, shadow or colour change when focused' });
    for (const c of raw.contrast) {
        const need = c.large ? 3 : 4.5;
        const got = ratio(c.fg, c.bg);
        if (got < need) errors.push({ check: 'contrast', sel: c.sel, detail: got.toFixed(2) + ':1 in the ' + c.state + ' state, needs ' + need + ':1' });
    }
    for (const t of raw.targets) if (t.w < TAP || t.h < TAP) errors.push({ check: 'tap-target', sel: t.sel, detail: Math.round(t.w) + 'x' + Math.round(t.h) + ', needs ' + TAP + 'x' + TAP });
    for (let i = 0; i < raw.targets.length; i++) {
        for (let j = i + 1; j < raw.targets.length; j++) {
            const a = raw.targets[i];
            const b = raw.targets[j];
            const dx = Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w));
            const dy = Math.max(a.y - (b.y + b.h), b.y - (a.y + a.h));
            if (Math.max(dx, dy) >= 0 && Math.max(dx, dy) < GAP && a.w >= TAP && a.h >= TAP && b.w >= TAP && b.h >= TAP) {
                errors.push({ check: 'tap-spacing', sel: a.sel + '|' + b.sel, detail: Math.round(Math.max(dx, dy)) + 'px apart, needs ' + GAP });
            }
        }
    }
    if (raw.motion.declared > 0 && !raw.motion.media) errors.push({ check: 'reduced-motion', sel: 'page', detail: raw.motion.declared + ' animation or transition rules over 200ms and no prefers-reduced-motion rule' });
    return {
        errors,
        measured: ['reflow', 'focus-visible', 'contrast', 'tap-target', 'tap-spacing', 'reduced-motion'],
        findings: errors.map((e) => e.check + ' ' + e.sel + ': ' + e.detail),
    };
}

// Runs in the page; `reflow` is measured by the caller at width 320.
function collect() {
    const FOCUSABLE = 'a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])';
    const visible = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
    const sel = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : '');
    const rgb = (v) => { const m = /rgba?\(([^)]+)\)/.exec(v); if (!m) return [0, 0, 0, 1]; const p = m[1].split(',').map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
    const bgOf = (e) => {
        const layers = [];
        for (let n = e; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c[3] > 0) layers.push(c); if (c[3] === 1) break; }
        let out = [255, 255, 255];
        for (const c of layers.reverse()) out = [0, 1, 2].map((i) => Math.round(c[i] * c[3] + out[i] * (1 - c[3])));
        return out;
    };
    const els = Array.from(document.querySelectorAll(FOCUSABLE)).filter(visible);
    const look = (e) => { const s = getComputedStyle(e); return [s.outlineStyle, s.outlineWidth, s.boxShadow, s.borderColor, s.backgroundColor].join('|'); };
    const focus = [];
    const contrast = [];
    const paint = (e, state) => {
        const s = getComputedStyle(e);
        if (!(e.textContent || '').trim()) return;
        const px = parseFloat(s.fontSize);
        const bold = parseInt(s.fontWeight, 10) >= 700;
        contrast.push({ sel: sel(e), state, fg: rgb(s.color).slice(0, 3), bg: bgOf(e), large: px >= 24 || (px >= 18.66 && bold) });
    };
    for (const e of els) {
        const before = look(e);
        paint(e, 'default');
        e.focus();
        const s = getComputedStyle(e);
        const ring = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0;
        focus.push({ sel: sel(e), indicator: ring || s.boxShadow !== 'none' || look(e) !== before });
        paint(e, 'focus');
        e.blur();
    }
    const targets = els.filter((e) => getComputedStyle(e).display !== 'inline').map((e) => { const r = e.getBoundingClientRect(); return { sel: sel(e), x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; });
    let declared = 0;
    let media = false;
    const secs = (v) => Math.max.apply(null, String(v).split(',').map((x) => (x.trim().endsWith('ms') ? parseFloat(x) / 1000 : parseFloat(x)) || 0));
    const walk = (rules) => {
        for (const r of Array.from(rules)) {
            if (r.media && /prefers-reduced-motion/.test(r.media.mediaText)) media = true;
            if (r.cssRules) walk(r.cssRules);
            if (r.style && ((r.style.animationName && r.style.animationName !== 'none' && secs(r.style.animationDuration) > 0.2) || secs(r.style.transitionDuration) > 0.2)) declared += 1;
        }
    };
    for (const sheet of Array.from(document.styleSheets)) { try { walk(sheet.cssRules); } catch (e) { /* cross-origin sheet */ } }
    return { focus, contrast, targets, motion: { declared, media } };
}

const EXPRESSION = '(' + collect.toString() + ')()';

async function run(cdp, ctx) {
    const [w, h] = ctx.size;
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 320, height: h, deviceScaleFactor: 1, mobile: false });
    const wide = await cdp.send('Runtime.evaluate', { expression: '({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })', returnByValue: true });
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    const got = await cdp.send('Runtime.evaluate', { expression: EXPRESSION, returnByValue: true });
    if (got.exceptionDetails) throw new Error('a11y: ' + ((got.result && got.result.description) || got.exceptionDetails.text));
    return classify(Object.assign({ reflow: wide.result.value }, got.result.value));
}

module.exports = { key: 'a11y', flag: 'a11y', run, classify, ratio };
```

4. Run `node --test tests/render-a11y.test.js` with a browser available; green.
5. Commit `feat: render --a11y checks reflow, focus, contrast, tap targets and reduced motion`.
6. `node F:/ymlab/fankeel-dist/scripts/todo.js done render-3`

## Task 9: 資料密集頁壓力測試（render-4）

**Files:**
- Modify: `lib/probes/stress.js` — 新檔：頁內 `mutate`、純函式 `newOnly`、`stressText`、探針 `run`
- Test: `tests/render-stress.test.js`

**Interfaces:**
- Consumes: Task 6 的探針約定；`lib/layout.js` 的 `EXPRESSION` 與 `classify`（已存在）
- Produces: `--stress` 旗標；每格 `row.stress = { added: { overflow: string[], clipped: string[], overlap: string[], cutNoTitle: string[] }, count: number, findings: string[] }`；`newOnly(base, stressed)`（只留壓力後才有的項目）；`stressText(s) → string`

**Dispatch:** implementer, sonnet — 假資料規則與 diff 都在計畫裡。

1. Write `tests/render-stress.test.js`:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { newOnly, stressText } = require('../lib/probes/stress.js');
const { findBrowser } = require('../lib/browser.js');
const tmp = require('./tmp.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');
const none = { overflow: [], clipped: [], overlap: [], cutNoTitle: [] };

test('stressText: numbers become 9,999,999, short names 60 characters, long text 2.5 times', () => {
    assert.equal(stressText('1,234'), '9,999,999');
    assert.equal(stressText('Bob').length, 60);
    assert.equal(stressText('x'.repeat(100)).length, 250);
});

test('newOnly keeps only what the stress added', () => {
    const base = Object.assign({}, none, { clipped: ['a x'], overlap: ['a|b'] });
    const stressed = Object.assign({}, none, { clipped: ['a x', 'cell x'], overlap: ['a|b'], cutNoTitle: ['name'] });
    assert.deepEqual(newOnly(base, stressed), { overflow: [], clipped: ['cell x'], overlap: [], cutNoTitle: ['name'] });
});

test('a fixed-width cell that fits "Bob" is clipped by --stress and not before @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-stress-');
    const page = path.join(dir, 'p.html');
    fs.writeFileSync(page, '<!doctype html><meta charset="utf-8"><body><div data-block="cell" style="width:80px;overflow:hidden;white-space:nowrap">Bob</div></body>');
    const cfg = path.join(dir, 'render.json');
    fs.writeFileSync(cfg, JSON.stringify({ pages: [{ name: 'p', url: page }], roles: [{ name: 'guest' }] }));
    const r = spawnSync(process.execPath, [RENDER, '--config', cfg, '--out', dir, '--layout', '--stress'], { encoding: 'utf8', windowsHide: true, timeout: 120000 });
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const cell = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).cells[0];
    assert.deepEqual(cell.layout.clipped, []);
    assert.deepEqual(cell.stress.added.clipped, ['cell x']);
});
```

2. Run it; the pure tests fail (no module).
3. Create `lib/probes/stress.js`:

```js
'use strict';
// render-4: the same page twice, the second after its text was made worse —
// names to 60 characters, numbers to 9,999,999, longer text 2.5 times, root font
// 20px — and only what is new in the second is reported. Done in the page by
// rewriting text nodes (the 2026-11-04 ruling: no fixture asked of the project).
// stressText is spliced into the page as source, so it uses nothing outside itself.
function stressText(s) {
    const t = String(s).trim();
    if (/^[\d,.\s%+-]+$/.test(t) && /\d/.test(t)) return '9,999,999';
    if (t.length <= 40) {
        let out = t;
        while (out.length < 60) out += ' ' + t;
        return out.slice(0, 60);
    }
    return (t + ' ').repeat(3).slice(0, Math.round(t.length * 2.5));
}

// Runs in the page.
function mutate(stressTextSrc) {
    const st = eval('(' + stressTextSrc + ')');
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
        const n = walker.currentNode;
        const tag = n.parentElement && n.parentElement.tagName;
        if (n.nodeValue.trim() && tag !== 'SCRIPT' && tag !== 'STYLE') nodes.push(n);
    }
    for (const n of nodes) n.nodeValue = st(n.nodeValue);
    document.documentElement.style.fontSize = '20px';
}

// Runs in the page: elements whose text is cut with an ellipsis and has no title to read it from.
function cutNoTitle() {
    return Array.from(document.querySelectorAll('[data-block],[data-block] *')).filter((e) => {
        const s = getComputedStyle(e);
        return s.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1 && !e.closest('[title]');
    }).map((e) => (e.getAttribute('data-block') || e.tagName.toLowerCase() + (e.id ? '#' + e.id : '')));
}

function newOnly(base, stressed) {
    const out = {};
    for (const k of ['overflow', 'clipped', 'overlap', 'cutNoTitle']) out[k] = (stressed[k] || []).filter((x) => !(base[k] || []).includes(x));
    return out;
}

async function measure(cdp, layout) {
    const lay = await cdp.send('Runtime.evaluate', { expression: layout.EXPRESSION, returnByValue: true });
    if (lay.exceptionDetails) throw new Error('stress: ' + ((lay.result && lay.result.description) || lay.exceptionDetails.text));
    const cut = await cdp.send('Runtime.evaluate', { expression: '(' + cutNoTitle.toString() + ')()', returnByValue: true });
    return Object.assign(layout.classify(lay.result.value), { cutNoTitle: cut.result.value });
}

async function run(cdp, ctx) {
    const base = await measure(cdp, ctx.layout);
    await cdp.send('Runtime.evaluate', { expression: '(' + mutate.toString() + ')(' + JSON.stringify(stressText.toString()) + ')', returnByValue: true });
    const stressed = await measure(cdp, ctx.layout);
    const added = newOnly(base, stressed);
    const findings = Object.entries(added).flatMap(([k, list]) => list.map((x) => k + ' ' + x));
    return { added, count: findings.length, findings };
}

module.exports = { key: 'stress', flag: 'stress', order: 99, run, newOnly, stressText };
```

4. Run `node --test tests/render-stress.test.js`; green.
5. Commit `feat: render --stress reports what only breaks under long names and big numbers`.
6. Close with a real run on the station (the condition: at least one confirmable new finding, or an explicit zero). Start the focus fixture and shoot a gate page, and keep the printed output for the verify record:

```sh
node tests/fixtures/focus-station.js &
node scripts/render.js http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000001/gate --stress --out .fankeel/build/render/stress-gate
```

   For a single page `--stress` writes `<out>/render.stress.json`; print it and write either its first finding or `zero` in the commit body. Stop the fixture afterwards.
7. `node F:/ymlab/fankeel-dist/scripts/todo.js done render-4`

## Task 10: mockup 狀態要畫也要查（design-8）

**Files:**
- Modify: `lib/probes/states.js` — 新檔：頁內 `collect`、純函式 `classify`、探針 `run`（逐一截圖）
- Modify: `agents/fankeel-mockup.md` — 有資料的 data-block 要畫三個 `data-state` 變體
- Test: `tests/render-states.test.js`

**Interfaces:**
- Consumes: Task 6 的探針約定；Task 4 的 `states` 格子（`<page>__<state>`、`row.state`）
- Produces: `--states` 旗標；每格 `row.states = { missing: string[], shots: string[], findings: string[] }`，`missing` 元素形如 `<block>:<empty|loading|error>`；`classify(raw) → { missing, present }`；變體寫成 `<stem>.state-<block>-<state>.png`

**Dispatch:** implementer, sonnet — 約定（變體畫在同一頁、同名 `data-block` 加 `data-state`）已定，程式與文字都寫在計畫裡。

1. Write `tests/render-states.test.js`:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { classify } = require('../lib/probes/states.js');
const { findBrowser } = require('../lib/browser.js');
const tmp = require('./tmp.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');

test('a data block with no variants is missing all three; each variant drawn removes one', () => {
    const raw = (variants) => ({ data: ['list'], variants });
    assert.deepEqual(classify(raw([])).missing, ['list:empty', 'list:loading', 'list:error']);
    assert.deepEqual(classify(raw([{ block: 'list', state: 'empty' }, { block: 'list', state: 'error' }])).missing, ['list:loading']);
    assert.deepEqual(classify(raw(['empty', 'loading', 'error'].map((state) => ({ block: 'list', state })))).missing, []);
});

test('the mockup agent is told to draw the three variants', () => {
    const text = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-mockup.md'), 'utf8').replace(/\s+/g, ' ');
    assert.match(text, /`data-state="empty"`, `"loading"` and `"error"`/);
});

test('only populated is flagged by --states, and drawing the three clears it @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-states-');
    const cfg = path.join(dir, 'render.json');
    const shoot = (body) => {
        const page = path.join(dir, 'p.html');
        fs.writeFileSync(page, '<!doctype html><meta charset="utf-8"><body>' + body + '</body>');
        fs.writeFileSync(cfg, JSON.stringify({ pages: [{ name: 'p', url: page }], roles: [{ name: 'guest' }] }));
        const r = spawnSync(process.execPath, [RENDER, '--config', cfg, '--out', dir, '--states'], { encoding: 'utf8', windowsHide: true, timeout: 120000 });
        assert.equal(r.status, 0, r.stderr + r.stdout);
        return JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).cells[0].states;
    };
    const populated = '<div data-block="list" data-rows="[1,2]"><p>row</p></div>';
    assert.deepEqual(shoot(populated).missing, ['list:empty', 'list:loading', 'list:error']);
    const drawn = ['empty', 'loading', 'error'].map((s) => '<div data-block="list" data-state="' + s + '"><p>' + s + '</p></div>').join('');
    const got = shoot(populated + drawn);
    assert.deepEqual(got.missing, []);
    assert.equal(got.shots.length, 3);
});
```

2. Run it; fails (no module).
3. Create `lib/probes/states.js`:

```js
'use strict';
// design-8: a block that shows data (it carries data-rows or data-long, the
// mockup's own marker) is drawn in the three states the guide asks for
// ("Each state is drawn: loading, empty and error"). A variant is a second
// element with the same data-block and a data-state; the probe lists what is
// missing and shoots each variant it finds. act steps cannot reach loading or
// error, which is why the real page is covered by render.json `states` urls.
const fs = require('node:fs');
const path = require('node:path');

const STATES = ['empty', 'loading', 'error'];

// Runs in the page.
function collect() {
    const data = Array.from(new Set(Array.from(document.querySelectorAll('[data-block][data-rows],[data-block][data-long]'))
        .filter((e) => !e.hasAttribute('data-state')).map((e) => e.getAttribute('data-block'))));
    const variants = Array.from(document.querySelectorAll('[data-block][data-state]')).map((e) => {
        const r = e.getBoundingClientRect();
        return { block: e.getAttribute('data-block'), state: e.getAttribute('data-state'), rect: [r.left + scrollX, r.top + scrollY, r.width, r.height] };
    });
    return { data, variants };
}

function classify(raw) {
    const missing = [];
    for (const block of raw.data) {
        for (const s of STATES) if (!raw.variants.some((v) => v.block === block && v.state === s)) missing.push(block + ':' + s);
    }
    return { missing, present: raw.variants.filter((v) => raw.data.includes(v.block)) };
}

async function run(cdp, ctx) {
    const got = await cdp.send('Runtime.evaluate', { expression: '(' + collect.toString() + ')()', returnByValue: true });
    if (got.exceptionDetails) throw new Error('states: ' + ((got.result && got.result.description) || got.exceptionDetails.text));
    const { missing, present } = classify(got.result.value);
    const shots = [];
    for (const v of present) {
        const [x, y, width, height] = v.rect;
        if (width <= 0 || height <= 0) continue;
        const shot = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x, y, width, height, scale: 1 } });
        const file = path.join(ctx.outDir, ctx.stem + '.state-' + v.block.replace(/[^A-Za-z0-9_-]/g, '_') + '-' + v.state + '.png');
        fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
        shots.push(file);
    }
    return { missing, shots, findings: missing.map((m) => 'state not drawn ' + m) };
}

module.exports = { key: 'states', flag: 'states', run, classify };
```

4. Run `node --test tests/render-states.test.js`; green except the mockup-agent test, which waits for step 5.
5. In `agents/fankeel-mockup.md`, replace the sentence `Empty states\n  follow the guide's loading, empty and error rule.` (it ends the bullet that starts `- A block that shows data holds one copy of its markup.`) with:

```md
  A block that carries `data-rows` or `data-long` is also drawn three more
  times, as visible siblings on the same page with the same `data-block` and
  `data-state="empty"`, `"loading"` and `"error"`: the render reviewer shoots
  each one and lists the ones that are missing.
```

6. Run `node --test tests/render-states.test.js tests/agents.test.js tests/mockup-roles.test.js`; green. Commit `feat: render --states lists the states a mockup forgot to draw`.
7. `node F:/ymlab/fankeel-dist/scripts/todo.js done design-8`

## Task 11: 審查回傳要有品質結論，渲染判定才算通過

**Files:**
- Modify: `agents/fankeel-render-reviewer.md` — Return 加 `quality:` 一行與 ship／polish／rework 規則
- Modify: `lib/ledger.js:112-122` — `renderShips` 還要求 `quality: ship`
- Test: `tests/render-quality.test.js`

**Interfaces:**
- Consumes: Task 7 改過的 reviewer 文字；`renderShips`（`lib/ledger.js:119`）；Task 1 已把 `renderFileRefusal` 的訊息寫成兩行都要
- Produces: reviewer 回傳的第二個非空行 `quality: ship | polish | rework`；`renderShips(text)` 為真的條件＝第一個非空行 `disposition: ship` 且有一行 `quality: ship`

**Dispatch:** implementer, sonnet — 一個函式加一段 agent 文字，規則已定（條目全文）。

1. Write `tests/render-quality.test.js` (4-space indent):

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { renderShips } = require('../lib/ledger.js');
const { renderFileRefusal } = require('../lib/shots.js');
const tmp = require('./tmp.js');

const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8').replace(/\s+/g, ' ');
const AGENT = read('agents', 'fankeel-render-reviewer.md');

test('a render return ships only with disposition: ship and quality: ship', () => {
    assert.equal(renderShips('disposition: ship\nquality: ship\n'), true);
    assert.equal(renderShips('\ndisposition: ship\n\nquality: ship\nkeep: x'), true);
    assert.equal(renderShips('disposition: ship\n'), false);
    assert.equal(renderShips('disposition: ship\nquality: polish\n- 1\n'), false);
    assert.equal(renderShips('disposition: fix\nquality: ship\n'), false);
});

test('--render refuses a return with no quality line, naming the line', () => {
    const dir = tmp('fankeel-quality-');
    const bare = path.join(dir, 'bare.md');
    fs.writeFileSync(bare, 'disposition: ship\n');
    assert.match(renderFileRefusal(bare), /`quality: ship`/);
    const full = path.join(dir, 'full.md');
    fs.writeFileSync(full, 'disposition: ship\nquality: ship\n');
    assert.equal(renderFileRefusal(full), null);
});

test('the reviewer names the three conclusions, the five-fix cap and what it judges against', () => {
    assert.match(AGENT, /`quality: ship`, `quality: polish` or `quality: rework`/);
    assert.match(AGENT, /at most 5 fixes/);
    assert.match(AGENT, /applied once and checked once more/);
    assert.match(AGENT, /`rework` is put to the user before anything is changed/);
    assert.match(AGENT, /a look the ask names is never an objection/);
    assert.match(AGENT, /skills\/fankeel-design\/design-guide\.md/);
    assert.match(AGENT, /`check: "review"`/);
});
```

2. Run it; fails (no quality rule in `renderShips`, nothing in the agent text).
3. In `lib/ledger.js`, replace `renderShips` and its comment with:

```js
// A render reviewer's return passes only when its first non-blank line is
// `disposition: ship` and a later line is `quality: ship`: `recapture` and
// `fix` mean the page is not done, `polish` and `rework` mean it is not good
// enough to leave the task.
function renderShips(text) {
    const lines = String(text || '').split(/\r?\n/).map((l) => l.trim());
    const first = lines.find((l) => l);
    return first === 'disposition: ship' && lines.includes('quality: ship');
}
```

4. In `agents/fankeel-render-reviewer.md`, `## Return`, after the paragraph that ends `…every line you return stays in the parent's context for the rest of its session.`, add this paragraph:

```md
The second non-blank line is `quality: ship`, `quality: polish` or `quality: rework`,
judged from the shots alone against `skills/fankeel-design/design-guide.md`, the
items of `skills/fankeel-design/catalog/exclude.json` whose `check: "review"` is set,
and the lint output the brief carries (the lines `design-lint.js` printed). `polish` lists at most 5 fixes, one
line each beginning `polish:`, applied once and checked once more; `rework` is put to the
user before anything is changed. A look the ask names is never an objection: quote the
ask when you leave a rule unraised for that reason. A review that cannot be made
(no shot) is `quality: rework` with the reason, never `ship`.
```

5. Run `node --test tests/render-quality.test.js tests/ledger.test.js tests/task-render-gate.test.js tests/shots.test.js tests/render-reviewer-layout.test.js tests/agents.test.js`; green (Task 1 already moved the ship fixtures to two lines).
6. Commit `feat: the render reviewer gives a quality verdict, and a page task needs it to complete`.

## Task 12: design 站在 gate 前審 mockup（design-7）

**Files:**
- Modify: `skills/fankeel-design/SKILL.md` — mockup 回來後、`tune.js serve` 前派 reviewer，gate 區塊帶一行結論；加一句 seed 建議
- Test: `tests/render-design-review.test.js`
- Test: `tests/fixtures/render-quality-bad.html`

**Interfaces:**
- Consumes: Task 11 的 `quality:` 行與 reviewer 規則
- Produces: design.md 的 gate 區塊帶 `quality: <ship|polish|rework> — <回傳檔路徑>`；fixture `tests/fixtures/render-quality-bad.html`（故意違反 `ex-layout-centred-hero` 與 `ex-layout-all-centred`）

**Dispatch:** implementer, sonnet — 一段 skill 文字、一個 fixture 與兩個文字測試。

1. Write `tests/render-design-review.test.js` (4-space indent):

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8').replace(/\s+/g, ' ');

test('design runs the reviewer on the mockup before tune.js serve and carries the line into the gate', () => {
    const skill = read('skills', 'fankeel-design', 'SKILL.md');
    const at = skill.indexOf('subagent_type: fankeel:fankeel-render-reviewer');
    assert.ok(at > 0, 'design names the render reviewer');
    assert.ok(at < skill.indexOf('One way through the gate.'), 'before the gate paragraph');
    assert.match(skill, /`quality: <ship\|polish\|rework> — <file>`/);
});

test('design suggests a seed once when render.json declares none, and never blocks build on it', () => {
    const skill = read('skills', 'fankeel-design', 'SKILL.md');
    assert.match(skill, /`render\.json` declares no seed, suggest one once/);
    assert.match(skill, /it never blocks build/);
});

test('the bad-mockup fixture breaks two named review rules that exclude.json holds', () => {
    const html = fs.readFileSync(path.join(__dirname, 'fixtures', 'render-quality-bad.html'), 'utf8');
    assert.match(html, /<!-- breaks: ex-layout-centred-hero ex-layout-all-centred -->/);
    const ids = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-design', 'catalog', 'exclude.json'), 'utf8')).items.filter((i) => i.check === 'review').map((i) => i.id);
    for (const id of ['ex-layout-centred-hero', 'ex-layout-all-centred']) assert.ok(ids.includes(id), id);
});
```

2. Run it; fails (no design text, no fixture).
3. Create `tests/fixtures/render-quality-bad.html` — a one-screen mockup that centres everything with a centred hero (headline, subtitle, two buttons, then a screenshot box) and centres every other section too:

```html
<!doctype html>
<!-- breaks: ex-layout-centred-hero ex-layout-all-centred -->
<meta charset="utf-8">
<style>body{margin:0;font:16px/1.5 system-ui;text-align:center;background:#fafafa}section{padding:48px 16px}button{margin:4px;padding:10px 18px}.shot{height:160px;margin:24px auto 0;max-width:480px;background:#ddd}</style>
<section data-block="hero"><h1>Ship your roadmap in days</h1><p>The workspace for teams that move fast.</p><button>Get started</button><button>Learn more</button><div class="shot"></div></section>
<section data-block="more"><h2>Everything in one place</h2><p>Plans, tasks and notes, together.</p></section>
<section data-block="end"><h2>Start today</h2><p>No card needed.</p></section>
```

4. In `skills/fankeel-design/SKILL.md`, insert immediately before the paragraph that begins `**One way through the gate.**`:

```md
**A review before the gate.** When the mockup comes back and its lint is clean, dispatch
`subagent_type: fankeel:fankeel-render-reviewer` (its file pins `sonnet`) with the mockup's path as the
page, the ask, and the lint output; save its return under `.fankeel/build/task-<started>/mockup-review.md`.
`polish` goes back to `fankeel:fankeel-mockup` once with its fixes and is reviewed once more; `rework` is
asked of the user before anything is redrawn. The design's gate block carries one line,
`quality: <ship|polish|rework> — <file>`, and a gate with no such line is not ready to ask.
```

4b. In `skills/fankeel-design/SKILL.md`, directly after the `**A review before the gate.**` paragraph, add:

```md
Random and live data are the project's to seed. Where `render.json` declares no seed, suggest one once in the design (a seed or test flag that fixes the data); it never blocks build.
```

5. Run `node --test tests/render-design-review.test.js tests/skills.test.js tests/agents.test.js`; green (`tests/agents.test.js:245` counts exactly two `fankeel-mockup` dispatches in the design skill — the new paragraph names the mockup agent once as a send-back, so run it and, if it counts, reword to `the mockup agent`).
6. Print the live check for verify: `node -e "console.log('verify: dispatch fankeel:fankeel-render-reviewer on tests/fixtures/render-quality-bad.html; expect quality: polish naming ex-layout-centred-hero and ex-layout-all-centred')"`.
7. Commit `feat: design reviews the mockup before the gate`.
8. `node F:/ymlab/fankeel-dist/scripts/todo.js done design-7`
9. `node F:/ymlab/fankeel-dist/scripts/todo.js done render-gate` — Tasks 1–12 together are the umbrella: skip gone (1–3), detection (4), browser (5), load flow and stability (6), review (7–12).

## Task 13: 手機頁三個狀態的實頁截圖與 401 保留測試

**Files:**
- Modify: `.fankeel/render.json` — 加 `m-ask-sheet`、`m-undo`、`m-ask-empty`、`m-detail` 四頁，各帶 inline `act`
- Modify: `tests/fixtures/mobile-station.js` — `--empty-ask` 旗標（沒有等你的 gate）與詳情頁資料
- Test: `tests/station-mobile-compact-flow.test.js`

**Interfaces:**
- Consumes: Task 4 的 inline `act`；Task 6 讓 `--config` 每格走 `runAct` 並執行 `act`
- Produces: 四個 412 寬的 render.json 頁；fixture 指令 `node tests/fixtures/mobile-station.js --port 28891 --empty-ask`

**Dispatch:** implementer, sonnet — 選擇器與測試樣板都從既有檔案抄得到，計畫列出出處。

1. Write the failing test first. In `tests/station-mobile-compact-flow.test.js`, after the test `boot: the station going offline during the 5 s hold still sends the answer`, add (it mirrors that test; `boot`, `tap`, `submit`, `sheetForm`, `routed`, `reply`, `settle` are the file's own helpers):

```js
// red when: a 401 during the 5 s hold (the poll finds the phone unpaired) drops the held answer
test('boot: a 401 from the station during the 5 s hold still sends the answer', async () => {
    let unpaired = false;
    const page = boot({ hash: '#/ask', fetch: (url) => (unpaired && url === '/station/mobile.json' ? reply(401, 'pair this phone first') : routed(url)) });
    await settle();
    page.fire('click', tap({ 'data-action': 'open-gate', 'data-id': 'g1' }));
    page.fire('submit', submit(sheetForm('g1')));
    unpaired = true;
    page.fire('click', tap({ 'data-act': 'retry' }));
    await settle();
    assert.match(page.app.innerHTML, /data-block="m-pair/);
    for (let i = 0; i < 5; i++) page.second();
    assert.equal(page.posts(), 1, 'the answer goes out although the phone is sent to re-pair');
});
```

2. Run `node --test tests/station-mobile-compact-flow.test.js`. If it is green the path is covered and the test stays as the guard; if red, the gap is in `assets/station/mobile.js` `answer()`/`load()` (group E) — stop, keep the red test and report it, do not edit `mobile.js`.
3. In `tests/fixtures/mobile-station.js`: add `const EMPTY_ASK = process.argv.includes('--empty-ask');` beside `argPort`; in `labBody()` return `gates: EMPTY_ASK ? [] : [ …the existing gate… ]` and give `task('lab-gate-1', …)` `gate: !EMPTY_ASK, state: EMPTY_ASK ? 'running' : 'gate'`; update the header comment with the new flag and that the empty 等你 page is served on a second port (`--port 28891 --empty-ask`).
4. For the detail page, copy the `phone.json` object shape from `tests/station-mobile-compact-flow.test.js` (`M` and the object `P.screen` is given for the chat view) into the fixture as `phoneBody()`, and make `peerSend` in `tests/fixtures/mobile-station.js` answer a lab URL whose pathname is `/station/phone.json` with it (`lab-run-1`'s chat); the page url is http://127.0.0.1:28889/m#/m/lab/lab-run-1 . If the shape cannot be made to draw `data-block="m-detail-head"`, drop the `m-detail` page and write that into the commit body.
5. In `.fankeel/render.json`, add after `m-ask` (one page per line, as the file does), all with `"viewport": "412,900"` and the same `src` list as `m-ask`:

```json
    { "name": "m-ask-sheet", "url": "http://127.0.0.1:28889/m#/ask", "src": ["assets/station/mobile.js", "assets/station/mobile.css", "lib/mobile.js", "lib/peers.js", "scripts/station.js", "tests/fixtures/mobile-station.js"], "viewport": "412,900", "ready": "[data-action=\"open-gate\"]", "act": [{ "click": "button[data-action=\"open-gate\"]" }, { "wait": 300 }] },
    { "name": "m-undo", "url": "http://127.0.0.1:28889/m#/ask", "src": ["assets/station/mobile.js", "assets/station/mobile.css", "lib/mobile.js", "lib/peers.js", "scripts/station.js", "tests/fixtures/mobile-station.js"], "viewport": "412,900", "ready": "[data-action=\"open-gate\"]", "act": [{ "click": "button[data-action=\"open-gate\"]" }, { "click": "#gate-card input[type=\"radio\"]" }, { "click": "#gate-card button[data-action=\"answer\"]" }, { "wait": 200 }] },
    { "name": "m-ask-empty", "url": "http://127.0.0.1:28891/m#/ask", "src": ["assets/station/mobile.js", "assets/station/mobile.css", "lib/mobile.js", "lib/peers.js", "scripts/station.js", "tests/fixtures/mobile-station.js"], "viewport": "412,900" },
    { "name": "m-detail", "url": "http://127.0.0.1:28889/m#/m/lab/lab-run-1", "src": ["assets/station/mobile.js", "assets/station/mobile.css", "lib/mobile.js", "lib/peers.js", "scripts/station.js", "tests/fixtures/mobile-station.js"], "viewport": "412,900" },
```

   (the `m-ask-empty` page needs a second fixture on port 28891 — `render.json` has no comment syntax, so the command goes in the commit body.) The m-undo shot must land inside its five-second hold, which the 200 ms wait keeps.
6. Shoot them for real, with the two fixtures up, and read the PNGs next to the mockup of the phone redesign (find its path with `grep -rl m-ask-sheet docs/90-agent/records | head`):

```sh
node tests/fixtures/mobile-station.js &
node tests/fixtures/mobile-station.js --port 28891 --empty-ask &
node scripts/render.js --config --layout --a11y
```

   Expect `ok: true` for the four new cells; any `a11y` or layout finding on them goes in the commit body, not fixed here. Stop both fixtures.
7. Run `node --test tests/station-mobile-compact-flow.test.js tests/render-json-repo.test.js`; green (or the red 401 test kept, step 2).
8. Commit `test: phone ask sheet, undo toast, empty 等你 and detail are shot; a 401 in the hold still sends`.
9. `node F:/ymlab/fankeel-dist/scripts/todo.js done phone-shots-1`

## Coverage

| promise | task |
|---|---|
| render-gate — lib、scripts、agents、skills 仍有 7 檔含 render skipped — do now（architectural，需 design） | Task 1, Task 2, Task 3, Task 4, Task 5, Task 6, Task 12 |
| design-7 — SKILL.md 無 ship/polish/rework 審查結論 — do now（併入渲染審查升級） | Task 11, Task 12 |
| design-8 — agents/fankeel-mockup.md 無 data-state — do now（同上） | Task 10 |
| phone-shots-1 — .fankeel/render.json 無 open-gate 步驟 — do now | Task 13 |
| render-3 — render.js、layout.js 無 focus-visible／tap-target — do now（併入 render-gate） | Task 8 |
| render-4 — render.js 無 --stress — do now（併入 render-gate） | Task 9 |
| 拿掉 `Ruling: render skipped` 逃生口 | Task 1, Task 2, Task 3 |
| 三態前端偵測 | Task 4 |
| 瀏覽器探索 | Task 5 |
| 載入失敗流程（每格） | Task 6 |
| 動態內容穩定 | Task 6 |
| seed 是選擇性建議：render.json 沒宣告時，design 站建議一次，不擋 build | Task 12 |
| 截圖品質審查 | Task 11, Task 12 |
| 無障礙五項檢查 | Task 7, Task 8 |
| 資料密集頁壓力測試 | Task 7, Task 9 |
| mockup 過 gate 前品質審查 | Task 11, Task 12 |
| mockup 狀態要畫也要查 | Task 7, Task 10 |
| design-8 可加 dead-control、sample-data-thin | struck — 條目寫「可加」不是承諾；判決的 `state-missing` 改在 `--states` 探針查缺，見 Risks |
| 手機頁三個狀態實頁截圖 | Task 13 |
| 保留期間遇到 401、走重新配對的那條路徑，補測試 | Task 13 |
