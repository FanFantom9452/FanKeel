---
status: design-intent
task: task-20261121T100802
---

# TODO 全表盤點（第三輪）— O small-fixes Implementation Plan

**Goal:** docs.json 的 bucket 可以指單一檔，`review.ts` 的兩句註解不再講舊 Sessions 頁與已刪的函式。
**Architecture:** 兩個 task，檔案互不相交。Task 1 在 `lib/docs.js` 的 `roleOf` 與 `bucketOf` 加「路徑完全相等就算在這個 bucket」，附新測試檔與 documents.md 一句說明。Task 2 只改 `station-ui/src/lib/review.ts` 第 84、90 行的註解。
**Tech Stack:** Node `>=22.13`（`package.json` 的 `engines`），`node:test`；station-ui 用 vitest。不加任何依賴。
**Spec:** [survey.md](../records/task-20261121T100802/survey.md)
**Planned at:** b1ff86220

## Global Constraints

- 只改本組 owns 欄的檔：`lib/docs.js`、`tests/docs-single-file-bucket.test.js`、`docs/90-agent/reference/documents.md`、`station-ui/src/lib/review.ts`，與 `docs/90-agent/todo/` 下由 `todo.js done` 改的條目檔。
- 共用 checkout：commit 前一律跑 `git diff --cached --name-only`，只能出現本 task 列的檔；多了別人的檔就停下來回報，不 `git reset`、不 `git stash`。工作樹上 `.fankeel/profile.json`、`docs/90-agent/reports/evidence/**`、`docs/90-agent/reference/tiktok-sources.md`、`rows2.json` 是別人的改動，不 commit。
- 根目錄測試檔開頭是 `'use strict';` 加一段說明它鎖什麼的英文註解（`tests/docs.test.js:1-7`）；臨時目錄用 `tests/tmp.js` 的 `tmp(prefix)`（`tests/tmp.js:27`）。
- `lib/docs.js` 用四格縮排；station-ui 原始檔用兩格，註解是繁體中文。
- 根測試：`node --test tests/<檔>.test.js`；station-ui 測試：`npm --prefix station-ui test -- src/lib/<檔>.test.ts`。派出去的實作者只跑自己 task 的測試檔，不跑整套。
- 關 TODO：在 `F:/ymlab/fankeel` 下跑 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id> --sha <sha>`；`--sha` 必填，`--record` 要配 `--commits`。條目檔不手改。
- commit 訊息要符合 `.fankeel/profile.json` 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`，結尾加 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。

## Risks

- 有呼叫端把 bucket 的目錄路徑本身丟進 `roleOf`／`bucketOf`，原本拿到 null，改了之後拿到那個 bucket — Task 1 — Step 1 先 `grep -rn "roleOf(\|bucketOf(" lib scripts hooks`，逐個看傳進去的是不是檔案路徑；有傳目錄的就停下來回報。
- 有程式把每個 bucket 當目錄讀（`readdirSync`）— Task 1 — 唯一直接碰磁碟的是 `lib/onboard.js:53` 的 `fs.existsSync(path.join(root, b.path))`，單一檔也會回 true，不受影響；Step 1 的 grep 同時看 `\.buckets`，有別處 `readdir` 就停下來回報。
- `review.ts` 被 I 組 Task 2 列為 `Read:`（它的第 5 行 `import { ROUTE } from '@/lib/sessions';`）— Task 2 — 只改第 84、90 行的註解，不動第 5 行，也不增減行數。

## Task 1: bucket 可以指單一檔（docs-22）

關 docs-22。完成條件：宣告 `{path:"PRODUCT.md",role:"reference"}` 後，onboard.js --full 不再把它列為 unfiled，並有測試。`lib/onboard.js:27-30` 的 `unfiledCheck` 就是 `docs.unfiledCount(root)`，所以測 `unfiledCount` 等於測 onboard 那一列。

**Files:**
- Modify: `lib/docs.js` — `roleOf`（:214-229）與 `bucketOf`（:235-244）路徑完全相等時回傳該 bucket
- Modify: `docs/90-agent/reference/documents.md` — 第 17 行「Each bucket is a path and a **role**,」改成說明 path 可以是目錄或單一檔
- Test: `tests/docs-single-file-bucket.test.js`
- Read: `tests/tmp.js` — `tmp(prefix)` 建臨時目錄
- Read: `lib/onboard.js` — `unfiledCheck`（:27-30）呼叫 `docs.unfiledCount`

