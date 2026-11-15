---
status: design-intent
last_verified: 2026-11-16
---

# 分支離 main 多遠 — E 組：skill、規則與任務卡 Implementation Plan

**Goal:** 把 A、B、C 組做出的距離、併回、留在分支、快照 tag 接到主控會讀的地方：INIT 與 survey 的注入規則、land 與 fankeel 兩份 skill、任務卡。
**Architecture:** `lib/stages.js` 的 `INIT` 加一題工作線，survey 的 template 多一個 `branch:` 欄並帶進 `plain.risk`，兩處都在既有的大小上限內以位移換位置；`lib/taskcard.js` 的 `cardInputs` 讀 `d.land.gap`、`cardMd` 在各站表後印一行；land skill 第 6 步加三段（不在基底一律問、按距離問推送、主題線問快照 tag），fankeel skill 在 `onboard:` 段後加一段 `ask:` 的處理。
**Tech Stack:** Node >= 22.13（`package.json` `engines`），`node:test`，無新相依。
**Spec:** [2026-11-16-branch-gap-design.md](2026-11-16-branch-gap-design.md)
**Planned at:** 3b6a5ec12

本組的 spec 段落：§3 第六與第七點、§4 第二點的 skill 部分與第三、第四點、§6 第三點、§8。用到的別組名字全部出自索引 [2026-11-16-branch-gap-index.md](2026-11-16-branch-gap-index.md) 的 `## 共用介面`。

## Global Constraints

由 `node F:/ymlab/fankeel-dist/scripts/map.js`（map at HEAD 2890fa3ab）、`CONTRIBUTING.md`（本 repo 沒有 `CLAUDE.md`，`CONTRIBUTING.md:8` 說明約定寫在那裡）、`package.json` 與測試套件取出：

- Node `>=22.13`（`package.json` `engines.node`）；測試是 `node --test`，`npm test` 跑全部、`npm run test:fast` 跳過 `@slow`。不新增相依（`CONTRIBUTING.md:41`）。
- `lib/*.js` 是純函式、直接測；`lib/` 不碰 `scripts/` 或 `hooks/`（`CONTRIBUTING.md:20`）。
- 新測試檔要先 `git add` 才會被 `tests/source.test.js` 看見；每個匯出名都要有 importer（`CONTRIBUTING.md:24`）。
- skill 保持薄，不把別的 skill 的規則抄進來（`CONTRIBUTING.md:23`）。
- 版本號只用 `scripts/version.js` 動（`CONTRIBUTING.md:29`）：本組**不改** skill frontmatter 的 `version:`；`skills/fankeel-land/SKILL.md` 的 `last_verified: 2026-11-14` 也不改，`tests/worktree-land-order.test.js:32` 釘住它。
- 4 格縮排、單引號、`'use strict';` 開頭，照 `lib/taskcard.js` 與 `lib/stages.js` 既有寫法。
- 注入大小上限，全部是既有測試、照「位移不加大」的規則（`tests/render.test.js:590-596` 的註解）：
  - init block `sizeAtReference(out) < 1400`，含 station 行時也是（`tests/render.test.js:600`、`:612`、`:621`；`tests/weekly-questions.test.js:76`）。HEAD 量得 1238，含 station 1355。
  - 最大的一段注入 `< 3340`（`tests/render.test.js:528`），目前最大的是 survey，3324。
  - 每段 `prompt_bytes <= prompt_byte_budget`（`tests/stages.test.js:1266`）：survey 2748／2760。
  - `skills/registry.json` 要等於重新產生的結果（`tests/stage-registry.test.js:21`）；本組不擁有它，所以 survey 的改動必須**位元組數不變**（2748 不動），registry 才不用重產。
- `docs/90-agent/reference/enforcement.md` 每條 stage 規則一列，以 `<stage>.<index>` 為鍵、以規則前五個字為開頭（`tests/enforcement.test.js:20-49`）；本組不擁有它，所以 survey 規則**不增、不刪、不換順序、前五個字不動**。`INIT` 不在 `STAGES` 裡，不受此限。
- 釘住既有文字的測試（改動不可打破）：
  - `tests/skills.test.js:1178-1188`：land skill `## 6. The menu` 段要含 `**Before the menu, the profile.**`、`task.js profile show`、`land.integration`、`land.push`、`the menu below is for a project that has not answered`。
  - `tests/worktree-land-order.test.js:26-33`、`:57`、`tests/worktree-docs.test.js:14`、`tests/land-ci.test.js`：land skill 第 7 步 worktree 段的句子；本組不動第 7 步。
  - `tests/stages.test.js:598`（`Scope from the tree before the first term`）、`tests/render.test.js:582`（`one workflow, every path:line checked`）、`tests/render.test.js:779/836/858`（survey 有一條以 `Read whatever documents` 開頭）、`tests/stages.test.js:422`（`planned but not built`）、`tests/stages.test.js:67`（`unknown: <needs confirming, or "none">`）、`tests/stages.test.js:718` 與 `tests/survey-user-map.test.js:31`（ratchet 那條整句）、`tests/stages.test.js:336-347`（最後一條以 `Output: ` 開頭並含 `one line per`）。
  - `tests/render.test.js:641-642`：INIT 的 `## Ready` 與 patrol 兩句；`tests/render.test.js:625`：URLs 那條整句；`tests/weekly-questions.test.js:69-72`：weekly 那條；`tests/stages.test.js:654-656`：INIT 至少 3 條、每條 > 20 字、含 `TODO.md`。
