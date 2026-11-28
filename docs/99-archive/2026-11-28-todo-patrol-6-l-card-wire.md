---
status: design-intent
task: task-20261127T172551
---

# TODO 全表盤點第六輪 L：把改動地圖接進 v3 任務卡端點 Implementation Plan

**Goal:** `/station/v3/s/<id>/card` 的回應帶 B 算好的改動地圖 `blocks`，`station-ui/src/v3/types.ts` 的 `Card` 多 `blocks?: Block[]`，讓 B 的任務頁拿得到資料、G 重建的 bundle 畫得出地圖。
**Architecture:** `lib/station-v3-card.js` 的 `cardOf` 上方加 `changeMapOf()`，呼叫 B 匯出的 `blocksFor(root, gitDir, sessionId, data, run?)`，答案以 `.git/logs/HEAD`、session entry、suite 紀錄三個檔的 stat 當 key 記在 `opts.memo` 的 `v3:blocks|` 槽；`cardOf` 回傳多一個 `blocks`。`types.ts` 以 `import type` 拿 B 的 `Block`（`station-ui/src/v3/task/ChangeMap.tsx`），`Card` 加選填的 `blocks`。這是原本 G 組 Task 2 的 Step 1–6，因 G 超過 FILE_CAP 移出。
**Tech Stack:** Node >= 22.13（`package.json` engines），`node --test`；station-ui 的 `typescript` 7.0.2、`vitest` 5.1.0（`station-ui/package.json`，版本釘死），TypeScript strict（`station-ui/tsconfig.json`）。
**Spec:** [../../../.fankeel/build/task-20261127T172551/design.md](../../../.fankeel/build/task-20261127T172551/design.md)
**Planned at:** 878ba5074

規格來源：design.md `## 做法` 的 `lib/taskcard.js` 列（卡片多一個 `blocks` 陣列）與任務頁列——這組只做「把 `blocks` 接進工作站 v3 卡片端點」（index 的 L 列），`blocks` 本身由 B 產生、任務頁由 B 畫、bundle 由 G 重建。介面以 index `## 共用介面` 的 `lib/taskcard.js` 的 `blocks`、`station-ui/src/v3/types.ts` 的 `Card`、`ChangeMap.tsx` 的 `Block`、`lib/station-v3-card.js` 的 `blocks` 四列為準。index 的 L 列 depends on 是 B：Task 1 要在 B 的 Task 2（`blocksFor`）與 Task 3（`ChangeMap.tsx` 的 `Block`）都 commit 之後才做。

## Global Constraints