**Interfaces:**
- Consumes: none
- Produces: `roleOf(tree, rel)` 與 `bucketOf(tree, rel)` 在 `rel === bucket.path` 時分別回傳 `bucket.role` 與 `bucket`；簽名不變

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 查呼叫端（Risks 第一、二條）：

```sh
grep -rn "roleOf(\|bucketOf(" lib scripts hooks | grep -v "^lib/docs.js"
grep -rn "\.buckets" lib scripts hooks | grep -i "readdir" 
```

第二行應該沒有輸出。第一行每個呼叫傳的都是檔案路徑才繼續；否則停下來回報。

2. Write the failing test. 新檔 `tests/docs-single-file-bucket.test.js`：

```js
'use strict';

// A docs.json bucket may name one file rather than a directory: a tool's own
// page at the root (impeccable's PRODUCT.md) is filed by `{ path: 'PRODUCT.md' }`.
// Until docs-22, roleOf and bucketOf skipped `p === b.path`, so a page declared
// that way stayed unfiled for ever and onboard's unfiled row never passed.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const docs = require('../lib/docs.js');
const tmp = require('./tmp.js');

test('a bucket naming one file files that file and nothing beside it', () => {
  const t = docs.normalise({ buckets: [{ path: 'docs', role: 'reference' }, { path: 'PRODUCT.md', role: 'reference' }] });
  assert.equal(docs.roleOf(t, 'PRODUCT.md'), 'reference');
  assert.equal(docs.bucketOf(t, 'PRODUCT.md').path, 'PRODUCT.md');
  assert.equal(docs.roleOf(t, 'PRODUCT-old.md'), null);
  assert.equal(docs.bucketOf(t, 'PRODUCT-old.md'), null);
  assert.deepEqual(docs.unfiledOf(t, ['PRODUCT.md', 'NOTES.md', 'docs/a.md']), ['NOTES.md']);
});

test('a single-file bucket inside a directory bucket keeps its own role', () => {
  const t = docs.normalise({ buckets: [{ path: 'docs', role: 'reference' }, { path: 'docs/old.md', role: 'archive' }] });
  assert.equal(docs.roleOf(t, 'docs/old.md'), 'archive');
  assert.equal(docs.bucketOf(t, 'docs/old.md').role, 'archive');
  assert.equal(docs.roleOf(t, 'docs/new.md'), 'reference');
});

test('on disk, declaring PRODUCT.md takes it off the unfiled count onboard reports', () => {
  const root = tmp('fankeel-docs-file-bucket-');
  fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(root, 'docs', 'a.md'), '# a\n');
  fs.writeFileSync(path.join(root, 'PRODUCT.md'), '# product\n');
  docs.write(root, { buckets: [{ path: 'docs', role: 'reference' }] });
  assert.equal(docs.unfiledCount(root), 1);
  docs.write(root, { buckets: [{ path: 'docs', role: 'reference' }, { path: 'PRODUCT.md', role: 'reference' }] });
  assert.equal(docs.unfiledCount(root), 0);
});
```

3. Run it and watch it fail（`roleOf(t, 'PRODUCT.md')` 是 null）：

```sh
node --test tests/docs-single-file-bucket.test.js
```

4. Write the minimal implementation. In `lib/docs.js`, in `roleOf`, replace

```js
    for (const b of tree.buckets) {
        if (p === b.path) continue;
        if (!p.startsWith(b.path + '/')) continue;
```

with, in `lib/docs.js`:

```js
    for (const b of tree.buckets) {
        // A bucket may name one file (`PRODUCT.md`): that path is filed by being it.
        if (p === b.path) return b.role;
        if (!p.startsWith(b.path + '/')) continue;
```

In `lib/docs.js`, in `bucketOf`, replace

```js
    for (const b of tree.buckets) {
        if (p === b.path || !p.startsWith(b.path + '/')) continue;
```

with, in `lib/docs.js`:

```js
    for (const b of tree.buckets) {
        if (p === b.path) return b;
        if (!p.startsWith(b.path + '/')) continue;
```