- skill 大小上限（`tests/skill-size.test.js:17-21`）：`fankeel` 38400（HEAD 38381 位元組）、`fankeel-land` 28500（HEAD 28482）。本組要加的文字超過兩者的餘裕，`tests/skill-size.test.js` 歸本組（索引 E 列 owns），Task 3 Step 6 把兩個上限改成加完後量到的數往上取百：`fankeel` 38900、`fankeel-land` 30200。

## Risks

- Task 3 Step 6 的新上限 30200／38900 是以 HEAD ce2a5d4ab 的 28482／38381 位元組加上本計畫的段落算出的（加完 30146／38843）— Task 3 — 若 away-stuck 或別組先動了這兩份 skill，Step 1 量到的位元組會不同；那時以 Step 5 量到的數往上取百，不刪別人的段落來騰位置。
- away-stuck（task-20261115T080608）的 D 組在本組之前改 `lib/stages.js`，行號與某些字串可能已變 — Task 1 — 以 `const INIT = [` 與 `name: 'survey'` 定位，不用行號；先跑 Step 1 的量測指令，把四個數字（init、init+station、survey 最大注入、survey `prompt_bytes`）與本計畫寫的 1238／1355／3324／2748 比；不同就以量到的數重算餘裕，survey 的 `prompt_bytes` 仍須與改前相同。
- 本計畫要替換的舊字串若被 away-stuck 改過，`Edit` 會找不到 — Task 1 — 先 `Grep` 每一個舊字串；找不到就停下回報那一句，不自行改寫。
- land skill 引用的 `land.js merge --branch`、`land.js tag`、`task.js land stay`、`task.js land merge --from`、`push: ask` 行由 B、C 組實作；`tests/skills-cli.test.js` 會核對 skill 裡出現的旗標確實被 script 接受 — Task 3 — 先 `Grep` `scripts/land.js` 有 `--branch` 與 `'tag'`、`scripts/task.js` 有 `'stay'` 與 `--from`；沒有就是 B 或 C 還沒 land，停下等。
- 注入的 land 規則來自 `lib/profile.js` 的 `landClause`，A 組把它改成在 `— do that, say so, skip the menu` 之後多 `, except off the base branch with no worktree: ask`（索引 `## 共用介面` 的 `landClause` 列），所以注入的規則與 land skill 第 6 步新段落說同一件事 — Task 3 — 本組不改 `lib/profile.js`；Step 1 的 grep 一併確認 A 組那句已在。
- `docs/02-architecture/pipeline.md` 的 `landClause` 引句在 HEAD 是 `:534-537`，但 away-stuck 的 F 組也改這個檔，行號可能已移 — Task 1 — Step 6 以句子 `` `landClause` fills it with `` 定位，不用行號；那句的舊字串找不到就停下回報，不自行改寫。`tests/` 沒有任何測試釘住這句（`tests/render.test.js:286-300`、`tests/pipeline-doc.test.js:99-113` 只核對 build 區塊的規則，`tests/pipeline-doc.test.js:19-27` 的 land 錨點是 `Option one stands the task down`，`tests/inflight-text.test.js:50-53`、`tests/users-doc.test.js:24-32`、`tests/docs-audit.test.js:729` 看的是別段），所以改它不會打破測試，也沒有測試會抓到它沒改。
- `cardMd` 的各站表後若直接接一行非表格文字，GFM 會把它當成表格的一列 — Task 2 — 那一行前面先推一個空字串。

## Task 1: INIT 問工作線、survey 抄距離行

**Files:**
- Modify: `lib/stages.js` — `INIT` 陣列的第二、四、六條與 `INIT_TEMPLATE` 的第二行；`STAGES` 裡 `name: 'survey'` 的兩條規則與 template 加一行
- Modify: `docs/02-architecture/pipeline.md:534-537` — `landClause` 引的有答案字串補上 `, except off the base branch with no worktree: ask`，Step 6
- Read: `lib/render.js` — `renderInit`、`render`、`sizeAtReference`、`REFERENCE_ROOT`
- Read: `tests/render.test.js` — 上限測試的寫法（`:455-530`、`:595-630`）
- Read: `lib/stage-registry.js` — `buildRegistry`、`promptBytes`
- Read: `skills/registry.json` — survey 的 `prompt_bytes`（2748），改後必須相同
- Read: `docs/90-agent/reference/enforcement.md` — survey 各列的前五字，改後必須相同
- Test: `tests/stages-branch.test.js`

**Interfaces:**
- Consumes: `branch.limit` — `lib/profile.js` `KEYS['branch.limit']`，自由值 `<天>d,<筆>`（A 組）；規則只寫鍵名，不讀值
- Consumes: `branch.theme` — `lib/profile.js` `KEYS['branch.theme']`，逗號分隔 `<分支>@<YYYY-MM-DD>`（A 組）；規則只寫鍵名
- Consumes: `landClause` — `lib/profile.js` `landClause(values) → string`，有 land 答案時多 `, except off the base branch with no worktree: ask`（A 組）；本組只把 pipeline.md 引的字串改成它，不呼叫
- Consumes: `task.js start` — 不開 worktree 時 stdout 多一行 `line(g)`，即 `branch: <branch> → <base>  領先 …` 或 `branch: <branch>  沒推 N`（C 組）；survey template 的 `branch:` 欄抄這一行
- Produces: none

**Dispatch:** implementer, sonnet — 字串都已量好寫在計畫裡，工作是照抄與跑量測。

