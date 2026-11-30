---
status: design-intent
last_verified: 2026-11-29
---

# 任務卡畫面改版（方向 A 承諾逐列）Implementation Plan

**Goal:** 工作頁中間的任務卡照 mockup 方向 A 改成「狀態 → 要求 → 做到了沒 → 還欠，繞圈與花費摺起來」，session 頁任務卡分頁與 `lib/gatepage.js` 的 `parseCardMd` 讀得出 F2 寫進 card.md 的卡頭、`## 做到了沒`、`## 還欠`、設計重來，舊卡讀出空的不壞。
**Architecture:** Task 1 在 `parseCardMd` 加四個欄位（`status`、`promises`、`owed`、`redo`），舊卡回 `null`，station 照舊經 `taskRecordOf` 帶到每個 session 列的 `taskRecord.card`；`recordAnswer`（lib/gatepage.js:200）改讀 N 的 `handoff.readAnswer`，一站多題的答案檔讀出最後一題；新形狀的樣本卡放 `tests/fixtures/station-card/card.md`，測試直接 parse 它。Task 2 改 `Work.tsx` 的 `TaskCard`：讀 `s.taskRecord.card`，畫 card-status（內含原本的 card-wait 動作列）、card-ask、card-promises（每列一個 `<details>`，點開看證據）、card-owed（每列一個連到關卡、TODO、站內頁或檔案的連結，照 `## 共用介面` 的四種），原本的 card-history、card-facts 收進 card-laps、card-spend 兩個 `<details>`；樣式加在 `Work.css`。Task 1 也讓 `Session.tsx` 的 `CardTab` 列出兩個新節。Task 3 加只起一個帶樣本卡 session 的 fixture station（`tests/fixtures/station-card/station.js`，port 28901），等 J1、J2 落地後重建一次 `assets/station-v2/`、`assets/station-v3/`，再用 K 加的 `work-card` 頁拍圖交 render reviewer。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2、vitest、@testing-library/react 16.3.3、tailwindcss 4.3.5（station-ui/package.json）；Node >=22.13 的 `node:test`（package.json `engines`）。不加任何 dependency。
**Spec:** [2026-11-29-handoff-sweep-design.md](2026-11-29-handoff-sweep-design.md)
**Planned at:** 8c5cc0390

## Global Constraints

- 工作目錄是 worktree `F:/ymlab/fankeel/.fankeel/worktrees/75b346b5`（分支 fk/75b346b5），路徑都相對於它；mockup 原檔在主 checkout `F:/ymlab/fankeel/.fankeel/build/2026-11-29-task-card/mockup.html`（未 commit）。
- 只動本組的檔（index I 列 owns）：`lib/gatepage.js`、`tests/gatepage-records.test.js`、`station-ui/src/components/Work.tsx`、`station-ui/src/components/Work.css`、`station-ui/src/components/Work.test.tsx`、`station-ui/src/components/Session.tsx`、`station-ui/src/components/Session.test.tsx`、`docs/90-agent/records/task-20261129T142248/mockup.html`、`tests/fixtures/station-card/`、`assets/station-v2/`、`assets/station-v3/`。`lib/taskcard.js` 是 F2 的，不讀不改；card.md 的形狀只照 index `## 共用介面` 的四列；`lib/handoff.js` 是 N 的，只呼叫 `readAnswer`；`.fankeel/render.json` 是 K 的，本組只讀。
- card.md 形狀（index `## 共用介面`，F2 產出）：標題 `# 任務卡：<名>` 下第一行 `狀態：已收尾` | `狀態：停在 <stage>` | `狀態：收尾沒記錄`；不是已收尾時下一行 `停下原因：<downReason 或 沒寫原因>`，再下一行 `最後一題：<header>→<picked>`；`## 做到了沒` 每列 `- R<n>｜<有實跑|只有 commit|沒做|劃掉>｜<承諾原文>｜<證據路徑或 sha 或劃掉原因>`，沒有 R 時整節一行 `這個任務沒有列出承諾`；`## 還欠` 每列 `- <你|agent>｜<內容>｜<連結>`，連結只有四種：TODO id、`gate`（或以「關卡」結尾的字）、`[字](#/…)`、repo 相對檔案路徑，沒有就是 `無`，整節沒有時一行 `沒有還欠`；`## 各站` 表下一行 `設計重來：<n> 次（<停留|退回>）`，`redoCount` 回 null 時不印。分隔符是全形 `｜`。
- `parseCardMd` 是純函式，找不到的節是空、讀不懂的行跳過、永不 throw（lib/gatepage.js:170-171 的註解；tests/gatepage-records.test.js:90-93 釘住）。新欄位：節不存在回 `null`，節在但沒有列回 `[]`。
- `lib/gatepage.js` 是 CommonJS、`'use strict'`、4 格縮排；TSX 2 格縮排、單引號、分號（照 Work.tsx、Session.tsx 現有寫法）。
- 工作頁的路由：`#/work/<id>/<tab>?path=&left=todo&todo=<id>`（Work.tsx:2）；`hrefOf('work', id, 'gate')` 是 `#/work/<id>/gate`，`hrefOf('files')` 是 `#/files`（station-ui/src/lib/route.ts:111-117）。還欠連結：關卡開這個 session 的 Gate 分頁，TODO 開 `?todo=<id>`（mockup-review.md fixed 第 2 條）。
- 畫面規則（mockup-review.md fixed／polish）：點的目標至少 44px 高（`.ca-owe-a`、`.ca-rows summary` `min-block-size: 44px`）；focus ring 用 `var(--primary)`；「你」的標籤用 primary 色，不用 destructive；狀態四色各一字一色（有實跑 `--sd-ok`、只有 commit `--sd-warn` 空心點、沒做 `--destructive`、劃掉 muted 加刪除線）；要求與標題相同時寫「同上方標題」，不重印；status 的 tally 句先講還欠件數與等你的件數，不重複做到了沒的計數。
- mockup 專用的東西不進畫面：`data-block="mock-bar"` 說明列、`.ca-sample` 的「樣本資料」虛線標籤、`mock-states` 狀態區都不搬進 Work.tsx。
- 既有測試要保持綠：Work.test.tsx 釘了 `[data-block="card-wait"]` 的「卡在 plan，等你回答」與其中的 `回答`、`展開`（:75、:104-116、:323）、`[data-block="card-history"]` 的讀不到字句（:214）、`[data-fact="usd"]`／`today`／`files`（:76-78、:209），以及頁面只有一個 `role="status"`（:221）。這些 block 保留原 `data-block`，只換位置。
- 實作者只跑自己的測試指令：`node --test tests/gatepage-records.test.js`、`npm --prefix station-ui exec vitest run src/components/Work.test.tsx`、`npm --prefix station-ui exec vitest run src/components/Session.test.tsx`；型別檢查 `npm --prefix station-ui run check`；Task 3 最後一步的 `node scripts/render.js --config`。不跑全套。
- bundle 只在 Task 3 最後重建一次（`npm --prefix station-ui run build` 同時寫 `assets/station-v2/` 與 `assets/station-v3/`，station-ui/vite.config.ts:2-3），而且要等 J1、J2 都落地；Task 1、Task 2 不 build；本組只 commit v2 的 app.js、app.css，v3 由 J2 Task 3 重建提交。
- 暫存檔放 `F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/`，不放系統暫存。
- commit 檔第一行 `into F:/ymlab/fankeel/.fankeel/worktrees/75b346b5`，帶 `Fankeel-Task: task-20261129T142248`、`Fankeel-Session: 75b346b5-ee60-4607-b2d0-6813056b6048`、`Fankeel-Req: R15` trailers；CJK 直接寫。

## Risks

- F2 或 N 還沒落地，或卡頭行寫法和 `## 共用介面` 不同（例如 `狀態:` 半形冒號、分隔符用半形 `|`） — Task 1 — 第一步先確認 `lib/handoff.js` 匯出 `readAnswer`，再讀 F2 落地後新寫的任一張 card.md；缺 `readAnswer` 或形狀不同就停，回報哪一組與介面不符，不自己猜第二種寫法。
- `最後一題：<header>→<picked>` 的 header 本身常含 `→`（例：`Design→Plan`） — Task 1 — 以最後一個 `→` 切開，測試用 `Verify→Land→暫停` 釘住 head `Verify→Land`、picked `暫停`。
- `## 還欠` 的連結欄 — Task 2 — `## 共用介面` 定了四種加 `無`；`oweTarget` 只認這四種：TODO id（`inject-12`）開左欄那一條，`gate` 或以「關卡」結尾的字開 Gate 分頁，`[字](#/…)` 照它的 href，沒有空白的字串當 repo 相對路徑開檔案頁（不接 records 目錄）；`[字](https://…)` 這類 md 連結與含空白的字不是四種之一，畫成沒有連結的一列，不猜。
- 證據欄的路徑可能只是檔名（`verify.md`）也可能是 repo 相對路徑 — Task 2 — `fileHref` 沒有 `/` 時接在 `taskRecord.dir` 後面，有 `/` 時照原樣。
- J1、J2 還沒落地就重建 bundle，會把它們沒進來的 v3 頁拍成舊樣子，或之後它們落地又得再 build 一次 — Task 3 — build 前查 J1、J2 各自新增的測試檔（`station-ui/src/v3/pm/Detail-head.test.tsx`、`station-ui/src/v3/pm/Tasks-age.test.tsx`）都在，缺一個就停。
- jsdom 對 `<details>` 的 summary 點擊不一定切換 `open` — Task 2 — 測試只斷言 `<details>` 存在且預設收起，不靠點擊。
- Work.test.tsx、Session.test.tsx 的測試物件字面值的字串會被 tsc 放寬成 `string`，對不上聯集型別 — Task 1、Task 2 — 測試裡的 `state`、`who`、`kind`、`by` 值加 `as const`；`npm --prefix station-ui run check` 過了才 commit。
- 渲染審查要看得到任務卡 — Task 3 — 現有 `work-gate` 頁是 Gate 分頁（.fankeel/render.json:48），focus-station 的 session 也沒有 records 卡；本組在 `tests/fixtures/station-card/` 自帶 fixture station（port 28901，沒有別頁用），`work-card` 頁與 origin 兩列由 K 加（見 Task 3 Interfaces）。render 步驟先查兩列在不在，不在就停，不自己改 render.json。