- `lib/` 是 CommonJS、`'use strict'`、4 格縮排，純函式直接測（`CONTRIBUTING.md`）；`station-ui/src/` 是 ESM TypeScript strict、2 格縮排。不加新依賴；根目錄 `package.json` 沒有 `"dependencies"`，station-ui 的 devDependencies 版本全部釘死。
- 每個 export 都要有 importer（`tests/source.test.js`）：B 的 `Block` 由這組的 `types.ts` import。
- 不跑 `npm --prefix station-ui run build`、不動 `assets/station-v3/`、`assets/station-v2/`（index `## 共用介面` 的 station v3 bundle 列：G 重建）。工作樹裡 `assets/station-v2/app.css` 已有別人的改動，任何 commit 都不 `git add assets/`。
- 不改 `lib/taskcard.js`、`station-ui/src/v3/task/`（B 的 owns）；只讀 `blocksFor` 與 `Block`。
- 鄰居 session 正在改 `lib/situation.js`、`tests/situation-precedents.test.js`、`skills/fankeel-design/direction.md`、`docs/01-guide/design.md`，這組一個都不碰（index 第 13 行）。
- `lib/station-v3-card.js` 的 memo 慣例（檔頭 `:4`-`:5`）：git 只在被問時讀，答案記在 `opts.memo` 的 `v3:` 槽，來源檔 stat 不變就沿用；`statOf`（`:49`）回 `size:mtime`、`dir` 或 `-`。
- 測試的暫存資料夾一律經 `tests/tmp.js`（`tests/station-v3-card.test.js` 的 `fixture()` 已這樣做），不自己 `fs.mkdtempSync`。
- 共用 checkout：不 `git stash`、`git checkout`、`git reset`、`git clean`；commit 前跑 `git diff --cached --name-only`，只能出現這個 task 列在 Files 的路徑，多了別人的檔就停下來回報。
- commit 訊息符合 `.fankeel/profile.json:22` 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`，結尾加 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- 派出去的 implementer 只跑自己的測試指令；整套 `suite.js --fast` 由 build session 在 commit 一組前跑。版本號與 plugin update 是 land 的 release 做的事。
- `FANKEEL_BROWSER` 給 Chrome 的完整路徑 `C:\Program Files\Google\Chrome\Application\chrome.exe`（給 `Chrome` 這個字會退到 Edge，Edge 在這台機器 exit 0 卻不寫 PNG）。

## Risks

- `blocksFor` 每次叫 git 五次，v3 任務頁每次輪詢 card 都會叫 — Task 1 — `changeMapOf` 以 `.git/logs/HEAD`、entry、suite 紀錄的 stat 當 memo key；沒有 reflog（worktree 的 `.git` 是檔）就不記、每次讀，Step 5 跑 `tests/station-v3-budget.test.js`。
- B 的 `blocksFor` 還沒落地，`taskcard.blocksFor is not a function` 會讓每張 card 500 — Task 1 — Step 1 先檢查，沒印 `blocksFor ok` 就停。
- `types.ts` import B 的 `Block`，`ChangeMap.tsx` 又 import `Card` — Task 1 — 兩邊都是 `import type`，build 時抹掉；Step 5 的 `npm run check` 驗型別。
- `lib/taskcard.js` 已 require `./suite.js` 與 `./registry.js`，這檔再 require `./taskcard.js` 會不會循環 — Task 1 — `lib/taskcard.js` 的 require（`:5`-`:15`）沒有 `station-v3-card.js`，`lib/suite.js` 的也沒有；Step 2 的測試一載入就會看到循環造成的 undefined。
- 既有案 `cardOf: … notes and counts`（`tests/station-v3-card.test.js:388`）斷言 body < 100 KB、`one model, one body`（`:485`）比兩次 cardOf — Task 1 — 多一個 `blocks: []` 不改這兩條；Step 5 跑整個測試檔。

## Task 1: `cardOf` 帶 `blocks`，`Card` 多 `blocks?: Block[]`

**Files:**
- Modify: `lib/station-v3-card.js` — require `./taskcard.js`、`./suite.js`；`cardOf` 上方加 `changeMapOf()`（呼叫 B 的 `blocksFor`，記在 `v3:blocks|` memo 槽）；`cardOf` 回傳多 `blocks`
- Modify: `station-ui/src/v3/types.ts` — `import type { Block } from './task/ChangeMap'`；`Card` 多 `blocks?: Block[]`
- Test: `tests/station-v3-card.test.js` — 既有檔，末尾加一案
- Read: `lib/taskcard.js` — B Task 2 之後的 `blocksFor(root, gitDir, sessionId, data, run?)`、`stampOf`、`rangeOf`：沒有 merge、沒有 `fk/<id8>` 分支時讀 `HEAD` 上帶 `Fankeel-Task: task-<stamp>` 的 commit
- Read: `station-ui/src/v3/task/ChangeMap.tsx` — B Task 3 的 `export type Block` 與 `blocksOf(card)`（cast 讀 `blocks`）
- Read: `lib/suite.js` — `recordPath(root, data)`（`:572`）
- Read: `lib/registry.js` — `sessionPath(root, id)`（`:208`）

**Interfaces:**
- Consumes: B 的 `blocksFor(root: string, gitDir: string, sessionId: string, data: object, run?: (dir: string, args: string[]) => string | null) → Block[]`（`lib/taskcard.js`，index `## 共用介面` 的 `lib/taskcard.js` 的 `blocks` 列）；B 的 `type Block = { name: string; kind: '+' | '~' | '-'; files: string[]; add: number; del: number; evidence: 'verified' | 'partial' | 'none'; why: string }`（`station-ui/src/v3/task/ChangeMap.tsx`）
- Produces: `GET /station/v3/s/<id>/card` 的 200 body 多 `blocks: Block[]`（沒有任務 commit、沒有 started 或讀不到 git 時是 `[]`）——index `## 共用介面` 的 `lib/station-v3-card.js` 的 `blocks` 列，G 重建 bundle 與重拍時只讀；`station-ui/src/v3/types.ts` 的 `Card.blocks?: Block[]`——index 的 `Card` 列