1. 先量現況，記下四個數（預期 1238、1355、3324、2748；不同就照 Risks 第二條處理）：

```bash
cd F:/ymlab/fankeel && node -e "
const r=require('./lib/render.js');const S='aaaaaaaa-1111-2222-3333-444444444444';
console.log('init',r.sizeAtReference(r.renderInit({sessionId:S})));
console.log('init+st',r.sizeAtReference(r.renderInit({sessionId:S,station:{file:'C:/Users/you/.claude/fankeel/station.html',live:2,stale:8,down:131}})));
const {buildRegistry}=require('./lib/stage-registry.js');console.log('survey prompt_bytes',buildRegistry('.').stages.find(s=>s.name==='survey').prompt_bytes);"
node --test --test-name-pattern="readable size" tests/render.test.js 2>&1 | grep "compacted:"
```

2. Write the failing test. 建立 `tests/stages-branch.test.js`：

In `tests/stages-branch.test.js`, the whole file:

```js
'use strict';

// docs/90-agent/plans/2026-11-16-branch-gap-design.md §4: init asks once for the working line and how often
// it returns to main (written as branch.limit / branch.theme), and survey copies task.js start's distance
// line into its report and the gate's plain.risk. Both ride blocks that are capped; the caps are asserted
// where they live (tests/render.test.js, tests/stages.test.js, tests/stage-registry.test.js), and the
// numbers here are the ones this change was measured against.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { INIT, INIT_TEMPLATE, byName, templateFor } = require('../lib/stages.js');
const { renderInit, sizeAtReference } = require('../lib/render.js');

const ROOT = path.join(__dirname, '..');
const MINE = 'aaaaaaaa-1111-2222-3333-444444444444';
const STATION = { file: 'C:/Users/you/.claude/fankeel/station.html', live: 2, stale: 8, down: 131 };

test('init asks the working line and how often it returns to main, once per project, into branch.limit and branch.theme', () => {
    const rule = INIT.find((r) => r.includes('branch.limit'));
    assert.ok(rule, 'no INIT rule names branch.limit');
    assert.match(rule, /^AskUserQuestion, never prose: project if several, task;/);
    assert.match(rule, /no `branch\.limit` in `\.fankeel\/profile\.json`/, 'asked only while the project has not answered');
    assert.match(rule, /working line, how often back to main/);
    assert.match(rule, /`profile set branch\.limit`\/`branch\.theme`/);
    assert.ok(!INIT.some((r) => r.includes('the root holds several')), 'the old project rule is still there beside the new one');
});

test('init stays under its cap with the question, with and without a station line', () => {
    assert.ok(sizeAtReference(renderInit({ sessionId: MINE })) < 1400);
    assert.ok(sizeAtReference(renderInit({ sessionId: MINE, station: STATION })) < 1400);
    assert.match(INIT_TEMPLATE, /^<TODO clusters, or recent commits>$/m);
});

test('survey copies task.js start\'s branch: line into the report and plain.risk', () => {
    assert.match(templateFor('survey'), /^branch: <start's branch: line\|none>, also plain\.risk$/m);
    const before = templateFor('survey').split('\n');
    assert.ok(before.indexOf('branch: <start\'s branch: line|none>, also plain.risk') < before.indexOf('class: <class> — <why>'), 'the line sits above class:');
});

test('survey paid for the line inside its own rules: same rule count, same openings, same prompt bytes', () => {
    const rules = byName('survey').rules;
    assert.equal(rules.length, 8);
    assert.ok(rules.includes('Read whatever documents this area; say if code differs.'));
    assert.ok(rules.some((r) => r.startsWith('Scope from the tree before the first term. Capped scan: `--all`; truncated: `--root`;')));
    const { buildRegistry } = require('../lib/stage-registry.js');
    const now = buildRegistry(ROOT).stages.find((s) => s.name === 'survey').prompt_bytes;
    const was = JSON.parse(fs.readFileSync(path.join(ROOT, 'skills', 'registry.json'), 'utf8')).stages.find((s) => s.name === 'survey').prompt_bytes;
    assert.equal(now, was, 'survey bytes moved; skills/registry.json would need regenerating');
});
```

3. Run it and watch it fail:

```bash
cd F:/ymlab/fankeel && git add tests/stages-branch.test.js && node --test tests/stages-branch.test.js
```

預期：第一、三、四個 test 失敗（沒有 `branch.limit` 的 INIT 規則、沒有 `branch:` 欄、survey 規則仍是舊字），第二個在 template 那句失敗。

4. Write the minimal implementation in `lib/stages.js`. 以 `const INIT = [` 定位，把整個陣列換成下面這樣（第一、三、五條不動，第二條只改 `other headings or none:` 為 `else`，第四條換掉，第六條刪去括號）：

In `lib/stages.js`, the `INIT` array becomes:

```js
const INIT = [
    'Run `{{ORIENT}}`, show its output.',
    'Read the TODO: `orient`\'s `todo:`/`TODO.md`. `## Ready` is no option — the patrol builds it; `## Needs a decision` offers what it lists, one option each, the rest through Other; the last option is always the patrol, labelled `TODO 全表盤點`, on `survey,plan,build,verify,land`, whenever `orient` prints it; else cluster by hand, never per bullet; no TODO: the commits.',
    '「某週週報提到的問題」: `<plugin>/scripts/weekly.js questions --grep <詞>` finds it; give it to `start`.',
    'AskUserQuestion, never prose: project if several, task; no `branch.limit` in `.fankeel/profile.json`: working line, how often back to main → `profile set branch.limit`/`branch.theme`.',
    'URLs: own line or `<…>`, never before CJK text or full-width punctuation.',
    'Then `{{TASK}} start` and begin the route\'s first stage in the same turn.',
];
```

In `lib/stages.js`, inside `INIT_TEMPLATE`, the second line becomes:

```js
    '<TODO clusters, or recent commits>',