## Task 1: parseCardMd 讀卡頭、做到了沒、還欠、設計重來，session 頁 CardTab 列出來

**Covers:** R15
**Components:** none

**Files:**
- Modify: `lib/gatepage.js` — `parseCardMd`（:172）多回 `status`、`promises`、`owed`、`redo`；新增 `cardStatus`、`cardBullets`、`cardPromises`、`cardOwed`、`cardRedo`
- Modify: `lib/gatepage.js` — `recordAnswer`（:199-208）從 `readObject` 換成 `handoff.readAnswer`；:10 的 require 只留 `readText`
- Test: `tests/gatepage-records.test.js` — 新卡五案、樣本卡一案、多題答案檔一案；`a card with no sections` 那案（:90-93）的 deepEqual 加四個 null
- Test: `tests/fixtures/station-card/card.md` — 新形狀的樣本卡（新檔；Task 3 的 fixture station 也用它）
- Modify: `station-ui/src/components/Session.tsx` — `TaskRecord` 型別（:21-22）的 card 加 `promises?`、`owed?`；`CardTab`（:351-392）在要求／決定之後加兩節
- Test: `station-ui/src/components/Session.test.tsx` — 新一案，放在 `任務卡 marks the stage stopped at a gate` 那案（:420-430）之後
- Read: `lib/handoff.js` — N 的 `readAnswer(file)`
- Read: `docs/90-agent/plans/2026-11-29-handoff-sweep-index.md` — `## 共用介面` 的 card.md 卡頭、`## 做到了沒`、`## 還欠`、設計重來四列

**Interfaces:**
- Consumes: card.md 卡頭、`## 做到了沒`、`## 還欠`、設計重來（F2，`## 共用介面` 四列）；`readAnswer(file)`（N，lib/handoff.js：最後一個 `~~~json answer` 區塊的物件，舊整檔 JSON 照讀，沒有檔回 `null`）
- Produces: `parseCardMd(text)` 多回 `status: { kind: 'landed' | 'stopped' | 'unrecorded', stage: string | null, why: string | null, last: { head: string, picked: string } | null } | null`、`promises: { r: string, state: 'run' | 'commit' | 'none' | 'cut', text: string, evidence: string }[] | null`、`owed: { who: 'you' | 'agent', text: string, link: string | null }[] | null`、`redo: { n: number, by: 'stays' | 'moves' } | null`；station 經 `taskRecordOf(root, started).card` 原樣帶到 session 列的 `taskRecord.card`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 先確認 N 與 F2 已落地。N：

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
node -e "if (typeof require('./lib/handoff.js').readAnswer !== 'function') { console.error('N 還沒落地：lib/handoff.js 沒有 readAnswer'); process.exit(1); }"
```

   exit 1 就停並回報。F2：用 git log 找 F2 落地後 records 下新寫的一張 card.md 打開看，卡頭三行、兩個新節、設計重來行的寫法要和 Global Constraints 那條逐字一致；不一致就停並回報 F2 與介面不符，不改 F2 的檔。

2. Write the failing test.

Create `tests/fixtures/station-card/card.md`:

```md
# 任務卡：畫面驗證用：任務卡方向 A

狀態：停在 verify

停下原因：使用者暫停，等 Pane 實機驗收

最後一題：Verify→Land→暫停

總耗時：3h40m　拆出任務：2 個

## 要求

任務卡一眼看出做完沒、還欠什麼、誰要動手。

## 決定

- design：Go to Plan (Recommended)

## 做到了沒

- R1｜有實跑｜卡頭寫狀態｜verify.md
- R2｜只有 commit｜做到了沒逐列｜733c1999f
- R3｜沒做｜手機也看得到｜沒有 commit
- R4｜劃掉｜英文表頭｜縮寫要另外教

## 還欠

- 你｜到 verify 關卡決定 R3｜gate
- agent｜補 R2 驗收｜inject-12
- agent｜照 verify 報告補一列｜docs/90-agent/records/task-20261030T090000/verify.md
- agent｜寫 audit 報告｜無

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| design | 2026-10-30 | 1h45m | $3.10 | [design.md](design.md) |
| verify | 2026-10-30 | 40m | $1.20 | [verify.md](verify.md) |

設計重來：2 次（停留）

## Commit

- `733c1999f` fix: chip reason
```

In `tests/gatepage-records.test.js`, after the `CARD` constant (:15-18), add:

```js
// handoff-sweep 共用介面：F2 寫的卡頭、做到了沒、還欠、設計重來。
const NEW = ['# 任務卡：任務卡改版', '狀態：停在 verify', '停下原因：使用者暫停，等 Pane 實機驗收', '最後一題：Verify→Land→暫停',
    '總耗時：3h40m　拆出任務：3 個', '## 要求', '任務卡一眼看出做完沒。',
    '## 做到了沒', '- R1｜有實跑｜卡頭寫狀態｜docs/90-agent/records/task-20261129T142248/verify.md', '- R2｜只有 commit｜做到了沒逐列｜733c1999f',
    '- R3｜沒做｜還欠一節｜沒有 commit', '- R4｜劃掉｜英文表頭｜縮寫要另外教', '- R5｜半套｜不認得的狀態｜x', '- R6｜有實跑｜承諾裡有｜全形線｜verify.md',
    '## 還欠', '- 你｜到 verify 關卡決定 R3｜gate', '- agent｜補 R2 驗收｜inject-12', '- agent｜寫 audit 報告｜無', '- 別人｜不認得的人｜無',
    '## 各站', '| 站 | 日期 | 耗時 | 花費 | 報告 |\n|---|---|---|---|---|\n| design | 2026-11-29 | 1h45m | $3.10 | [design.md](design.md) |', '設計重來：2 次（停留）'].join('\n\n') + '\n';