**Flows:** none
**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 確認 B 的 `blocksFor` 與 `ChangeMap.tsx` 已 commit。沒印 `blocksFor ok`、或 `git log` 沒有輸出，就停下回報：B 的 Task 2 或 Task 3 還沒落地。

```bash
cd F:/ymlab/fankeel
node -e "process.exit(typeof require('./lib/taskcard.js').blocksFor === 'function' ? 0 : 1)" && echo "blocksFor ok"
git log -1 --format='%h %s' -- station-ui/src/v3/task/ChangeMap.tsx
```

2. 寫會失敗的測試。

In `tests/station-v3-card.test.js`, append at the end of the file:

```js
// The task card's change map (plan 2026-11-28-todo-patrol-6 共用介面 `blocks` and `Card`): cardOf carries
// lib/taskcard.js blocksFor's answer. The fixture has no merge and no fk/ branch, so the task's commits
// are HEAD's commits with its Fankeel-Task trailer; a held answer is read again once the reflog moves.
const stampOf = (data) => String(data.started).replace(/[-:]/g, '').slice(0, 15);
test('cardOf carries the change map of the commits the task made, and [] before it made any', () => {
    const f = fixture();
    const memo = new Map();
    assert.deepEqual(card.cardOf(f.root, SID, { model: null, memo }).blocks, []);
    const g = gitIn(f.root);
    fs.mkdirSync(path.join(f.root, 'lib'), { recursive: true });
    fs.writeFileSync(path.join(f.root, 'lib', 'x.js'), 'x\ny\n');
    g('add', 'lib/x.js');
    g('commit', '-q', '-m', 'feat: x', '-m', 'Fankeel-Task: task-' + stampOf(f.data));
    const got = card.cardOf(f.root, SID, { model: null, memo }).blocks;
    assert.deepEqual(got, [{ name: 'lib/', kind: '+', files: ['lib/x.js'], add: 2, del: 0, evidence: 'none', why: 'feat: x' }]);
    assert.deepEqual(card.cardOf(f.root, SID, { model: null }).blocks, got, 'the held answer and a fresh read agree');
});
```

3. 跑它，看它失敗（`cardOf` 還沒帶 `blocks`，第一個 `deepEqual` 拿到 undefined）：

```bash
cd F:/ymlab/fankeel
node --test tests/station-v3-card.test.js
```

4. 改 `lib/station-v3-card.js`。在 `const { stripPlain } = require('./plain.js');` 之後加兩行（`lib/taskcard.js` 不 require 這個檔，沒有循環）：

In `lib/station-v3-card.js`, after the `stripPlain` require line, add:

```js
const taskcard = require('./taskcard.js');
const suite = require('./suite.js');
```

In `lib/station-v3-card.js`, directly above the `// One task's card` comment line, add:

```js
// The card's change map (plan 2026-11-28-todo-patrol-6 共用介面 `blocks`, lib/taskcard.js blocksFor).
// blocksFor asks git five times, so the answer is held under a `v3:` slot while the reflog, the entry
// and the suite record keep their stat. A checkout with no .git/logs/HEAD (a worktree's .git is a
// file) is read every time, rather than held past a commit nothing here would see.
function changeMapOf(root, id, data, memo) {
    let record = null;
    try { record = suite.recordPath(root, data); } catch (e) { record = null; }
    const reflog = statOf(path.join(root, '.git', 'logs', 'HEAD'));
    const key = [reflog, statOf(registry.sessionPath(root, id) || ''), record ? statOf(record) : '-'].join('|');
    const slot = 'v3:blocks|' + root + '|' + id;
    const hold = memo && reflog !== '-';
    const held = hold ? memo.get(slot) : null;
    if (held && held.key === key) return held.blocks;
    const blocks = taskcard.blocksFor(root, root, id, data);
    if (hold) memo.set(slot, { key, blocks });
    return blocks;
}
```