```

In `lib/stages.js`, in the `name: 'survey'` entry's `rules`, replace the rule that starts `Read whatever documents` with:

```js
            'Read whatever documents this area; say if code differs.',
```

In `lib/stages.js`, in the same `rules`, replace the rule that starts `Scope from the tree before the first term.` with:

```js
            'Scope from the tree before the first term. Capped scan: `--all`; truncated: `--root`; `skipped:` paths to one reader, counts reported. Wide reading or no match: one `fankeel-reader` per lens, one workflow, every path:line checked before it returns.',
```

In `lib/stages.js`, in the survey `template`, insert one line between `'considerations: stops=<class|none>; away=<y|n>; neighbours=<path|none>',` and `'class: <class> — <why>',`:

```js
            'branch: <start\'s branch: line|none>, also plain.risk',
```

這三處 survey 改動合起來位元組數為 0（新 template 行 +53 含換行；Scope 規則 −49，舊句裡的 `’` 是 3 位元組；Read 規則 −4）、字元數 +2；INIT 合起來 +34 字元。

5. Run it and watch it pass, then the neighbours that pin the same text:

```bash
cd F:/ymlab/fankeel && node --test tests/stages-branch.test.js tests/render.test.js tests/stages.test.js tests/enforcement.test.js tests/stage-registry.test.js tests/weekly-questions.test.js tests/survey-user-map.test.js
```

全綠；`render.test.js` 的 diagnostic 應印 `survey at 3326` 左右、`init+st` 1389 左右。任一上限測試紅了：不放寬上限，回報量到的數。

6. The architecture page quotes `landClause`'s answered string; make it say what A 組's string now says. In `docs/02-architecture/pipeline.md`, locate the sentence by `` `landClause` fills it with `` (not by line number — Risks), and replace these three lines:

```md
`lib/profile.js`'s `landClause` fills it with `profile: land merge, no push —
do that, say so, skip the menu` when the profile already answered, or `no
land answer in the profile: open the menu` when it has not, and
```

In `docs/02-architecture/pipeline.md`, those three lines become these four:

```md
`lib/profile.js`'s `landClause` fills it with `profile: land merge, no push —
do that, say so, skip the menu, except off the base branch with no worktree:
ask` when the profile already answered, or `no land answer in the profile:
open the menu` when it has not, and
```

The line above (`` `land`'s own rules carry ``) and the one below (`` `lib/render.js`'s `subsFor` fills ``) stay as they are. Check:

```bash
cd F:/ymlab/fankeel && node -e "const t=require('fs').readFileSync('docs/02-architecture/pipeline.md','utf8').replace(/\s+/g,' ');if(!t.includes('skip the menu, except off the base branch with no worktree: ask\` when the profile already answered'))process.exit(1);console.log('ok')" && node --test tests/pipeline-doc.test.js tests/render.test.js
```

7. Commit:

```bash
cd F:/ymlab/fankeel && git add lib/stages.js tests/stages-branch.test.js docs/02-architecture/pipeline.md && git commit -m "feat: init asks the working line; survey carries the branch line" -m "- INIT asks once for branch.limit/branch.theme, paid for inside the init cap — lib/stages.js
- survey template gains branch:, byte-neutral against its rules — lib/stages.js
- pipeline page quotes landClause's off-base clause — docs/02-architecture/pipeline.md
- tests pin both — tests/stages-branch.test.js" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 2: 任務卡印收尾時的距離

**Files:**
- Modify: `lib/taskcard.js` — `cardInputs` 的回傳多 `gap`；`cardMd` 在各站表後印一行
- Read: `tests/card-md.test.js` — `DATA` fixture 與 `cardMd` 的呼叫形狀（傳入的物件沒有 `gap`）
- Read: `tests/tmp.js` — 暫存目錄 helper
- Test: `tests/taskcard-gap.test.js`

**Interfaces:**
- Consumes: `d.land.gap` — session 紀錄 `d.land.gap = { ahead: number, behind: number, days: number, unpushed: number | null }`；`gap()` 回 `null` 時沒有這個欄位（C 組）
- Produces: `cardInputs(...).gap` — `{ ahead: number, behind: number, unpushed: number | null } | null`，只在本檔內由 `cardMd` 讀

**Dispatch:** implementer, sonnet — 兩處各幾行，計畫附全文。

1. Write the failing test.

In `tests/taskcard-gap.test.js`, the whole file:

```js
'use strict';

// docs/90-agent/plans/2026-11-16-branch-gap-design.md §8: the card reads d.land.gap, written by
// task.js land, and says after the 各站 table how far the branch was from base when the task landed —
// 領先, 落後, 沒推. An entry from before the field existed says nothing.

const test = require('node:test');
const assert = require('node:assert/strict');
const tmp = require('./tmp.js');
const { cardInputs, cardMd } = require('../lib/taskcard.js');