```

In `tests/gatepage-records.test.js`, before `test('parseCardMd: a card with no sections reads as empty, never throws'`, add:

```js
test('parseCardMd: the head lines say where the task stopped, why, and the last gate', () => {
    const c = gp.parseCardMd(NEW);
    assert.deepEqual(c.status, { kind: 'stopped', stage: 'verify', why: '使用者暫停，等 Pane 實機驗收', last: { head: 'Verify→Land', picked: '暫停' } });
    assert.equal(c.split, 3);
    assert.equal(c.ask, '任務卡一眼看出做完沒。');
    assert.deepEqual(gp.parseCardMd('# 任務卡：x\n狀態：已收尾\n## 要求\ny\n').status, { kind: 'landed', stage: null, why: null, last: null });
    assert.deepEqual(gp.parseCardMd('# 任務卡：x\n狀態：收尾沒記錄\n停下原因：沒寫原因\n').status, { kind: 'unrecorded', stage: null, why: '沒寫原因', last: null });
    assert.equal(gp.parseCardMd('# 任務卡：x\n狀態：不知道\n').status, null);
    assert.equal(gp.parseCardMd('# 任務卡：x\n## 要求\n狀態：停在 build\n').status, null, 'a 狀態 line inside a section is not the head');
});

test('parseCardMd: 做到了沒 is one row per known state, the promise may hold a ｜', () => {
    assert.deepEqual(gp.parseCardMd(NEW).promises, [
        { r: 'R1', state: 'run', text: '卡頭寫狀態', evidence: 'docs/90-agent/records/task-20261129T142248/verify.md' },
        { r: 'R2', state: 'commit', text: '做到了沒逐列', evidence: '733c1999f' },
        { r: 'R3', state: 'none', text: '還欠一節', evidence: '沒有 commit' },
        { r: 'R4', state: 'cut', text: '英文表頭', evidence: '縮寫要另外教' },
        { r: 'R6', state: 'run', text: '承諾裡有｜全形線', evidence: 'verify.md' }]);
});

test('parseCardMd: 還欠 says who acts, and 無 is no link', () => {
    assert.deepEqual(gp.parseCardMd(NEW).owed, [
        { who: 'you', text: '到 verify 關卡決定 R3', link: 'gate' },
        { who: 'agent', text: '補 R2 驗收', link: 'inject-12' },
        { who: 'agent', text: '寫 audit 報告', link: null }]);
});

test('parseCardMd: 設計重來 under 各站, and the one-line empty sections read as no rows', () => {
    assert.deepEqual(gp.parseCardMd(NEW).redo, { n: 2, by: 'stays' });
    assert.deepEqual(gp.parseCardMd('## 各站\n設計重來：1 次（退回）\n').redo, { n: 1, by: 'moves' });
    const c = gp.parseCardMd('# 任務卡：x\n狀態：已收尾\n## 做到了沒\n這個任務沒有列出承諾\n## 還欠\n沒有還欠\n');
    assert.deepEqual(c.promises, []);
    assert.deepEqual(c.owed, []);
    assert.equal(c.redo, null);
});

test('parseCardMd: the station-card fixture card is in the 共用介面 shape', () => {
    const c = gp.parseCardMd(fs.readFileSync(path.join(__dirname, 'fixtures', 'station-card', 'card.md'), 'utf8'));
    assert.equal(c.status.kind, 'stopped');
    assert.deepEqual(c.promises.map((x) => x.state), ['run', 'commit', 'none', 'cut']);
    assert.deepEqual(c.owed.map((x) => x.link), ['gate', 'inject-12', 'docs/90-agent/records/task-20261030T090000/verify.md', null]);
    assert.deepEqual(c.redo, { n: 2, by: 'stays' });
    assert.equal(c.stops.length, 2);
    assert.equal(c.commits.length, 1);
});

test('taskRecordOf: an answer file holding several gates reads its last one (lib/handoff.js readAnswer)', () => {
    const root = project();
    const entry = (at, picked) => ['## ' + at + ' Design→Plan', 'question: Plan?', 'options: Go to Plan (Recommended)｜Stay in Design', 'picked: ' + picked, 'by: user', '',
        '~~~json answer', JSON.stringify({ questions: [{ question: 'Plan?', header: 'Design→Plan' }], answers: { 'Plan?': picked } }), '~~~', ''].join('\n');
    fs.writeFileSync(path.join(root, DIR, 'design-answer.md'), entry('2026-11-12T01:00:00.000Z', 'Stay in Design') + '\n' + entry('2026-11-12T02:00:00.000Z', 'Go to Plan (Recommended)'));
    assert.deepEqual(gp.taskRecordOf(root, '2026-11-11T23:22:50.000Z').answers.design, { head: 'Design→Plan', answer: 'Go to Plan (Recommended)', more: 0 });
});

test('parseCardMd: a card written before the new sections reads them as null', () => {
    const c = gp.parseCardMd(CARD);
    assert.equal(c.status, null);
    assert.equal(c.promises, null);
    assert.equal(c.owed, null);
    assert.equal(c.redo, null);
    assert.equal(c.stops.length, 2);
});
```

In `tests/gatepage-records.test.js`, in `parseCardMd: a card with no sections reads as empty, never throws` (:90-93), replace the `assert.deepEqual` line with:

```js
    assert.deepEqual(c, { title: '', ask: '', decide: '', split: null, intercepts: null, stops: [], commits: [], files: [], status: null, promises: null, owed: null, redo: null });
```

3. Run it and watch it fail:

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
node --test tests/gatepage-records.test.js
```

預期：新五案、樣本卡一案與 `a card with no sections` 失敗（`status` 等是 undefined）；多題答案檔那案失敗（`readObject` 讀不了多段檔，`answers.design` 是 undefined）。

4. Write the minimal implementation.

In `lib/gatepage.js`, after `cardFiles` (ends :168) and before the `// card.md as the session page draws it.` comment (:170), add:

```js
// handoff-sweep 共用介面 (F2 writes these). The head is the lines between the
// title and the first `##`: 狀態, then 停下原因 and 最後一題 when not landed.
// null when there is no 狀態 line or its word is not one of the three.
function cardStatus(src) {
    const head = src.split(/^##\s/m)[0];
    const st = /^狀態：\s*(.+?)\s*$/m.exec(head);
    if (!st) return null;
    const stop = /^停在\s+(\S+)$/.exec(st[1]);
    const kind = st[1] === '已收尾' ? 'landed' : st[1] === '收尾沒記錄' ? 'unrecorded' : stop ? 'stopped' : null;
    if (!kind) return null;
    const why = /^停下原因：\s*(.*?)\s*$/m.exec(head);
    const last = /^最後一題：\s*(.*?)\s*$/m.exec(head);
    // A header often holds → itself (Design→Plan): the answer is after the last one.
    const cut = last ? last[1].lastIndexOf('→') : -1;
    return {
        kind, stage: stop ? stop[1] : null, why: why && why[1] ? why[1] : null,
        last: cut > 0 ? { head: last[1].slice(0, cut).trim(), picked: last[1].slice(cut + 1).trim() } : null,
    };
}
// `- a｜b｜c` lines of a section, split on the full-width bar.
function cardBullets(lines) {
    return lines.map((l) => /^\s*[-*]\s+(.*\S)\s*$/.exec(l)).filter(Boolean).map((m) => m[1].split('｜').map((c) => c.trim()));
}
const PROMISE_STATE = { 有實跑: 'run', '只有 commit': 'commit', 沒做: 'none', 劃掉: 'cut' };
// `## 做到了沒`: `- R<n>｜<狀態>｜<承諾原文>｜<證據>`. null when the card has no
// such section (written before it); [] when it says no promise was listed.
function cardPromises(lines) {
    if (!lines) return null;
    const out = [];
    for (const c of cardBullets(lines)) {
        if (c.length < 4 || !/^R\d+$/.test(c[0]) || !Object.hasOwn(PROMISE_STATE, c[1])) continue;
        out.push({ r: c[0], state: PROMISE_STATE[c[1]], text: c.slice(2, -1).join('｜'), evidence: c[c.length - 1] });
    }
    return out;
}
// `## 還欠`: `- <你|agent>｜<內容>｜<連結或 無>`.
function cardOwed(lines) {
    if (!lines) return null;
    const out = [];
    for (const c of cardBullets(lines)) {
        if (c.length < 3 || (c[0] !== '你' && c[0] !== 'agent')) continue;
        const link = c[c.length - 1];
        out.push({ who: c[0] === '你' ? 'you' : 'agent', text: c.slice(1, -1).join('｜'), link: link && link !== '無' ? link : null });
    }
    return out;
}
// `設計重來：<n> 次（<停留|退回>）` under the 各站 table; absent when redoCount was null.
function cardRedo(lines) {
    for (const l of lines || []) {
        const m = /^\s*設計重來：(\d+)\s*次（(停留|退回)）/.exec(l);
        if (m) return { n: Number(m[1]), by: m[2] === '停留' ? 'stays' : 'moves' };
    }
    return null;
}

```

In `lib/gatepage.js`, replace `const { readObject, readText } = require('./json.js');` (:10) with:

```js
const { readText } = require('./json.js');
```

In `lib/gatepage.js`, replace the comment and first line of `recordAnswer` (:197-200) with:

```js
// One stage's `<stage>-answer.md`: lib/handoff.js readAnswer reads the answer written
// last (one block per gate since handoff-sweep R23; an old file is that object alone).
// Required here, not at the top: handoff.js pulls in more than this file needs at load.
// The first answer, its question's header, how many more.
function recordAnswer(file) {
    const got = require('./handoff.js').readAnswer(file);
```

In `lib/gatepage.js`, in `parseCardMd`, replace the returned object (:190-194) with:

```js
    return {
        title: title ? title[1].trim() : '', ask: para('要求'), decide: para('決定'),
        split: split ? Number(split[1]) : null, intercepts: ic ? Number(ic[1]) : null,
        stops, commits, files: cardFiles(sec['檔案'] || []),
        status: cardStatus(src), promises: cardPromises(sec['做到了沒']), owed: cardOwed(sec['還欠']), redo: cardRedo(sec['各站']),
    };
```

5. Run it and watch it pass:

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
node --test tests/gatepage-records.test.js
```

預期：全部 pass，0 fail。

6. Commit:

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
printf '%s\n' 'into F:/ymlab/fankeel/.fankeel/worktrees/75b346b5' 'feat: parseCardMd reads the card head, 做到了沒, 還欠 and 設計重來' '' '- lib/gatepage.js: status, promises, owed, redo; a card without them reads null; answers read through handoff.readAnswer' '- tests/gatepage-records.test.js: the new shape, the fixture card, a many-gate answer file; old card stays readable' '- tests/fixtures/station-card/card.md: a card in the shared shape' '' 'Fankeel-Task: task-20261129T142248' 'Fankeel-Session: 75b346b5-ee60-4607-b2d0-6813056b6048' 'Fankeel-Req: R15' > F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/commit-i1.txt
git add lib/gatepage.js tests/gatepage-records.test.js tests/fixtures/station-card/card.md
git commit -F F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/commit-i1.txt
```

7. Write the session tab test.

In `station-ui/src/components/Session.test.tsx`, inside `describe('Session tabs, the mockup states', …)`, after the `任務卡 marks the stage stopped at a gate 等你回答 and lists the commits of a card` case (ends :430), add:

```tsx
  it('任務卡 lists each promise with its state and what is still owed, and an old card draws neither', () => {
    const card = { ask: '任務卡改版', decide: '照 A 畫', stops: [], commits: [], files: [],
      promises: [{ r: 'R1', state: 'run' as const, text: '卡頭寫狀態', evidence: 'verify.md' }, { r: 'R2', state: 'none' as const, text: '還欠一節', evidence: '沒有 commit' }],
      owed: [{ who: 'you' as const, text: '到 verify 關卡決定 R2', link: 'gate' }] };
    const rec = { dir: '.fankeel/build/t', files: [], error: null, answers: {}, card };
    const { unmount } = render(<Session {...props([{ ...ROW, taskRecord: rec }], '#/s/' + ID + '/card')} />);
    expect([...panel().querySelectorAll('[data-block="card-promises"] li')].map((li) => li.textContent)).toEqual(['有實跑 R1 卡頭寫狀態 verify.md', '沒做 R2 還欠一節 沒有 commit']);
    expect(panel().querySelector('[data-block="card-owed"] li')!.textContent).toBe('你 到 verify 關卡決定 R2 gate');
    unmount();
    const none = render(<Session {...props([{ ...ROW, taskRecord: { ...rec, card: { ...card, promises: [], owed: [] } } }], '#/s/' + ID + '/card')} />);
    expect(panel().querySelector('[data-block="card-promises"]')!.textContent).toContain('這個任務沒有列出承諾');
    expect(panel().querySelector('[data-block="card-owed"]')!.textContent).toContain('沒有還欠');
    none.unmount();
    render(<Session {...props([{ ...ROW, taskRecord: { ...rec, card: { ...card, promises: undefined, owed: undefined } } }], '#/s/' + ID + '/card')} />);
    expect(panel().querySelector('[data-block="card-promises"]')).toBeNull();
    expect(panel().querySelector('[data-block="card-owed"]')).toBeNull();
  });
```

8. Run it and watch it fail:

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
npm --prefix station-ui exec vitest run src/components/Session.test.tsx
```

預期：新案失敗（找不到 `[data-block="card-promises"]`），其餘照舊 pass。

9. Write the minimal implementation.

In `station-ui/src/components/Session.tsx`, replace the `type TaskRecord = …` declaration (:21-22) with:

```tsx
// card.md 的做到了沒、還欠（handoff-sweep R15，lib/gatepage.js parseCardMd）；舊卡沒有這兩節，是 undefined 或 null。
type CardPromise = { r: string; state: 'run' | 'commit' | 'none' | 'cut'; text: string; evidence: string };
type CardOwe = { who: 'you' | 'agent'; text: string; link: string | null };
type TaskRecord = { dir: string; files: string[]; error: string | null; answers: Record<string, { head: string; answer: string; more: number }>;
  card: { ask: string; decide: string; stops: { stage: string; mins: number | null; usd: number | null; report: string | null }[]; commits: { sha: string; subject: string }[]; files: string[];
    promises?: CardPromise[] | null; owed?: CardOwe[] | null } | null };
const PROMISE_WORD: Record<CardPromise['state'], string> = { run: '有實跑', commit: '只有 commit', none: '沒做', cut: '劃掉' };
```

In `station-ui/src/components/Session.tsx`, in `CardTab`, right after the closing dl tag of the 要求／決定 list (:366), add:

```tsx
      {c && c.promises && (
        <section data-block="card-promises" aria-label="做到了沒">
          <h3 className="text-sm font-semibold">做到了沒</h3>
          {c.promises.length ? <ol className="sd-list">{c.promises.map((x) => <li key={x.r}><span className="sd-stage">{PROMISE_WORD[x.state]}</span> <code className="sd-code">{x.r}</code> <span dir="auto">{x.text}</span> <span className="sd-muted">{x.evidence}</span></li>)}</ol>
            : <p className="sd-muted">這個任務沒有列出承諾</p>}
        </section>
      )}
      {c && c.owed && (
        <section data-block="card-owed" aria-label="還欠">
          <h3 className="text-sm font-semibold">還欠</h3>
          {c.owed.length ? <ol className="sd-list">{c.owed.map((o, i) => <li key={i}><b>{o.who === 'you' ? '你' : 'agent'}</b> <span dir="auto">{o.text}</span>{o.link && <> <span className="sd-muted">{o.link}</span></>}</li>)}</ol>
            : <p className="sd-muted">沒有還欠</p>}
        </section>
      )}
```

10. Run it and watch it pass, then type-check:

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
npm --prefix station-ui exec vitest run src/components/Session.test.tsx
npm --prefix station-ui run check
```

預期：Session.test.tsx 全部 pass（`任務卡 marks the stage stopped…` 那案的 `ol li` 仍是 commit 列，因為那張卡沒有 promises）；`check` 沒有錯。

11. Commit:

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
printf '%s\n' 'into F:/ymlab/fankeel/.fankeel/worktrees/75b346b5' 'feat: session card tab lists 做到了沒 and 還欠' '' '- Session.tsx CardTab: one line per promise with its state, one per owed item; an old card draws neither' '' 'Fankeel-Task: task-20261129T142248' 'Fankeel-Session: 75b346b5-ee60-4607-b2d0-6813056b6048' 'Fankeel-Req: R15' > F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/commit-i3.txt
git add station-ui/src/components/Session.tsx station-ui/src/components/Session.test.tsx
git commit -F F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/commit-i3.txt
```

## Task 2: 工作頁 TaskCard 照方向 A 重排

**Covers:** R15
**Flows:** F1, F2
**Components:** button

**Files:**
- Modify: `station-ui/src/components/Work.tsx` — `TaskCard`（:309-353）重寫；新增型別 `CardSess`、元件 `CardStatus`、`Promises`、`PromiseRow`、`Owed`、`Who`，純函式 `fileHref`、`oweTarget`、`tallyLine`
- Modify: `station-ui/src/components/Work.css` — 檔尾加 `.ca-*` 樣式（從 mockup 的 `<style>` 取，去掉 `.mk-*`、`.ca-sample`）
- Modify: `docs/90-agent/records/task-20261129T142248/mockup.html` — 從主 checkout 原樣複製進來，一起 commit（R15「build 開始前複製到 records 一起 commit」）
- Test: `station-ui/src/components/Work.test.tsx` — 新 describe 六案
- Read: `station-ui/src/lib/route.ts` — `hrefOf`（:111-117）
- Read: `station-ui/src/lib/sessions.ts` — `Sess`、`needOf`、`NEED_WORD`
- Read: `station-ui/src/components/ui/button.tsx` — `Button` 的 `asChild`、`size`、`variant`
- Read: `lib/gatepage.js` — Task 1 的 `parseCardMd` 新欄位形狀

**Interfaces:**
- Consumes: Task 1 的 `parseCardMd(text)` 新欄位 `status`、`promises`、`owed`、`redo`，經 session 列 `taskRecord: { dir: string, files: string[], error: string | null, card: … | null }`（lib/station.js:804、:1302）
- Produces: `export function fileHref(s: Sess, dir: string | null, p: string): string`、`export function oweTarget(link: string | null, s: Sess): { href: string; to: string; title: string } | null`、`export function tallyLine(promises: CardPromise[] | null, owed: CardOwe[] | null): string`（Work.tsx，只有本檔與 Work.test.tsx 用）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 複製 mockup（原樣，含 mock-bar；那是核准的紀錄，不是畫面來源）：

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
mkdir -p docs/90-agent/records/task-20261129T142248
cp F:/ymlab/fankeel/.fankeel/build/2026-11-29-task-card/mockup.html docs/90-agent/records/task-20261129T142248/mockup.html
```

2. Write the failing test.

In `station-ui/src/components/Work.test.tsx`, replace the line `import { Work, historyOf, lastDays, shareOf, staleByRoot } from './Work';` (:13) with:

```tsx
import { Work, historyOf, lastDays, oweTarget, shareOf, staleByRoot } from './Work';
```

In `station-ui/src/components/Work.test.tsx`, replace the line `import { parseRoute } from '@/lib/route';` (:16) with:

```tsx
import { hrefOf, parseRoute } from '@/lib/route';
```

In `station-ui/src/components/Work.test.tsx`, after the `describe('pure parts', …)` block (ends :263), add:

```tsx
// handoff-sweep R15：任務卡照 records/task-20261129T142248/mockup.html 方向 A，資料是 session 列的 taskRecord.card（lib/gatepage.js parseCardMd）。
describe('Work task card from card.md', () => {
  const DIR = 'docs/90-agent/records/task-20261119T123800';
  const CARD = {
    title: 'Pane 遠端 chip 被拒時顯示原因', ask: 'Pane 遠端 chip 被拒時顯示原因', decide: '', split: null, intercepts: null, stops: [], files: ['hooks/pane.ts'],
    commits: [{ sha: '733c1999fabc', subject: 'fix: chip reason' }],
    status: { kind: 'stopped' as const, stage: 'verify', why: '使用者暫停，等 Pane 實機驗收', last: { head: 'Verify→Land', picked: '暫停' } },
    promises: [
      { r: 'R1', state: 'run' as const, text: '被拒時顯示原因', evidence: 'verify.md' },
      { r: 'R2', state: 'commit' as const, text: '原因附連結', evidence: '733c1999f' },
      { r: 'R3', state: 'none' as const, text: '手機也看得到', evidence: '沒有 commit' },
      { r: 'R4', state: 'cut' as const, text: '英文表頭', evidence: '縮寫要另外教' }],
    owed: [{ who: 'agent' as const, text: '補 R2 驗收', link: 'inject-12' }, { who: 'you' as const, text: '到 verify 關卡決定 R3', link: 'gate' }, { who: 'agent' as const, text: '寫 audit 報告', link: null }],
    redo: { n: 2, by: 'stays' as const },
  };
  function withCard(card: object | null, extra: object = {}): PageProps {
    const p = props({ id: 'aaaa1111' });
    const d = p.data as unknown as { sessions: { id: string }[] };
    const rec = { dir: DIR, files: ['card.md', 'verify.md'], error: null, answers: {}, card };
    p.data = { ...d, sessions: d.sessions.map((s) => (s.id === 'aaaa1111' ? { ...s, gateAt: null, state: 'down', taskRecord: rec, ...extra } : s)) } as unknown as PageProps['data'];
    return p;
  }

  it('status answers first: where it stopped, why, what is owed, and the way back to the gate', () => {
    const { container } = render(<Work {...withCard(CARD)} />);
    const st = container.querySelector('[data-block="card-status"]')!;
    expect(st.querySelector('h3')!.textContent).toBe('停在 verify');
    expect(st.textContent).toContain('使用者暫停，等 Pane 實機驗收');
    expect(st.querySelector('.ca-tally')!.textContent).toBe('還欠 3 件，1 件等你；4 項承諾裡 2 項還沒做到。');
    expect(st.textContent).toContain('最後一題：Verify→Land → 暫停');
    expect(st.querySelector('a[data-action="open-gate"]')!.getAttribute('href')).toBe('#/work/aaaa1111/gate');
    expect(container.querySelector('[data-block="card-ask"]')!.textContent).toContain('同上方標題');
    expect(container.querySelector('[data-block="mock-bar"]')).toBeNull();
    expect(container.querySelector('.ca-sample')).toBeNull();
  });

  it('one row per promise, its state word first, folded until opened, evidence linked', () => {
    const { container } = render(<Work {...withCard(CARD)} />);
    const box = container.querySelector('[data-block="card-promises"]')!;
    expect(box.querySelector('.ca-sum')!.textContent).toBe('1 有實跑1 只有 commit1 沒做1 劃掉共 4 項承諾');
    const rows = [...box.querySelectorAll('.ca-rows > li')];
    expect(rows.map((r) => r.querySelector('.ca-st')!.textContent)).toEqual(['有實跑', '只有 commit', '沒做', '劃掉']);
    expect(rows.every((r) => (r.querySelector('details') as HTMLDetailsElement).open === false)).toBe(true);
    expect(rows[0].querySelector('summary')!.getAttribute('data-action')).toBe('open-evidence');
    expect(rows[0].querySelector('.ca-more a')!.getAttribute('href')).toBe(hrefOf('files') + '?project=fankeel&path=' + encodeURIComponent(DIR + '/verify.md'));
    expect(rows[1].querySelector('.ca-ev code')!.textContent).toBe('733c1999f');
    expect(rows[1].querySelector('.ca-more')!.textContent).toContain('補 R2 驗收');
    expect(rows[3].className).toBe('ca-cut');
    expect(rows[3].querySelector('dt')!.textContent).toBe('原因');
  });

  it('還欠 lists who acts, you first, and opens the gate or the TODO it names', () => {
    const { container } = render(<Work {...withCard(CARD)} />);
    const owed = container.querySelector('[data-block="card-owed"]')!;
    expect(owed.querySelector('h3')!.textContent).toBe('還欠 3 件：1 件等你，2 件 agent 補');
    const items = [...owed.querySelectorAll('li')];
    expect(items.map((li) => li.querySelector('.ca-who')!.textContent)).toEqual(['你', 'agent', 'agent']);
    expect(items[0].querySelector('a')!.getAttribute('href')).toBe('#/work/aaaa1111/gate');
    expect(items[0].querySelector('a')!.getAttribute('data-action')).toBe('open-owed');
    expect(items[1].querySelector('a')!.getAttribute('href')).toBe('#/work/aaaa1111?todo=inject-12');
    expect(items[2].querySelector('a')).toBeNull();
    const s = { id: 'aaaa1111', pkey: 'fankeel', stage: 'verify' } as unknown as Parameters<typeof oweTarget>[1];
    expect(oweTarget('[看報告](#/files?path=a.md)', s)).toEqual({ href: '#/files?path=a.md', to: '看報告', title: '#/files?path=a.md' });
    expect(oweTarget('docs/90-agent/records/task-1/verify.md', s)!.href).toBe(hrefOf('files') + '?project=fankeel&path=' + encodeURIComponent('docs/90-agent/records/task-1/verify.md'));
    expect(oweTarget('verify 關卡', s)!.href).toBe('#/work/aaaa1111/gate');
    expect(oweTarget('[外面](https://x.test)', s)).toBeNull();
    expect(oweTarget('隨便 寫的', s)).toBeNull();
    expect(oweTarget('無', s)).toBeNull();
  });

  it('laps and spend are folded, with their numbers on the fold and the old blocks inside', () => {
    const { container } = render(<Work {...withCard(CARD, { backtracks: 1 })} />);
    const laps = container.querySelector('details[data-block="card-laps"]') as HTMLDetailsElement;
    expect(laps.open).toBe(false);
    expect(laps.querySelector('summary')!.textContent).toBe('中間繞了幾圈退回 1 次 · 設計重來 2 次（停留） · 關卡回答 0 次');
    expect(laps.querySelector('[data-block="card-history"]')).not.toBeNull();
    const spend = container.querySelector('details[data-block="card-spend"]') as HTMLDetailsElement;
    expect(spend.open).toBe(false);
    expect(spend.querySelector('[data-fact="usd"]')).not.toBeNull();
    expect(spend.querySelector('.ca-commits')!.textContent).toBe('733c1999f fix: chip reason');
  });

  it('an old card, a card with no promises, and no card all draw without the new sections breaking', () => {
    const old = { ...CARD, status: undefined, promises: undefined, owed: undefined, redo: undefined };
    const a = render(<Work {...withCard(old)} />);
    expect(a.container.querySelector('[data-block="card-status"]')!.textContent).toContain('這張卡是舊格式，沒有狀態行。');
    expect(a.container.querySelector('[data-block="card-promises"]')!.textContent).toContain('沒有「做到了沒」一節');
    expect(a.container.querySelector('[data-block="card-owed"]')).toBeNull();
    a.unmount();
    const none = render(<Work {...withCard({ ...CARD, promises: [], owed: [] })} />);
    expect(none.container.querySelector('[data-block="card-promises"]')!.textContent).toContain('這個任務沒有列出承諾');
    expect(none.container.querySelector('[data-block="card-owed"] h3')!.textContent).toBe('沒有還欠');
    expect(none.container.querySelector('.ca-tally')!.textContent).toBe('沒有還欠；這個任務沒有列出承諾。');
    none.unmount();
    const bare = render(<Work {...withCard(null)} />);
    expect(bare.container.querySelector('[data-block="card-status"]')!.textContent).toContain('這個任務還沒有寫卡');
    expect(bare.container.querySelector('[data-block="card-promises"]')).toBeNull();
  });

  it('owed links and promise rows keep the 44px hit area, and focus is ringed in the primary colour', () => {
    const r = ruleOf(css);
    expect(r('.ca-owe-a')).toMatch(has('min-block-size', '44px'));
    expect(r('.ca-rows summary')).toMatch(has('min-block-size', '44px'));
    expect(r('.ca summary:focus-visible')).toMatch(/outline:\s*2px solid var\(--primary\)/);
    expect(r('.ca-who[data-who="you"]')).toMatch(/var\(--primary\)/);
  });
});
```

3. Run it and watch it fail:

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
npm --prefix station-ui exec vitest run src/components/Work.test.tsx
```

預期：新 describe 六案失敗（沒有 `card-status`、`.ca-*` 樣式），其餘照舊 pass。

4. Write the minimal implementation.

In `station-ui/src/components/Work.tsx`, replace the line `import type { KeyboardEvent as RKeyboardEvent, PointerEvent as RPointerEvent, ReactNode } from 'react';` (:5) with:

```tsx
import type { CSSProperties, KeyboardEvent as RKeyboardEvent, PointerEvent as RPointerEvent, ReactNode } from 'react';
```

In `station-ui/src/components/Work.tsx`, replace the whole `function TaskCard(…) { … }` (:309-353) with:

```tsx
// 任務卡（handoff-sweep R15，docs/90-agent/records/task-20261129T142248/mockup.html 方向 A）：狀態 → 要求 → 做到了沒 → 還欠，繞圈與花費摺起來。
// 資料是 session 列的 taskRecord.card（lib/gatepage.js parseCardMd）；舊卡沒有的節是 null，畫成一句說明，不壞。
type CardStatusMd = { kind: 'landed' | 'stopped' | 'unrecorded'; stage: string | null; why: string | null; last: { head: string; picked: string } | null };
type CardPromise = { r: string; state: 'run' | 'commit' | 'none' | 'cut'; text: string; evidence: string };
type CardOwe = { who: 'you' | 'agent'; text: string; link: string | null };
type CardMd = { ask: string; commits: { sha: string; subject: string }[]; files: string[];
  status?: CardStatusMd | null; promises?: CardPromise[] | null; owed?: CardOwe[] | null; redo?: { n: number; by: 'stays' | 'moves' } | null };
type Rec = { dir: string; files: string[]; error: string | null; card: CardMd | null };
type CardSess = Sess & { taskRecord?: Rec | null };
const STATE_WORD: Record<CardPromise['state'], string> = { run: '有實跑', commit: '只有 commit', none: '沒做', cut: '劃掉' };
const STATE_ORDER = ['run', 'commit', 'none', 'cut'] as const;
const SHA = /^[0-9a-f]{7,40}$/;

/** 卡上提到的檔：只有檔名的接在這個任務的 records 目錄後面，開檔案頁。 */
export function fileHref(s: Sess, dir: string | null, p: string): string {
  const full = p.includes('/') || !dir ? p : dir + '/' + p;
  return withQuery(hrefOf('files'), new URLSearchParams(), { project: s.pkey ?? null, path: full });
}
/** 還欠一列的連結，只認 index 共用介面的四種：TODO id 開左欄那一條，gate／…關卡開 Gate 分頁，[字](#/…) 照它，repo 相對路徑開檔案頁；無與其他都是 null。 */
export function oweTarget(link: string | null, s: Sess): { href: string; to: string; title: string } | null {
  if (!link || link === '無') return null;
  const md = /^\[([^\]]*)\]\((#\/[^)]*)\)$/.exec(link);
  if (md) return { href: md[2], to: md[1] || '打開', title: md[2] };
  if (/^[a-z][\w-]*-\d+$/i.test(link)) return { href: withQuery(hrefOf('work', s.id), new URLSearchParams(), { todo: link }), to: 'TODO 條目', title: '在工作頁左欄打開這一條 TODO' };
  if (/^gate$/i.test(link) || /關卡$/.test(link)) return { href: hrefOf('work', s.id, 'gate'), to: (s.stage ? s.stage + ' ' : '') + '關卡', title: '打開這個 session 的 Gate 分頁' };
  if (/^\[.*\]\(.*\)$/.test(link) || /\s/.test(link)) return null;
  return { href: fileHref(s, null, link), to: base(link), title: link };
}
/** 狀態列的一句：先講還欠幾件、幾件等你，再講承諾有幾項還沒做到（不重複做到了沒的計數）。 */
export function tallyLine(promises: CardPromise[] | null, owed: CardOwe[] | null): string {
  const o = owed ?? [], you = o.filter((x) => x.who === 'you').length;
  const head = o.length ? '還欠 ' + o.length + ' 件，' + you + ' 件等你' : '沒有還欠';
  if (!promises) return head + '。';
  if (!promises.length) return head + '；這個任務沒有列出承諾。';
  const short = promises.filter((x) => x.state === 'commit' || x.state === 'none').length;
  return head + '；' + promises.length + ' 項承諾裡' + (short ? ' ' + short + ' 項還沒做到。' : '每項都做到或劃掉了。');
}
const Who = ({ w }: { w: CardOwe['who'] }) => <span className="ca-who" data-who={w}>{w === 'you' ? '你' : 'agent'}</span>;

function CardStatus({ s, rec, need, wait }: { s: Sess; rec: Rec | null; need: string; wait: ReactNode }) {
  const c = rec?.card ?? null, st = c?.status ?? null;
  if (!rec || !c || !st) {
    const why = rec?.error ? '讀不到這個任務的紀錄：' + rec.error : c ? '這張卡是舊格式，沒有狀態行。' : '這個任務還沒有寫卡；任務停下（task.js down）時寫。';
    return <section className="ca-status" data-block="card-status" aria-label="狀態"><div className="ca-status-main">{wait}<p className="ca-meta">{why}</p></div></section>;
  }
  const title = st.kind === 'stopped' ? '停在 ' + (st.stage ?? '—') : st.kind === 'landed' ? '已收尾' : '收尾沒記錄';
  return (
    <section className="ca-status" data-block="card-status" data-state={st.kind} aria-label={'狀態：' + title}>
      <div className="ca-status-main">
        <h3 className="ca-status-h">{title}</h3>
        {st.kind !== 'landed' && <p className="ca-why" dir="auto">{st.why ?? '沒寫原因'}</p>}
        <p className="ca-tally">{tallyLine(c.promises ?? null, c.owed ?? null)}</p>
        <p className="ca-meta">{st.last && <>最後一題：{st.last.head} → <span dir="auto">{st.last.picked}</span> · </>}
          {rec.files.includes('land.md') ? <a className="sd-link" href={fileHref(s, rec.dir, 'land.md')}>land.md</a> : rec.dir.split('/').pop()}</p>
      </div>
      {need === 'wait' ? wait
        : st.kind === 'stopped' ? <Button size="sm" asChild><a href={hrefOf('work', s.id, 'gate')} data-action="open-gate">回 {st.stage} 關卡</a></Button>
        : st.kind === 'unrecorded' ? <Button variant="outline" size="sm" asChild><a href={hrefOf('work', s.id, 'trail')}>看經過分頁</a></Button> : null}
    </section>
  );
}

function PromiseRow({ x, s, dir, owed }: { x: CardPromise; s: Sess; dir: string | null; owed: CardOwe[] }) {
  const cut = x.state === 'cut';
  const mine = owed.filter((o) => new RegExp('(^|[^\\w])' + x.r + '(?!\\d)').test(o.text));
  const parts = x.evidence.split(/、\s*/).filter(Boolean);
  const ev = parts.map((e, i) => <span key={i}>{i > 0 && '、'}{SHA.test(e) ? <code className="sd-code">{e}</code>
    : /[/.]/.test(e) && !/\s/.test(e) ? <a className="sd-link" href={fileHref(s, dir, e)}>{base(e)}</a> : <span dir="auto">{e}</span>}</span>);
  return (
    <li className={cut ? 'ca-cut' : undefined}><details>
      <summary data-action="open-evidence"><span className="ca-st" data-s={x.state}>{STATE_WORD[x.state]}</span><span className="ca-r">{x.r}</span>
        <span className="ca-t" dir="auto">{x.text}</span><span className="ca-ev" title={x.evidence}>{SHA.test(x.evidence) ? <code className="sd-code">{x.evidence}</code> : base(x.evidence)}</span></summary>
      <dl className="ca-more">
        <dt>{cut ? '原因' : '證據'}</dt><dd>{cut ? <span dir="auto">{x.evidence}</span> : ev}</dd>
        {!cut && <><dt>還欠</dt><dd>{mine.length ? mine.map((o, i) => <span key={i}><Who w={o.who} /> {o.text} </span>) : <span className="sd-muted">沒有</span>}</dd></>}
      </dl>
    </details></li>
  );
}

function Promises({ list, owed, s, dir }: { list: CardPromise[] | null; owed: CardOwe[] | null; s: Sess; dir: string | null }) {
  const solo = 'ca-box' + (owed === null || !list || !list.length ? ' ca-box-solo' : '');
  if (!list || !list.length) {
    return (
      <section className={solo} data-block="card-promises" data-state="empty" aria-label="做到了沒">
        <header className="ca-box-h"><h3>做到了沒</h3></header>
        <div className="ca-empty">{list ? <><p><b>這個任務沒有列出承諾</b></p><p className="sd-muted">design.md 沒有 R 編號的承諾，卡上沒有項目可逐列對；要確認做完沒，對照上面的要求和「花費與改動」裡的 commit。</p></>
          : <p className="sd-muted">這張卡是舊格式，沒有「做到了沒」一節；任務再停下一次（task.js down）會重寫這張卡。</p>}</div>
      </section>
    );
  }
  const n = { run: 0, commit: 0, none: 0, cut: 0 };
  for (const x of list) n[x.state]++;
  return (
    <section className={solo} data-block="card-promises" aria-label="做到了沒">
      <header className="ca-box-h"><h3>做到了沒</h3>
        <p className="ca-sum">{STATE_ORDER.filter((k) => n[k]).map((k) => <span key={k}><b>{n[k]}</b> {STATE_WORD[k]}</span>)}<span>共 {list.length} 項承諾</span></p>
        <span className="ca-strip" aria-hidden="true" style={{ '--n': list.length } as CSSProperties}>{list.map((x, i) => <i key={i} data-s={x.state} />)}</span>
      </header>
      <ol className="ca-rows">{list.map((x) => <PromiseRow key={x.r} x={x} s={s} dir={dir} owed={owed ?? []} />)}</ol>
    </section>
  );
}

function Owed({ list, s }: { list: CardOwe[]; s: Sess }) {
  if (!list.length) return <section className="ca-owed" data-block="card-owed" data-state="empty" aria-label="還欠"><h3>沒有還欠</h3><p className="sd-muted">每項承諾都有實跑，或在關卡劃掉了。</p></section>;
  const you = list.filter((o) => o.who === 'you').length;
  const order = [...list].sort((a, b) => (a.who === 'you' ? 0 : 1) - (b.who === 'you' ? 0 : 1));
  return (
    <section className="ca-owed" data-block="card-owed" aria-label="還欠">
      <h3>還欠 {list.length} 件：{you} 件等你，{list.length - you} 件 agent 補</h3>
      <ul className="ca-owe">{order.map((o, i) => {
        const t = oweTarget(o.link, s);
        const body = <><Who w={o.who} /><span className="ca-owe-t" dir="auto">{o.text}</span>{t && <span className="ca-to">{t.to} <span className="ca-chev" aria-hidden="true">›</span></span>}</>;
        return <li key={i}>{t ? <a className="ca-owe-a" data-action="open-owed" href={t.href} title={t.title}>{body}</a> : <div className="ca-owe-a">{body}</div>}</li>;
      })}</ul>
    </section>
  );
}

function TaskCard({ s, p, all, files, openFiles }: { s: CardSess; p: PageProps; all: Sess[]; files: Files; openFiles(): void }) {
  const d = useDetail(s.id, s.updated);
  const [said, setSaid] = useState('');
  const route = s.route ?? [];
  const at = s.stage ? route.indexOf(s.stage) : -1;
  const need = needOf(s);
  const list = Array.isArray(files) ? files : [];
  const add = list.reduce((n, f) => n + (f.add ?? 0), 0), del = list.reduce((n, f) => n + (f.del ?? 0), 0);
  const resume = 'claude --resume ' + s.id;
  // 走 http 的區網、手機網址不是安全來源，navigator.clipboard 不存在。
  const copy = () => navigator.clipboard
    ? void navigator.clipboard.writeText(resume).then(() => setSaid('已複製：' + resume), () => setSaid('瀏覽器擋下剪貼簿，請手動複製：' + resume))
    : setSaid('這個網址不能用剪貼簿，請手動複製：' + resume);
  const rows = d && typeof d !== 'string' ? historyOf(d, p.now) : [];
  const rec = s.taskRecord ?? null, c = rec?.card ?? null, dir = rec?.dir ?? null;
  const title = s.task ?? s.id.slice(0, 8);
  const commits = c?.commits ?? [], redo = c?.redo ?? null;
  const wait = (
    <div data-block="card-wait" className="wk-wait" data-need={need}>
      {need === 'wait' ? <>卡在 {s.stage}，等你回答 <Button size="sm" data-action="answer" onClick={() => p.openGate(s.id)}>回答</Button> <Button variant="outline" size="sm" asChild><a href={hrefOf('work', s.id, 'gate')}>展開</a></Button></> : <>{s.stage ?? '—'} · {NEED_WORD[need]}</>}
    </div>
  );
  const laps = '退回 ' + (s.backtracks ?? 0) + ' 次' + (redo ? ' · 設計重來 ' + redo.n + ' 次（' + (redo.by === 'stays' ? '停留' : '退回') + '）' : '')
    + ' · 關卡回答 ' + rows.filter((r) => r.answer).length + ' 次';
  const spend = [took(p.now - startOf(s)) ?? '—', usd(costOf(s)) ?? '—', commits.length + ' commit', countOf(files) + ' 個檔'].join(' · ');
  return (
    <article data-block="task-card" className="wk-card ca">
      <header data-block="card-head" className="wk-card-head">
        <h2 dir="auto">{title}</h2>
        <span className="wk-route" aria-label={'第 ' + (at + 1) + ' 站，共 ' + route.length + ' 站：' + (s.stage ?? '')}>
          {route.map((r, i) => <span key={r + i} className="wk-dot" data-at={i < at ? 'done' : i === at ? 'now' : undefined} />)}
          <span className="wk-stage">{s.stage}</span>
        </span>
        <button type="button" className="wk-desk" title={'複製 ' + resume + '，在 Desktop 或終端機接著這段對話'} onClick={copy}><Copy aria-hidden="true" />複製接續指令</button>
        <ForceClear s={s} p={p} />
        <span role="status" aria-live="polite" className="wk-said">{said}</span>
      </header>
      <CardStatus s={s} rec={rec} need={need} wait={wait} />
      {c && <dl className="sd-kv-col ca-ask" data-block="card-ask"><div><dt>要求</dt><dd dir="auto">{c.ask && c.ask !== title ? c.ask : <span className="sd-muted">同上方標題</span>}</dd></div></dl>}
      {c && <Promises list={c.promises ?? null} owed={c.owed ?? null} s={s} dir={dir} />}
      {c && c.owed && <Owed list={c.owed} s={s} />}
      <details className="ca-fold" data-block="card-laps">
        <summary><span className="ca-fold-h">中間繞了幾圈</span><span className="ca-fold-v">{laps}</span></summary>
        <table data-block="card-history" className="wk-hist">
          <caption>關卡紀錄</caption>
          <thead><tr><th>站</th><th>耗時</th><th>關卡回答</th><th>花費</th></tr></thead>
          <tbody>{rows.length ? rows.map((r, i) => <tr key={i}><td>{r.stage}</td><td className="num">{r.took ?? '—'}</td><td dir="auto">{r.answer ?? '—'}</td><td className="num">{r.usd ?? '—'}</td></tr>)
            : <tr><td colSpan={4} className="wk-empty">{typeof d === 'string' ? '讀不到關卡紀錄：' + d : d ? '還沒有走過任何一站。' : '讀取中…'}</td></tr>}</tbody>
        </table>
      </details>
      <details className="ca-fold" data-block="card-spend">
        <summary><span className="ca-fold-h">花費與改動</span><span className="ca-fold-v">{spend}</span></summary>
        <dl data-block="card-facts" className="wk-facts">
          <div><dt>開始</dt><dd className="num">{clockText(startOf(s) || null) ?? '—'}</dd></div>
          <div><dt>經過</dt><dd className="num">{took(p.now - startOf(s)) ?? '—'}</dd></div>
          <div data-fact="usd"><dt>這個任務花了</dt><dd className="num">{usd(costOf(s)) ?? '—'}</dd>
            <dd className="wk-shares"><Bar pct={shareOf(all, s, lastDays(p.now, 1))} label="今天" fact="today" /><Bar pct={shareOf(all, s, lastDays(p.now, 7))} label="本週" fact="week" /></dd></div>
          <div data-fact="files"><dt>改的檔</dt><dd><button type="button" className="wk-link num" onClick={openFiles}>{countOf(files)}</button> <Delta add={add} del={del} /></dd></div>
        </dl>
        {commits.length > 0 && <ol className="sd-list ca-commits">{commits.map((x) => <li key={x.sha}><code className="sd-code">{x.sha.slice(0, 9)}</code> <span dir="auto">{x.subject}</span></li>)}</ol>}
      </details>
    </article>
  );
}
```

In `station-ui/src/components/Work.css`, at the end of the file, add:

```css
/* 任務卡（handoff-sweep R15，docs/90-agent/records/task-20261129T142248/mockup.html 方向 A）。mockup 的 .mk-*、.ca-sample 是示意，不搬。 */
.ca { max-inline-size: 72rem; }
.ca h3 { margin: 0; line-height: 1.35; }
.ca-status { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 12px 24px; padding: 16px; border-radius: 10px; background: var(--muted); }
.ca-status-main { display: grid; gap: 4px; flex: 1 1 24rem; min-inline-size: 0; }
.ca-status-h { font-size: 1.25rem; font-weight: 600; }
.ca-status p { margin: 0; }
.ca-why { font-size: .875rem; line-height: 1.7; overflow-wrap: anywhere; max-inline-size: 65ch; }
.ca-tally { font-size: .875rem; line-height: 1.7; font-weight: 600; }
.ca-meta { font-size: .75rem; line-height: 1.7; color: var(--sd-muted-ink); }
.ca-ask { margin: 0; font-size: .875rem; line-height: 1.7; }
.ca-ask dd { margin: 0; overflow-wrap: anywhere; }
.ca-box { border: 1px solid var(--border); border-start-start-radius: 10px; border-start-end-radius: 10px; }
.ca-box-solo { border-radius: 10px; }
.ca-box-h { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px 16px; padding: 16px; border-block-end: 1px solid var(--border); }
.ca-box-h h3 { font-size: 1.125rem; font-weight: 600; }
.ca-sum { display: flex; flex-wrap: wrap; gap: 4px 16px; margin: 0; font-size: .875rem; color: var(--sd-muted-ink); }
.ca-sum b { color: var(--foreground); font-size: 1.125rem; font-weight: 600; font-variant-numeric: tabular-nums; }
.ca-strip { display: grid; grid-template-columns: repeat(var(--n, 6), minmax(0, 1fr)); gap: 4px; flex: 1 1 100%; }
.ca-strip i { block-size: 8px; border-radius: 6px; background: var(--muted); }
.ca-strip i[data-s="run"] { background: var(--sd-ok); }
.ca-strip i[data-s="commit"] { background: var(--sd-warn); }
.ca-strip i[data-s="none"] { background: var(--destructive); }
.ca-rows { margin: 0; padding: 0; list-style: none; }
.ca-rows > li + li { border-block-start: 1px solid var(--border); }
.ca-rows summary { display: grid; grid-template-columns: 7.5rem 2.5rem minmax(0, 1fr) minmax(0, 14rem) 1rem; gap: 12px; align-items: baseline; min-block-size: 44px; padding: 8px 16px; cursor: pointer; list-style: none; font-size: .875rem; line-height: 1.7; }
.ca-rows summary::-webkit-details-marker { display: none; }
.ca-rows summary::after { content: "›"; color: var(--sd-muted-ink); justify-self: end; }
.ca-rows details[open] summary::after { content: "⌄"; }
.ca-rows summary:dir(rtl)::after { content: "‹"; }
.ca-rows summary:hover { background: color-mix(in oklab, var(--muted) 50%, transparent); }
.ca-st { display: inline-flex; align-items: center; gap: 8px; font-weight: 600; white-space: nowrap; }
.ca-st::before { content: ""; inline-size: 8px; block-size: 8px; border-radius: 50%; background: var(--sd-muted-ink); flex-shrink: 0; }
.ca-st[data-s="run"] { color: var(--sd-ok); }
.ca-st[data-s="run"]::before { background: var(--sd-ok); }
.ca-st[data-s="commit"] { color: var(--sd-warn); }
.ca-st[data-s="commit"]::before { background: transparent; border: 2px solid var(--sd-warn); }
.ca-st[data-s="none"] { color: var(--destructive); }
.ca-st[data-s="none"]::before { background: var(--destructive); border-radius: 2px; }
.ca-st[data-s="cut"] { color: var(--sd-muted-ink); font-weight: 400; }
.ca-st[data-s="cut"]::before { block-size: 2px; border-radius: 0; }
.ca-r { font-family: var(--font-mono); color: var(--sd-muted-ink); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ca-t { min-inline-size: 0; overflow-wrap: anywhere; }
.ca-ev { min-inline-size: 0; color: var(--sd-muted-ink); text-align: end; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ca-cut .ca-t { color: var(--sd-muted-ink); text-decoration: line-through; }
.ca-more { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 8px 16px; margin: 0; padding-block: 0 16px; padding-inline: calc(7.5rem + 2.5rem + 40px) 16px; font-size: .875rem; line-height: 1.7; }
.ca-more dt { color: var(--sd-muted-ink); }
.ca-more dd { margin: 0; min-inline-size: 0; overflow-wrap: anywhere; }
.ca-who { display: inline-flex; align-items: center; flex-shrink: 0; min-block-size: 24px; padding: 0 8px; border-radius: 6px; background: var(--muted); font-size: .75rem; font-weight: 600; }
.ca-who[data-who="you"] { background: color-mix(in oklab, var(--primary) 22%, transparent); outline: 1px solid color-mix(in oklab, var(--primary) 45%, transparent); }
.ca-empty { display: grid; gap: 8px; padding: 16px; font-size: .875rem; line-height: 1.7; }
.ca-empty p { margin: 0; max-inline-size: 65ch; }
.ca-owed { margin-block-start: -16px; padding: 16px; border: 1px solid var(--border); border-block-start: 0; border-end-start-radius: 10px; border-end-end-radius: 10px; background: color-mix(in oklab, var(--muted) 50%, transparent); }
.ca-box-solo + .ca-owed { margin-block-start: 0; border-block-start: 1px solid var(--border); border-radius: 10px; }
.ca-owed h3 { margin-block-end: 8px; font-size: 1rem; font-weight: 600; }
.ca-owed p { margin: 0; font-size: .875rem; line-height: 1.7; }
.ca-owe { margin: 0; padding: 0; list-style: none; display: grid; gap: 4px; font-size: .875rem; line-height: 1.7; }
.ca-owe-a { display: grid; grid-template-columns: 4.5rem minmax(0, 1fr) 7rem; gap: 12px; align-items: baseline; min-block-size: 44px; padding: 8px; border-radius: 6px; color: inherit; text-decoration: none; }
a.ca-owe-a:hover { background: var(--muted); }
.ca-owe-a .ca-who { justify-self: start; }
.ca-owe-t { min-inline-size: 0; overflow-wrap: anywhere; }
.ca-to { color: var(--primary); white-space: nowrap; text-align: end; }
.ca-chev { display: inline-block; }
.ca-chev:dir(rtl) { transform: scaleX(-1); }
.ca-fold { border-block-start: 1px solid var(--border); padding-block-start: 8px; }
.ca-fold summary { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 16px; min-block-size: 44px; padding-block: 8px; cursor: pointer; }
.ca-fold-h { font-size: 1rem; font-weight: 600; line-height: 1.35; }
.ca-fold-v { font-size: .875rem; color: var(--sd-muted-ink); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.ca-commits code { color: var(--sd-muted-ink); }
.ca a:focus-visible, .ca summary:focus-visible, .ca button:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.ca-rows summary:focus-visible { outline-offset: -2px; }
@media (max-width: 640px) {
  .ca-rows summary { grid-template-columns: auto minmax(0, 1fr) 1rem; }
  .ca-rows summary .ca-r { display: none; }
  .ca-rows summary .ca-ev { grid-column: 2; text-align: start; }
  .ca-more { padding-inline-start: 16px; }
  .ca-owe-a { grid-template-columns: minmax(0, 1fr); gap: 4px; }
  .ca-to { text-align: start; }
}
```

5. Run it and watch it pass, then type-check:

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
npm --prefix station-ui exec vitest run src/components/Work.test.tsx
npm --prefix station-ui run check
```

預期：Work.test.tsx 全部 pass（含既有的 card-wait、card-history、data-fact 各案）；`check` 沒有錯。

6. Commit:

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
printf '%s\n' 'into F:/ymlab/fankeel/.fankeel/worktrees/75b346b5' 'feat: task card leads with status, promises row by row and what is owed' '' '- Work.tsx TaskCard: card-status, card-ask, card-promises, card-owed; history and facts folded into card-laps and card-spend' '- Work.css: .ca-* from the approved mockup, without the sample tag and mock bar' '- records/task-20261129T142248/mockup.html: the approved direction A mockup' '' 'Fankeel-Task: task-20261129T142248' 'Fankeel-Session: 75b346b5-ee60-4607-b2d0-6813056b6048' 'Fankeel-Req: R15' > F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/commit-i2.txt
git add station-ui/src/components/Work.tsx station-ui/src/components/Work.css station-ui/src/components/Work.test.tsx docs/90-agent/records/task-20261129T142248/mockup.html
git commit -F F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/commit-i2.txt
```

## Task 3: fixture station、bundle 重建、work-card 拍圖

**Covers:** R15
**Components:** none

**Files:**
- Test: `tests/fixtures/station-card/station.js` — 新檔：只起一個 session 的 station，records 目錄放 Task 1 的樣本卡
- Modify: `assets/station-v2/app.js` — `npm --prefix station-ui run build` 重建（TaskCard、CardTab 在主 bundle）
- Modify: `assets/station-v2/app.css` — 同一次 build（Work.css 的 `.ca-*`）；v3 的 app.js、app.css 由 J2 Task 3 重建提交，這裡不 commit
- Read: `assets/station-v3/app.js` — 同一次 build 會改寫它，步驟 4 用 `git checkout -- assets/station-v3` 還原，不改不 commit
- Read: `tests/fixtures/station-card/card.md` — Task 1 的樣本卡
- Read: `tests/fixtures/focus-station.js` — fixture station 的寫法（`seed`、`serve` 參數、`tailscaleRun`，:150-175、:372-410）
- Read: `.fankeel/render.json` — K 加的 `work-card` 頁與 28901 origin

**Interfaces:**
- Consumes: Task 1 的 `tests/fixtures/station-card/card.md` 與 `parseCardMd` 新欄位（經 session 列 `taskRecord.card`）；Task 2 的 TaskCard（`[data-block="card-status"][data-state="stopped"]`）
- K adds（`.fankeel/render.json`，本組不改）：`pages` 一列 `{ "name": "work-card", "url": "http://127.0.0.1:28901/#/work/ca4d0000-0000-4000-8000-000000000001", "src": ["station-ui/src/components/Work.tsx", "station-ui/src/components/Work.css", "lib/gatepage.js", "lib/station.js", "scripts/station.js", "tests/fixtures/station-card/**", "assets/station-v2/**"], "ready": "[data-block=\"card-status\"][data-state=\"stopped\"]" }`，與 origins 一列 `{ "origin": "http://127.0.0.1:28901", "start": "node tests/fixtures/station-card/station.js" }`
- Produces: `node tests/fixtures/station-card/station.js [--port 28901] [--idle <min>]` — session `ca4d0000-0000-4000-8000-000000000001`，停在 verify，`started` `2026-10-30T09:00:00.000Z`，它自己的暫存根（os.tmpdir 下，不在 repo）的 records 目錄 task-20261030T090000 放 card.md、verify.md

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.
**Blocked:** delete — role fankeel-mover

1. Write the fixture station. Create `tests/fixtures/station-card/station.js`:

```js
#!/usr/bin/env node
'use strict';
// One session whose records directory holds tests/fixtures/station-card/card.md (the handoff-sweep
// 共用介面 card shape), so the work page draws the new task card. .fankeel/render.json page work-card:
//   node tests/fixtures/station-card/station.js [--port 28901] [--idle 10]
// Prints the session id and the url. Ctrl+C stops it and removes the scratch dir.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const registry = require('../../../lib/registry.js');
const { serve } = require('../../../scripts/station.js');

const argPort = process.argv.indexOf('--port');
const PORT = argPort > 0 ? Number(process.argv[argPort + 1]) : 28901;
const IDLE_MIN = require('../idle-arg.js').idleMinutes(process.argv);
const ID = 'ca4d0000-0000-4000-8000-000000000001';
// lib/gatepage.js taskRecordOf reads <records>/task-<recordStamp(started)>.
const STARTED = '2026-10-30T09:00:00.000Z';

function seed(base) {
    const cfg = path.join(base, 'cfg');
    const root = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    registry.ensureLayout(root);
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(root)]: new Date().toISOString() }) + '\n');
    // Declared, so the records path does not hang on tree detection (lib/docs.js bucketFor).
    fs.writeFileSync(path.join(root, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [{ path: 'docs/90-agent/records', role: 'report' }] }) + '\n');
    const rec = path.join(root, 'docs', '90-agent', 'records', 'task-20261030T090000');
    fs.mkdirSync(rec, { recursive: true });
    fs.copyFileSync(path.join(__dirname, 'card.md'), path.join(rec, 'card.md'));
    fs.writeFileSync(path.join(rec, 'verify.md'), '# VERIFY 報告\n\n- 卡頭寫狀態 — held\n');
    registry.writeSession(root, ID, { active: true, task: '畫面驗證用：任務卡方向 A', project: 'fixture-card', stage: 'verify',
        route: ['survey', 'design', 'plan', 'build', 'verify', 'land'], claims: [], started: STARTED, updated: new Date().toISOString(),
        moves: [['design', 1], ['verify', 1]], configDir: cfg });
    // A live claude process for the session, as tests/fixtures/focus-station.js writes them.
    fs.writeFileSync(path.join(cfg, 'sessions', process.pid + '.json'), JSON.stringify({ pid: process.pid, sessionId: ID, cwd: root, entrypoint: 'cli', status: 'busy', startedAt: Date.now() - 10 * 60e3 }));
    return { cfg, root };
}

function tailscaleRun() {
    const status = { BackendState: 'Running', Self: { DNSName: 'office.fake.ts.net.' }, Peer: {} };
    return (args) => (args.join(' ') === 'status --json' ? { status: 0, stdout: JSON.stringify(status), stderr: '' } : { status: 0, stdout: '{}', stderr: '' });
}

async function main() {
    const base = fs.mkdtempSync(path.join(os.tmpdir(), 'fankeel-card-fixture-'));
    const { cfg, root } = seed(base);
    process.chdir(base);
    const s = await serve({ configDir: cfg, roots: [root], port: PORT, portWasExplicit: true, idleMs: IDLE_MIN * 60e3, exitOnIdle: true, open: false, tailscaleRun: tailscaleRun(), probeGet: async () => ({ status: 401 }) });
    // exit, not stop: the idle timer calls process.exit itself.
    process.on('exit', () => { try { fs.rmSync(base, { recursive: true, force: true }); } catch (e) { /* tmp-clean gets it */ } });
    const stop = () => { s.close(); process.exit(0); };
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
    process.stdout.write(ID + '\n' + s.url + '\n');
}

main().catch((e) => { process.stderr.write(String(e && e.stack || e) + '\n'); process.exit(1); });
```

2. Start it once and check the session carries the card, then stop it:

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
node tests/fixtures/station-card/station.js --idle 1 > F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/card-station.out 2>&1 &
sleep 3
node -e "fetch('http://127.0.0.1:28901/station/station-data.js').then((r) => r.text()).then((t) => { if (!t.includes('ca4d0000-0000-4000-8000-000000000001') || !t.includes('使用者暫停，等 Pane 實機驗收') || !t.includes('做到了沒逐列')) { console.error('fixture card missing'); process.exit(1); } console.log('fixture card ok'); })"
kill %1
```

   預期印 `fixture card ok`（session 列的 `taskRecord.card` 照 lib/station.js:804 序列化進 station-data.js）；沒印就停並回報，不改 lib/station.js。

3. Commit the fixture:

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
printf '%s\n' 'into F:/ymlab/fankeel/.fankeel/worktrees/75b346b5' 'test: a station fixture whose one session carries a card in the shared shape' '' '- tests/fixtures/station-card/station.js: port 28901, records card.md and verify.md for the work-card render page' '' 'Fankeel-Task: task-20261129T142248' 'Fankeel-Session: 75b346b5-ee60-4607-b2d0-6813056b6048' 'Fankeel-Req: R15' > F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/commit-i4.txt
git add tests/fixtures/station-card/station.js
git commit -F F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/commit-i4.txt
```

4. Rebuild both bundles once, only after J1 and J2 have landed:

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
for f in station-ui/src/v3/pm/Detail-head.test.tsx station-ui/src/v3/pm/Tasks-age.test.tsx; do test -f "$f" || { echo "J1/J2 還沒落地：缺 $f，停"; exit 1; }; done
npm --prefix station-ui run build
git add assets/station-v2/app.js assets/station-v2/app.css && git checkout -- assets/station-v3
printf '%s\n' 'into F:/ymlab/fankeel/.fankeel/worktrees/75b346b5' 'build: station v2 bundle with the new task card' '' '- assets/station-v2/: npm --prefix station-ui run build' '' 'Fankeel-Task: task-20261129T142248' 'Fankeel-Session: 75b346b5-ee60-4607-b2d0-6813056b6048' 'Fankeel-Req: R15' > F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/commit-i5.txt
git commit -F F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/commit-i5.txt
```

   缺檔就停並回報 J1／J2 未落地，不 build。

5. Render the card page — **build 不跑這一步**：implementer 做到第 4 步就回報；K Task 3 第 8 步看到 bundle 裡有 `card-status` 才加 render.json 兩列，所以這一步由 session 在 verify 站、K 落地後跑。K's `work-card` page and the 28901 origin must already be in `.fankeel/render.json`; stop when they are not:

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5
node -e "const c = require('./.fankeel/render.json'); const p = (c.pages || []).some((x) => x.name === 'work-card'); const o = JSON.stringify(c).includes('node tests/fixtures/station-card/station.js'); if (!p || !o) { console.error('render.json 沒有 K 的 work-card 頁或 28901 origin，停'); process.exit(1); }"
node scripts/render.js --config --out .fankeel/build/task-20261129T142248/render
```

   exit 1 就停並回報「等 K 加 render.json 兩列」，不自己改 render.json。拍完把 `work-card` 的截圖路徑回報給 session，由 session 派 render reviewer；本步不 commit。

## Coverage

| R | promise | task |
|---|---|---|
| R15 | 畫面照 mockup（`.fankeel/build/2026-11-29-task-card/mockup.html`，build 開始前複製到 `docs/90-agent/records/task-20261129T142248/` 一起 commit）改工作頁 `TaskCard`（station-ui/src/components/Work.tsx:309）；session 頁 `CardTab`（station-ui/src/components/Session.tsx:351）與 `lib/gatepage.js` 的 `parseCardMd` 讀得出兩個新節，舊卡讀出空的不壞。驗收：tests/gatepage-records.test.js 新案；render reviewer 在 `work-card` 頁（fixture `tests/fixtures/station-card/`）回 ship。 | Task 1（parseCardMd、readAnswer、樣本卡、gatepage-records 新案、CardTab）, Task 2（TaskCard、mockup 複製）, Task 3（fixture station、bundle 重建、`work-card` 拍圖；render reviewer 由 session 派） |
