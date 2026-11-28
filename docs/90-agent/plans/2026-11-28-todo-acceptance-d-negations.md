---
status: design-intent
task: task-20261128T145612
---

# TODO 驗收三段 — D negations Implementation Plan

**Goal:** `negations` 不再把「別人、別家、別處、別的」當否定，整份判決略過使用者原話段與 `>` 引用列，表格列照掃；inject-8 的兩份判決誤抓數寫進測試。
**Architecture:** 只改 lib/upstream.js 的 `NEGATION` 與 `negations()` 迴圈：`別` 加一個 negative lookahead；整份讀入的上游（沒有 `from`/`to`）先算出要略過的行集合（`wordsOf` 的使用者原話段 ＋ `>` 開頭的列），迴圈跳過它們。給了行範圍的上游（`sources` 印出的 `words <file>:<from>-<to>`，即 TODO 的使用者原話）照舊整段掃，handoff-upstream 的冷讀檢查不變。簽名 `negations(upstream, productText) → [{ file, line, keyword }]` 不變。
**Tech Stack:** Node >= 22.13（package.json `engines`），CommonJS，`node:test` ＋ `node:assert/strict`，不加任何 dependency。
**Spec:** [2026-11-28-todo-acceptance-design.md](2026-11-28-todo-acceptance-design.md) §5（§7 的 upstream 回歸測試一條）
**Planned at:** 259f4d72d

## Global Constraints

- lib/ 檔案 4 格縮排、`'use strict';` 開頭、`module.exports = {...}` 匯出；tests/ 檔案 2 格縮排（見 lib/upstream.js:1-16、tests/upstream.test.js:1-10）。
- 全套指令是 `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`（package.json:11）；新測試檔放在 tests/ 根下、檔名 `*.test.js` 就會被收進全套。實作者只跑自己的測試檔與下面點名的兩支既有測試，不跑全套。
- `module.exports` 的名單 `{ sources, negations, tally, brief, judgementNumber }`（lib/upstream.js:206）不增不減；`negations` 的簽名與回傳形狀不變（index `## 共用介面` 的 `negations` 列）。
- 既有測試照舊通過，一字不改：tests/upstream.test.js（含 :88 與 :240 兩支「給了行範圍就只看那幾行、使用者原話行照報」的測試，以及 :205 的 `108:138「一題多選」`）、tests/todo-from.test.js（scripts/todo.js:187 經 `--from` 呼叫 `negations`）。
- 判決檔是紀錄，不改：docs/90-agent/judgements/2026-11-24-workflow-users-first.md、docs/90-agent/judgements/2026-11-26-todo-skill-injection.md 只讀。
- inject-8 的內文不在 worktree（主 checkout 未追蹤的 F:/ymlab/fankeel/docs/90-agent/todo/inject-8.md，E 組會重寫它），所以照 2026-11-28 的原文內嵌在測試檔，不讀那個路徑，也不新增 tests/fixtures 下的檔（不在本組 owns）。
- CJK 字元直接寫進檔案，不用 `\u` 跳脫。

## Risks

- 設計 §5 說誤抓「降到只剩真正的不採用行」，但 §5 的三條規則實測只降到 8 條與 10 條（9→8、21→10，在 scratch 原型上量的）：users-first 的 :31-35 使用者原文寫在 `### 使用者在這場對話說的（…原文）` 標題下、不是 `使用者原話` 段，:19 是「使用者說：「…」」，:23、:150 的「不要看的」是內容描述；todo-skill-injection 剩的是清單列、選項列與表格列。— Task 1 — 測試寫實測的行號清單，不是「只剩真的」；差距寫在 notes 檔給 plan 站，不在本組另加規則。
- 略過使用者原話會打壞 handoff-upstream：`scripts/upstream.js sources` 把 TODO 的使用者原話以 `<file>:<from>-<to>` 交給 `negations`，tests/upstream.test.js:88、:240 要求那幾行照報。— Task 1 — 只在上游沒有 `from`/`to`（整份讀入）時略過；先跑 tests/upstream.test.js 確認 :88、:240 綠。
- 「別的」排除會不會吃掉真的「別」禁止句：`別的` 之後接名詞（別的 session），`別再…` `別用…` 不受影響。— Task 1 — 測試同時斷言 `別再用舊做法` 仍被報。

## Task 1: negations 排除別人類與引用列，回歸測試寫 inject-8 的兩份判決

**Files:**
- Modify: `lib/upstream.js` — `NEGATION` 的 `別` 加 `(?![人家處的])`；新增 `QUOTE` 與 `quotedLines()`；`negations()` 對整份上游跳過那些行
- Test: `tests/upstream-negation.test.js`
- Read: `docs/90-agent/judgements/2026-11-24-workflow-users-first.md` — 回歸例一，測試讀它，不改
- Read: `docs/90-agent/judgements/2026-11-26-todo-skill-injection.md` — 回歸例二，測試讀它，不改
- Read: `tests/upstream.test.js` — 既有 negations 測試，必須照舊綠，不改
- Read: `scripts/upstream.js` — :94 的 handoff-upstream 呼叫點，行為不變，不改
- Read: `scripts/todo.js` — :187 的 `--from` 呼叫點，不改