const T0 = Date.parse('2026-11-16T01:00:00.000Z');
const M = 60000;
const entry = (land) => ({
    task: '分支距離',
    started: '2026-11-16T01:00:00.000Z',
    route: ['build', 'land'],
    moves: [['build', T0], ['land', T0 + 30 * M]],
    land: Object.assign({ integration: 'stay', branch: 'feat/x', at: new Date(T0 + 40 * M).toISOString() }, land),
});
const inputs = (data) => cardInputs(tmp('fankeel-card-gap-'), tmp('fankeel-card-gap-git-'), 'aaaaaaaa-1111', data, () => '');

test('cardInputs reads d.land.gap as the three numbers the card prints', () => {
    const got = inputs(entry({ gap: { ahead: 667, behind: 13, days: 8, unpushed: 1395 } }));
    assert.deepEqual(got.gap, { ahead: 667, behind: 13, unpushed: 1395 });
});

test('cardMd: one line after the 各站 table, a blank line before it so markdown keeps it out of the table', () => {
    const text = cardMd(inputs(entry({ gap: { ahead: 667, behind: 13, days: 8, unpushed: 1395 } })));
    assert.match(text, /\| land \| 2026-11-16 \| 10m \| — \| \[land\.md\]\(land\.md\) \|\n\n收尾距離：領先 667、落後 13、沒推 1395\n\n## 攔截/);
});

test('an unpushed count git could not give prints ?', () => {
    const text = cardMd(inputs(entry({ gap: { ahead: 2, behind: 0, days: 1, unpushed: null } })));
    assert.match(text, /^收尾距離：領先 2、落後 0、沒推 \?$/m);
});

test('an entry with no gap, or a malformed one, shows nothing', () => {
    for (const land of [{}, { gap: null }, { gap: { ahead: '3', behind: 1, unpushed: 0 } }, { gap: { ahead: -1, behind: 0, unpushed: 0 } }]) {
        const got = inputs(entry(land));
        assert.equal(got.gap, null, JSON.stringify(land));
        assert.doesNotMatch(cardMd(got), /收尾距離/);
    }
    const bare = { task: 't', ask: '', tasks: null, decisions: [], rows: [], intercepts: { total: 0, byRule: [] }, commits: [], files: [] };
    assert.doesNotMatch(cardMd(bare), /收尾距離/, 'a caller that never set gap, as tests/card-md.test.js does');
});
```

2. Run it and watch it fail:

```bash
cd F:/ymlab/fankeel && git add tests/taskcard-gap.test.js && node --test tests/taskcard-gap.test.js
```

預期：前三個 test 失敗（`got.gap` 是 `undefined`、沒有 `收尾距離` 行）；第四個的 `assert.equal(got.gap, null)` 也失敗。

3. Write the minimal implementation.

In `lib/taskcard.js`, directly above the comment line `// Everything the card says, read once.`, add:

```js
// d.land.gap as task.js land wrote it (branch-gap design §8): the three numbers the card prints, or null for
// an entry from before the field, or one whose numbers are not counts.
function gapOf(land) {
    const g = land && land.gap;
    if (!g || typeof g !== 'object') return null;
    const count = (v) => Number.isInteger(v) && v >= 0;
    if (!count(g.ahead) || !count(g.behind) || !(g.unpushed === null || count(g.unpushed))) return null;
    return { ahead: g.ahead, behind: g.behind, unpushed: g.unpushed };
}

```

In `lib/taskcard.js`, in `cardInputs`'s returned object, after the line `commitsError,`, add:

```js
        gap: gapOf(d.land),
```

In `lib/taskcard.js`, in `cardMd`, directly after the line `for (const r of c.rows) out.push('| ' + r.stage + ...` (the table rows) and before `out.push('', '## 攔截', '');`, add:

```js
    if (c.gap) out.push('', '收尾距離：領先 ' + c.gap.ahead + '、落後 ' + c.gap.behind + '、沒推 ' + (c.gap.unpushed == null ? '?' : c.gap.unpushed));
```

4. Run it and watch it pass, with the card's existing tests:

```bash
cd F:/ymlab/fankeel && node --test tests/taskcard-gap.test.js tests/card-md.test.js tests/gatepage-records.test.js
```

5. Commit:

```bash
cd F:/ymlab/fankeel && git add lib/taskcard.js tests/taskcard-gap.test.js && git commit -m "feat: task card shows the branch gap at land" -m "- cardInputs reads d.land.gap; cardMd prints 收尾距離 after 各站 — lib/taskcard.js
- tests: gap, ? for unknown unpushed, none for old entries — tests/taskcard-gap.test.js" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 3: land 與 fankeel skill 照距離問

**Files:**
- Modify: `skills/fankeel-land/SKILL.md` — `## 6. The menu` 在 `**Before the menu, the profile.**` 段之後加三段
- Modify: `skills/fankeel/SKILL.md` — `## On `/fankeel`` 裡 `onboard:` 那段之後加一段
- Modify: `tests/skill-size.test.js` — `CAPS['fankeel']` 38400 → 38900、`CAPS['fankeel-land']` 28500 → 30200，Step 6
- Read: `tests/skills.test.js` — `:1178-1188` 釘住的 §6 句子
- Read: `tests/skills-cli.test.js` — skill 裡的旗標要被 script 接受
- Test: `tests/skill-branch.test.js`

**Interfaces:**
- Consumes: `land.js merge --branch` — `node scripts/land.js merge --branch <b> --session <id> [--root <dir>]`；髒樹 exit 1 印 `land.js: uncommitted in <repo>: <n> files — nothing merged`；衝突 exit 1 印 `conflict <檔> <檔>…` 與 `land.js: merge aborted, back on <b>`；成功 exit 0 印 `<base 舊 sha>..<新 sha>`（B 組）
- Consumes: `land.js tag` — `node scripts/land.js tag [--name <n>] --session <id> [--root <dir>]`；成功 exit 0 印 `land.js: tagged <name> at <sha 前 8 碼>`（B 組）
- Consumes: `task.js land stay` — `node scripts/task.js land stay --session <id>`，第一行 `land: stay on <branch>`（C 組）
- Consumes: `task.js land merge --from` — `node scripts/task.js land merge --from <b> --session <id>`；不在基底且沒 `--from` 時 exit 1，第一行 `land: <branch> is not <base> — nothing was merged`（C 組）
- Consumes: `task.js land` — 每次成功多一行 `line(g)`，`over(g, …)` 非 `null` 且 `g.unpushed > 0` 時再一行 `push: ask — <over 的字串>，沒推 <unpushed>`（C 組，「`task.js land` 的距離輸出」）
- Consumes: `task.js start` — `line(g)` 之後、分支不在基底也不在 `branch.theme` 時一行 `ask: 切回 <base> 或疊在 <branch> 上`（C 組，「`task.js start` 的分支」）
- Consumes: `branch.theme` — `KEYS['branch.theme']`，`task.js profile show` 印它（A 組）
- Consumes: `landClause` — `lib/profile.js` `landClause(values) → string`，有 land 答案時多 `, except off the base branch with no worktree: ask`（A 組）；本組只核對字串在，不呼叫
- Consumes: `stay` — `d.land.integration` 的值 `'stay'`（A 組定義、C 組寫入）
- Produces: none

**Dispatch:** implementer, sonnet — 段落全文在計畫裡，工作是插入、量位元組、跑測試。

1. 先確認 B、C 已 land（Risks 第四條）：

```bash
cd F:/ymlab/fankeel && grep -c -e "--branch" -e "'tag'" scripts/land.js; grep -c -e "'stay'" -e "--from" scripts/task.js; grep -c "except off the base branch with no worktree: ask" lib/profile.js; wc -c skills/fankeel-land/SKILL.md skills/fankeel/SKILL.md
```

三個計數都要大於 0（第三個是 A 組的 `landClause`）；記下兩份 skill 的位元組數（HEAD 是 28482、38381）。

2. Write the failing test.

In `tests/skill-branch.test.js`, the whole file:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

// The skill half (design §3 bullets six and seven, §4 bullet two, §6 bullet three): off base with no
// worktree the profile's land answer does not count; a push: ask line is one question; a theme line's
// merge asks for a snapshot tag; task.js start's ask: line is one question and switches only a clean tree.
const skill = (name) => fs.readFileSync(path.join(ROOT, 'skills', name, 'SKILL.md'), 'utf8');
const flat = (s) => s.replace(/\s+/g, ' ');

test('fankeel-land §6: off the base with no worktree, the profile does not count and the user is asked', () => {
    const six = /## 6\. The menu\r?\n([\s\S]*?)\r?\n## 7\./.exec(skill('fankeel-land'));
    assert.ok(six, 'section 6 is not where this test looks for it');
    const t = flat(six[1]);
    assert.match(t, /the menu below is for a project that has not answered/, 'the profile-first sentence tests/skills.test.js pins is gone');
    assert.match(t, /\*\*Off the base with no worktree, the profile does not count\.\*\*/);
    assert.match(t, /`land\.integration` and `land\.push` answer nothing: ask with AskUserQuestion — `併回 <base>`, `留在 <branch>` and the pause\./);
    assert.match(t, /`land: <branch> is not <base> — nothing was merged`/);
    assert.match(t, /`node <plugin>\/scripts\/land\.js merge --branch <branch> --session <id>`/);
    assert.match(t, /`node <plugin>\/scripts\/task\.js land merge --from <branch> --session <id>`/);
    assert.ok(t.indexOf('land.js merge --branch') < t.indexOf('task.js land merge --from'), 'the merge runs before it is recorded');
    assert.match(t, /`land\.js: uncommitted in <repo>: <n> files — nothing merged`/);
    assert.match(t, /`land\.js: merge aborted, back on <branch>`/);
    assert.match(t, /`node <plugin>\/scripts\/task\.js land stay --session <id>` \(`land: stay on <branch>`\)/);
});

test('fankeel-land §6: push is asked only on a push: ask line, and land.push does not answer it', () => {
    const t = flat(skill('fankeel-land'));
    assert.match(t, /\*\*Push, by the distance\.\*\*/);
    assert.match(t, /A `push: ask — <reason>，沒推 <n>` line under it is one AskUserQuestion, 「推所有遠端？」, whatever `land\.push` says; yes runs `git push <remote> HEAD` for each name `git remote` prints\./);
    assert.match(t, /No `push: ask` line: say the `branch:` line, and `land\.push` decides as before\./);
});

test('fankeel-land §6: a theme line\'s merge asks once for a snapshot tag; nothing else asks', () => {
    const t = flat(skill('fankeel-land'));
    assert.match(t, /\*\*A snapshot tag, for a theme line\.\*\*/);
    assert.match(t, /merged is one `branch\.theme` declares \(`task\.js profile show`\), ask once, 「打快照 tag？」/);
    assert.match(t, /`node <plugin>\/scripts\/land\.js tag --session <id>` \(`land\.js: tagged <name> at <sha>`\)/);
    assert.match(t, /Nothing else asks;/);
});

test('fankeel: task.js start\'s ask: line is one question, and 切回 needs a clean tree', () => {
    const t = flat(skill('fankeel'));
    assert.match(t, /When `task\.js start` prints `ask: 切回 <base> 或疊在 <branch> 上` under its `branch:` line, ask once with AskUserQuestion before survey/);
    assert.match(t, /切回 switches only on a clean tree — `git status --porcelain` empty, then `git switch <base>`; otherwise say `<n> 個未提交的檔，沒切` and stay\./);
    assert.match(t, /A `branch:` line with no `ask:` — on the base, or a line `branch\.theme` declares — is said, not asked\./);
    assert.ok(t.indexOf('prints an `onboard:` line') < t.indexOf('prints `ask: 切回'), 'the ask: paragraph follows the onboard: one');
});
```

3. Run it and watch it fail:

```bash
cd F:/ymlab/fankeel && git add tests/skill-branch.test.js && node --test tests/skill-branch.test.js
```

預期：四個 test 全紅（兩份 skill 都還沒有新段落）。

4. Write the minimal implementation.

In `skills/fankeel-land/SKILL.md`, in `## 6. The menu`, after the paragraph that ends `the menu below is for a project that has not answered.` and before `Present exactly these, and wait.`, insert (a blank line on each side):

```md
**Off the base with no worktree, the profile does not count.** Where step 5
found no worktree and `git branch --show-current` is not the base,
`land.integration` and `land.push` answer nothing: ask with AskUserQuestion —
`併回 <base>`, `留在 <branch>` and the pause. `task.js land merge` refuses here
anyway, `land: <branch> is not <base> — nothing was merged`. 併回 runs
`node <plugin>/scripts/land.js merge --branch <branch> --session <id>`
(`<old>..<new>`), the full suite on `<base>`, then
`node <plugin>/scripts/task.js land merge --from <branch> --session <id>`; a red
suite takes step 7's red steps. `land.js: uncommitted in <repo>: <n> files — nothing merged`,
or `conflict <paths>` and `land.js: merge aborted, back on <branch>`: nothing
was merged; say which, and ask again. 留在 runs
`node <plugin>/scripts/task.js land stay --session <id>` (`land: stay on <branch>`);
step 7 then has only the push.

**Push, by the distance.** `task.js land` prints its `branch:` line every time.
A `push: ask — <reason>，沒推 <n>` line under it is one AskUserQuestion,
「推所有遠端？」, whatever `land.push` says; yes runs `git push <remote> HEAD`
for each name `git remote` prints. No `push: ask` line: say the `branch:` line,
and `land.push` decides as before.

**A snapshot tag, for a theme line.** When the branch `land.js merge --branch`
merged is one `branch.theme` declares (`task.js profile show`), ask once,
「打快照 tag？」, after the suite on `<base>` is green; yes runs
`node <plugin>/scripts/land.js tag --session <id>`
(`land.js: tagged <name> at <sha>`). Nothing else asks; a tag the user asks
for is the same command.
```

In `skills/fankeel/SKILL.md`, in `## On `/fankeel``, after the paragraph that starts `When \`task.js start\` prints an \`onboard:\` line` and ends `reads them as the present.`, insert (a blank line on each side):

```md
When `task.js start` prints `ask: 切回 <base> 或疊在 <branch> 上` under its
`branch:` line, ask once with AskUserQuestion before survey: `切回 <base>`,
`疊在 <branch> 上` and the pause. 切回 switches only on a clean tree —
`git status --porcelain` empty, then `git switch <base>`; otherwise say
`<n> 個未提交的檔，沒切` and stay. A `branch:` line with no `ask:` — on the
base, or a line `branch.theme` declares — is said, not asked.
```

兩份 skill 的 frontmatter（`version:`、`last_verified:`）都不動。

5. Run it and watch it pass, with the tests that pin these two skills:

```bash
cd F:/ymlab/fankeel && node --test tests/skill-branch.test.js tests/skills.test.js tests/skills-cli.test.js tests/worktree-land-order.test.js tests/worktree-docs.test.js tests/land-ci.test.js tests/stages.test.js && wc -c skills/fankeel-land/SKILL.md skills/fankeel/SKILL.md
```

6. The skill caps. Step 5 的 `wc -c` 應是 land 30146、fankeel 38843（Risks 第一條：不同就以量到的數往上取百）。In `tests/skill-size.test.js`, the `fankeel` line:

```js
    'fankeel': 38900, // measured after the 2026-11-08 slim moves (skill-slim-detail-design); raised by the TODO title format line (11-13 todo-gap), then the ask: 切回 paragraph (11-16 branch-gap E)
```

In `tests/skill-size.test.js`, the `fankeel-land` line:

```js
    'fankeel-land': 30200,// raised by the base-red paragraph (land-14), then the background full suite (neighbour-wait, 2026-11-10), then the land.archivePlan cited sentence (11-10), then the **Processes.** paragraph for land.js clean (11-11 land-close-residue) and its printed lines (audit), then the worktree land order (11-13 todo-patrol-three), then the TODO title format line (11-13 todo-gap), then the tune.js serve kind and the plugin-only left line in **Processes.** (11-15 stall-watch), then the rejected.js list/filter/add steps in the retro paragraph (11-15 todo-sweep C retro-2), then the off-base, push-by-distance and snapshot-tag paragraphs in step 6 (11-16 branch-gap E)
```

然後跑：

```bash
cd F:/ymlab/fankeel && node --test tests/skill-size.test.js
```

7. Commit:

```bash
cd F:/ymlab/fankeel && git add skills/fankeel-land/SKILL.md skills/fankeel/SKILL.md tests/skill-size.test.js tests/skill-branch.test.js && git commit -m "docs: land and start skills ask by the branch distance" -m "- land step 6: off base with no worktree always asks; push on push: ask; snapshot tag for a theme line — skills/fankeel-land/SKILL.md
- /fankeel: ask: 切回 is one question, clean tree only — skills/fankeel/SKILL.md
- tests pin the paragraphs — tests/skill-branch.test.js
- caps: fankeel 38900, fankeel-land 30200 — tests/skill-size.test.js" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Coverage

| promise | task |
|---|---|
| land skill 第 6 步：專案根不在基底分支又沒有 worktree 時，**`land.integration` 的預設不算數**，一律用 AskUserQuestion 問「併回 main／留在分支」；選併回才跑上面兩步。 | Task 3 |
| 超過 `branch.limit`（或主題線到期）且 `unpushed > 0` 時，land skill 問「推所有遠端？」，答是就對 `git remote` 列出的每一個都 `git push`；沒超過只印距離行。`land.push` 的預設在這題同樣不算數。 | Task 3 |
| 不在基底、且這條分支不在 `branch.theme` 裡時，輸出多一行 `ask: 切回 <base> 或疊在 <分支> 上`；fankeel skill 說主控看到這行就 AskUserQuestion 問一次。選切回：工作樹乾淨才 `git switch <base>`，不乾淨就說出未提交的檔數、不切。宣告過的主題線只印距離行、不問。 | Task 3（skill 部分；`ask:` 行本身是 C 組） |
| survey 的規則（`lib/stages.js`）要求 survey 報告抄進那條距離行，gate 的 `plain.risk` 帶它。 | Task 1 |
| INIT 規則（`lib/stages.js:162`）加一題：工作線是哪條、多久回 main 一次；答案寫成 `branch.limit` 與 `branch.theme`。 | Task 1 |
| land skill：併回的分支是 `branch.theme` 宣告過的主題線時，問一次「打快照 tag？」；其餘情況不問，使用者自己說要才打。 | Task 3 |
| `lib/taskcard.js:245` 讀 `d.land.gap`，任務卡在收尾那行後面加「領先／落後／沒推」三個數；沒有 `gap` 的舊條目不顯示。 | Task 2 |
| `gap(dir)` 回 `{ branch, base, ahead, behind, days, unpushed, remotes }`；不是 git repo 回 `null`，從不 throw。 | struck — A 組 |
| `base` 的認法從 `scripts/task.js:1771` 的 `onBase` 抽出成 `baseOf(dir)` | struck — A、C 組 |
| `ahead`／`behind` 用 `git rev-list --left-right --count <base>...HEAD` | struck — A 組 |
| `unpushed` 用 `git log --oneline --branches --not --remotes` 的筆數 | struck — A 組 |
| `line(g)` 印一行：`branch: feat/x → main  領先 667、落後 13、離開 8 天、沒推 1395` | struck — A 組 |
| `over(g, limit, theme)` 回超過的理由字串或 `null`：主題線宣告過的分支看到期日，其餘看 `branch.limit`。 | struck — A 組 |
| `branch.limit`：自由值 `<天>d,<筆>`，內建 `3d,100`，先到先算 | struck — A 組 |
| `branch.theme`：自由值，逗號分隔的 `<分支>@<YYYY-MM-DD>` | struck — A 組 |
| `docs/01-guide/profile.md` 的鍵表加這兩列。 | struck — A 組 |
| `LAND_VERBS`（`scripts/task.js:73`）加 `stay` | struck — C 組（suggest 排除是 A 組） |
| `task.js land merge` 在「條目沒 worktree、suite 紀錄沒 tree、專案根不在基底分支」時拒絕 | struck — C 組 |
| `task.js land merge --from <分支>` 記 `{ integration: 'merge', from }` | struck — C 組 |
| `task.js land` 每次都在輸出加距離行，並把 `{ ahead, behind, days, unpushed }` 寫進 `d.land.gap`。 | struck — C 組 |
| `land.js merge --branch <分支>`：工作樹不乾淨就拒絕；`git switch <base>`、`git merge --no-ff <分支>`，訊息與 trailer 和 `fk/<id8>` 那條相同 | struck — B 組 |
| `task.js start` 在不開 worktree 時算 `gap(專案根)` | struck — C 組 |
| `scripts/commit.js:217`：`symbolic-ref` 取不到分支名（implementer 先 detach 了）時，從 worktree 目錄名 `agent-<x>` 推出 `worktree-agent-<x>` | struck — D 組 |
| `land.js clean` 的掃描改看專案 repo（`projectRoot`），不看 state 根（`scripts/land.js:233`，TODO land-18） | struck — B 組 |
| Trovara 那 66 條的一次性清理不在這個任務裡，是之後的 Trovara 實戰任務。 | struck — 不在本任務 |
| 新決策頁 `docs/03-decisions/2026-11-16-snapshot-tag.md` 推翻 `2026-10-02-worktree-habit.md:28` 的「不打 tag」 | struck — B 組 |
| `land.js tag [--name <名>]`：在基底分支 HEAD 打 annotated tag | struck — B 組 |
| `projectRootFor`（`scripts/task.js:1263`）沒給 `--project` 時 | struck — C 組 |