In `lib/station-v3-card.js`, inside `cardOf`'s returned object, after the `notes:` line, add:

```js
        blocks: changeMapOf(root, id, data, memo),
```

改 `station-ui/src/v3/types.ts`。第一行註解之後加一行 import（`ChangeMap.tsx` 也 `import type { Card } from '../types'`；兩邊都是 type-only，build 時抹掉，不成循環）：

In `station-ui/src/v3/types.ts`, after the first comment line, add:

```ts
import type { Block } from './task/ChangeMap';
```

In `station-ui/src/v3/types.ts`, inside `export type Card = {`, after the `counts:` line, add:

```ts
  // 第六輪 L 組：lib/station-v3-card.js cardOf 接上 lib/taskcard.js blocksFor（index 共用介面 `blocks`）；沒有任務 commit 時是空陣列。
  blocks?: Block[];
```

5. 跑它與鄰近的測試、型別檢查，全部要綠：

```bash
cd F:/ymlab/fankeel
node --test tests/station-v3-card.test.js tests/station-v3-routes.test.js tests/taskcard.test.js
FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node --test tests/station-v3-budget.test.js
npm --prefix station-ui test -- src/v3
npm --prefix station-ui run check
```

6. Commit：

```bash
cd F:/ymlab/fankeel
git add lib/station-v3-card.js station-ui/src/v3/types.ts tests/station-v3-card.test.js
git diff --cached --name-only   # 只能印出這三個檔
git commit -F - <<'MSG'
feat(station): v3 任務卡帶改動地圖 blocks

cardOf 接上 lib/taskcard.js 的 blocksFor（第六輪 B），在 reflog、entry、suite 紀錄的 stat 不變時記住答案；Card 型別多 blocks?: Block[]。

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
MSG
git log -1 --format=%h
```

## Coverage

| promise | task |
|---|---|
| lib/taskcard.js — 卡片多一個 `blocks` 陣列：每塊來自任務 .board 的節點（沒有 .board 時依頂層目錄分塊），帶 files、+/− 行數、證據狀態（已驗／部分／沒驗）、why | Task 1 把它接進 v3 card 端點（`cardOf` 的 `blocks`）；`blocks` 本身是 B 組 Task 2（index） |
| index 共用介面：`station-ui/src/v3/types.ts` 的 `Card` — L 在 B 之後把 `blocks?: Block[]` 加進 `Card`，並在 `lib/station-v3-card.js` 的 `cardOf` 接上 B 的 `blocksFor` | Task 1（Step 4，`tests/station-v3-card.test.js` 的新案） |
| index 共用介面：`lib/station-v3-card.js` 的 `blocks` — `/station/v3/s/<id>/card` 回應多一個 `blocks` 陣列 | Task 1 |
| index 共用介面：`ChangeMap.tsx` 的 `Block` — L 只 `import type` | Task 1（Step 4 的 `types.ts` import） |
| station-ui/src/v3/task/TaskPage.tsx、task.css、TaskPage.test.tsx — 改動地圖＋點塊右側面板 | struck — B 組 Task 3（index） |
| hooks/pane-svg.ts — overview：最上面的 v3 關卡區 | struck — A 組（index） |
| hooks/pane-status.ts — 和 pane-svg.ts 同一個任務 | struck — A 組（index） |
| hooks/pane-svg.ts（11-28 使用者補） — 額度區用舊版 `limitsSvg` 原樣 | struck — A 組（index） |
| tests/pane-v3-overview.test.js — 改寫 :152、:169 | struck — A 組（index） |
| skills/fankeel-design/mockup.md — Pane 這條 TODO 的完成條件 | struck — D 組（index） |
| proves it done: render reviewer 照兩張 mockup 走 F1、F2 | struck — F2 的 render 審查在 G 組重建 bundle 之後由 verify 派，不是本組的 task |