**Interfaces:**
- Consumes: none
- Produces: `negations(upstream, productText) → [{ file, line, keyword }]`（簽名不變；`upstream` 項目沒有 `from`/`to` 時略過使用者原話段與 `>` 列；`別人／別家／別處／別的` 不算否定）

**Components:** none

**Dispatch:** implementer, opus, high — architectural 類任務的 floor（`dispatch.floor` 說明，lib/profile.js:34），不另加理由。

1. Write the failing test. 在 `tests/upstream-negation.test.js` 寫入：

```js
'use strict';
// todo-acceptance §5 (docs/90-agent/plans/2026-11-28-todo-acceptance-design.md):
// negations stops reading 別人／別家／別處／別的 as a prohibition and skips the
// lines a whole judgement quotes — its 使用者原話 sections and `>` lines —
// while table rows stay scanned. An upstream given as a span is the words
// themselves and is read whole, as tests/upstream.test.js:88 and :240 hold.
// The regression pair is inject-8's two judgements against inject-8's body.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const upstream = require('../lib/upstream.js');

const ROOT = path.join(__dirname, '..');
const USERS_FIRST = 'docs/90-agent/judgements/2026-11-24-workflow-users-first.md';
const INJECTION = 'docs/90-agent/judgements/2026-11-26-todo-skill-injection.md';
const judgement = (rel) => {
  const text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  return { file: rel, text, number: upstream.judgementNumber(text) };
};
const lines = (up, product) => upstream.negations(up, product || '').map((f) => f.line);

// F:/ymlab/fankeel/docs/90-agent/todo/inject-8.md as it stood on 2026-11-28,
// untracked in the main checkout and rewritten by §6 afterwards.
const INJECT_8 = `---
label: inject
title: design 拆分｜沒量 eval
description: 現在：11-27 已把 design SKILL.md 的畫圖步驟搬到步驟檔，21.4K 縮到 12.5K。 缺什麼：判決要求的 eval 前後對照沒跑，紀錄裡沒有數字。 不補會怎樣：不知道拆了有沒有變好，後面各站要不要照拆沒有依據。
state: ready
---

來源：2026-11-28 使用者問注入分段何時討論；判決 docs/90-agent/judgements/2026-11-24-workflow-users-first.md 任務二（:171 起）要求「量完才決定 plan、verify 要不要跟，eval 沒進步就停」。task-20261127T011637 的 plan-2 排了這次 eval（約 3–5 美元），但 verify/build 紀錄裡找不到結果。
要做的：用 11-05 瘦身那次的量法（7 過 7 敗 → 8 過 6 敗），在拆前的 commit 與現在的 main 各跑一次。
完成條件：拆前、拆後兩組通過與失敗的數字並列寫進這條 TODO；寫明拆後通過數不少於拆前（是＝可以往下拆，否＝停在 design 並寫原因）；另外找一個沒有畫面的 design 任務，確認它的對話紀錄裡沒讀那個步驟檔。
`;

test('negations: 別人、別家、別處、別的 name someone else; 別 before a verb still forbids', () => {
  const up = [{ file: 'a.md', text: '別人會用\n別家廠商\n存到別處\n別的 session\n別再用舊做法\n', number: null }];
  assert.deepEqual(lines(up), [5]);
});

test('negations: `>` quote lines of a whole judgement are skipped, indented ones too', () => {
  const up = [{ file: 'j.md', text: '# 1 — t\n\n> 不要推上去\n  > 不准改\n不要甲\n', number: 1 }];
  assert.deepEqual(lines(up), [5]);
});

test('negations: a 使用者原話 section of a whole judgement is skipped to its blank line', () => {
  const up = [{ file: 'j.md', text: '使用者原話（2026-11-26）：\n不要推上去\n\n不要甲\n', number: null }];
  assert.deepEqual(lines(up), [4]);
});

test('negations: a table row is still scanned — judgements write 不採用 in tables', () => {
  const up = [{ file: 't.md', text: '| 選項 | 判定 |\n|---|---|\n| 甲 | 不採用「乙案」 |\n', number: null }];
  assert.deepEqual(upstream.negations(up, ''), [{ file: 't.md', line: 3, keyword: '乙案' }]);
});

test('negations: an upstream given as a span is read whole, 使用者原話 and `>` lines included', () => {
  const up = [{ file: 'x.md', text: '使用者原話：不要乙\n> 不要丙\n', number: null, from: 1, to: 2 }];
  assert.deepEqual(lines(up), [1, 2]);
});

test('negations: inject-8 against 2026-11-24-workflow-users-first drops 214「別的領域」, 9 → 8', () => {
  // Before §5: 19, 23, 33, 34, 35, 121, 150, 209, 214.
  assert.deepEqual(lines([judgement(USERS_FIRST)], INJECT_8), [19, 23, 33, 34, 35, 121, 150, 209]);
});

test('negations: inject-8 against 2026-11-26-todo-skill-injection drops every 別人／別家／別的 line, 21 → 10', () => {
  // Before §5: 54, 63, 73, 90, 91, 103, 109, 122, 125, 127, 133, 135, 138,
  // 139, 153, 162, 228, 229, 238, 271, 272.
  assert.deepEqual(lines([judgement(INJECTION)], INJECT_8), [54, 63, 90, 91, 122, 135, 162, 228, 238, 271]);
});
```