`normalise` 已把 buckets 依路徑長度由長到短排（`lib/docs.js:163`），所以 docs/old.md 排在 docs 前面，第二個測試靠的就是這個順序。

5. Write the doc sentence. In `docs/90-agent/reference/documents.md`, replace line 17

```md
Each bucket is a path and a **role**,
```

with, in `docs/90-agent/reference/documents.md`:

```md
Each bucket is a path — a directory, or one file such as a tool's own
`PRODUCT.md` at the root — and a **role**,
```

6. Run it and watch it pass, plus the existing docs tests:

```sh
node --test tests/docs-single-file-bucket.test.js tests/docs.test.js tests/todo-role.test.js
```

7. Commit，再關 TODO：

```sh
git add lib/docs.js tests/docs-single-file-bucket.test.js docs/90-agent/reference/documents.md
git diff --cached --name-only
git commit -m "fix: docs.json 的 bucket 可以指單一檔 (docs-22)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
node F:/ymlab/fankeel-dist/scripts/todo.js done docs-22 --sha "$(git rev-parse --short HEAD)"
```

## Task 2: review.ts 兩句註解不再講舊 Sessions 頁（station-115）

關 station-115。完成條件：grep 這幾個檔案找不到 Sessions.tsx、Projects.tsx 或「到 Sessions」字樣，且 phoneWhy 的測試仍過。上一輪已改好 `lib/station.js` 與 `phoneWhy.ts`，剩 `station-ui/src/lib/review.ts:84` 的「舊 Sessions 比較，lib/sessions.ts:240 compareOf」；同檔 `:90` 的「lib/sessions.ts:174 routesOf 搬來」指向 I 組 Task 2 會刪的函式，一起改。

**Files:**
- Modify: `station-ui/src/lib/review.ts` — 第 84、90 行的 JSDoc 拿掉括號裡的舊出處
- Read: `station-ui/src/lib/phoneWhy.test.ts` — 完成條件要它仍過，只跑不改

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 先證明還有舊字（應印出第 84、90 行）：

```sh
grep -n "Sessions\|sessions.ts:" station-ui/src/lib/review.ts
```

2. Write the change. In `station-ui/src/lib/review.ts`, replace line 84

```ts
/** 2–3 件任務逐站並排（舊 Sessions 比較，lib/sessions.ts:240 compareOf 的 stages）：站照路線順序，沒走的站是 null。 */
```

with, in `station-ui/src/lib/review.ts`:

```ts
/** 2–3 件任務逐站並排：站照路線順序，沒走的站是 null。 */
```

In `station-ui/src/lib/review.ts`, replace line 90

```ts
/** 哪種做法比較貴（lib/sessions.ts:174 routesOf 搬來）：走到 land 而且量到花費而且已結束的任務，按走過哪幾站分組，每件花費取中位，貴的在前。 */
```

with, in `station-ui/src/lib/review.ts`:

```ts
/** 哪種做法比較貴：走到 land 而且量到花費而且已結束的任務，按走過哪幾站分組，每件花費取中位，貴的在前。 */
```

3. Run the checks and watch them pass. 第一行不能有輸出；後兩個測試要綠：

```sh
grep -n "舊 Sessions\|sessions.ts:\|Sessions.tsx\|Projects.tsx\|到 Sessions" station-ui/src/lib/review.ts station-ui/src/lib/phoneWhy.ts lib/station.js
npm --prefix station-ui test -- src/lib/review.test.ts src/lib/phoneWhy.test.ts
```

4. Commit，再關 TODO：

```sh
git add station-ui/src/lib/review.ts
git diff --cached --name-only
git commit -m "docs: review.ts 註解不再講舊 Sessions 頁 (station-115)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
node F:/ymlab/fankeel-dist/scripts/todo.js done station-115 --sha "$(git rev-parse --short HEAD)"
```

## Coverage

| promise | task |
|---|---|
| docs-22 docs bucket｜單檔路徑對不上 — lib/docs.js:221 與 :239 遇到 `p === b.path` 就跳過 | Task 1 |
| station-115 station 註解｜講舊頁名 — lib/station.js 與 phoneWhy.ts 已改好，只剩 station-ui/src/lib/review.ts:84 | Task 2 |