2. Run it and watch it fail:

```
node --test tests/upstream-negation.test.js
```

預期：第 1、2、3、6、7 支紅（`別人…` 被報、`>` 列與使用者原話段被報、兩份判決仍是 9 與 21 條）；第 4、5 支已經綠（表格列與範圍上游是現行行為，它們守住不被改壞）。

3. Write the minimal implementation. 在 `lib/upstream.js`，把 :14-16 的註解與 `NEGATION` 換成：

```js
// 別 only as an imperative — 特別、分別、個別… are not a prohibition, nor are
// 別人、別家、別處、別的, which name someone or somewhere else — and 要不要／
// 能不能 ask a question rather than forbid one (todo-acceptance §5).
const NEGATION = /(?<!要)不要|不用|不准|不得|(?<!能)不能|不可|(?<![特個分區類性識差告級辨派])別(?![人家處的])|禁止|不採用|走不通|never|do not|don't/i;
const QUOTE = /^\s*>/;
```

在 `lib/upstream.js`，`negations()` 正上方（`spanOf` 之後）加：

```js
// The 0-based lines a whole upstream quotes rather than rules: its 使用者原話
// sections and its `>` lines. Table rows stay — judgements write 不採用 in
// them. A span (`sources` prints a TODO's 使用者原話 that way) is those words
// themselves, so it skips nothing.
function quotedLines(u, lines) {
    const out = new Set();
    if (u.from != null) return out;
    for (const w of wordsOf(lines)) {
        for (let n = w.from; n <= w.to; n++) out.add(n - 1);
    }
    lines.forEach((line, i) => {
        if (QUOTE.test(line)) out.add(i);
    });
    return out;
}
```

在 `lib/upstream.js` 的 `negations()`，把迴圈換成：

```js
function negations(upstream, productText) {
    const product = String(productText || '');
    const out = [];
    for (const u of upstream || []) {
        const file = String(u.file).replace(/\\/g, '/');
        const number = u.number == null ? null : Number(u.number);
        const lines = linesOf(u.text);
        const [lo, hi] = spanOf(u, lines);
        const quoted = quotedLines(u, lines);
        for (let i = Math.max(bodyStart(lines), lo - 1); i < hi; i++) {
            if (quoted.has(i) || !NEGATION.test(lines[i])) continue;
            const keyword = keywordOf(lines[i]);
            if (product.includes(keyword) || cited(product, { file, line: i + 1, number })) continue;
            out.push({ file, line: i + 1, keyword });
        }
    }
    return out;
}
```

`module.exports` 不動（`quotedLines` 不匯出）。

4. Run it and watch it pass, together with the two existing suites that call `negations`:

```
node --test tests/upstream-negation.test.js tests/upstream.test.js tests/todo-from.test.js
```

預期全綠。若第 6 或第 7 支的行號清單不同，先確認兩份判決檔在 HEAD 沒被改過（`git log -1 --format=%h -- docs/90-agent/judgements/2026-11-24-workflow-users-first.md docs/90-agent/judgements/2026-11-26-todo-skill-injection.md`），不要改判決檔去湊數字；清單照實測改，並在回報裡寫出差異。

5. Mutation check（§7 的 verify mutation，本組兩條檢查各拿掉一次）：把 `(?![人家處的])` 暫時拿掉，第 1、6、7 支要紅；把 `if (u.from != null) return out;` 之後的兩個迴圈暫時拿掉，第 2、3 支要紅；還原後再跑一次第 4 步的指令全綠。

6. Commit:

```
git add lib/upstream.js tests/upstream-negation.test.js
git commit -m "fix: negations 排除別人／別家／別處／別的，整份判決略過使用者原話與引用列"
```

## Coverage

| promise | task |
|---|---|
| lib/upstream.js:16 的 `NEGATION` 把「別人、別家、別處、別的」排除在外。 | Task 1 |
| `negations` 照舊掃表格列（判決有 205 處表格列寫了不採用，不能略過），只略過 `使用者原話` 那幾行與 `>` 引用列。 | Task 1 |
| 改到 scripts/upstream.js:94 的 handoff-upstream 檢查，兩處現有測試照舊通過；回歸例用 inject-8 的兩份判決，誤抓從 9 條和 21 條降到只剩真正的不採用行，數字寫進測試。 | Task 1 — 數字是 9→8、21→10，§5 的三條規則降不到「只剩真正的不採用行」，見 Risks 與 notes |
| lib/upstream.js 的回歸測試：inject-8 的兩份判決誤抓數。 | Task 1 |
