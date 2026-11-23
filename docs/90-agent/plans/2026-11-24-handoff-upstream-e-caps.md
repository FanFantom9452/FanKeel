---
status: design-intent
task: task-20261123T160542
---

# 換手對回上游 E：調高三份 skill 的位元組上限 Implementation Plan

**Goal:** D 組寫完 ask、design、verify 三份 SKILL.md 之後，把 `tests/skill-size.test.js` 的 `CAPS` 裡這三個上限調到實測大小進位到百，讓 `skill-size` 測試回綠。
**Architecture:** 只改 `CAPS` 的三個數字與它們行尾的註解；數字由 `node scripts/input-check.js --skills` 的實測算出，不用估的。這是 plan gate 上使用者選的「調高三個上限 (Recommended)」，也是該測試開頭註解（`tests/skill-size.test.js:9-16`）寫的做法：量到的大小進位到百。
**Tech Stack:** Node >=22.13（`package.json` `engines`），`node:test`，無外部依賴。
**Spec:** [2026-11-24-handoff-upstream-design.md](2026-11-24-handoff-upstream-design.md)
**Planned at:** 2632dd561

上游原文：TODO「換手｜細節一層層流失」（`docs/90-agent/todo/handoff-5.md`）；這一組不實作 spec 的任何一節，只承接 plan gate 的決定（`.fankeel/build/task-20261123T160542/plan-answer.md`）。

## Global Constraints

- `package.json`：`"engines": { "node": ">=22.13" }`，沒有 `dependencies`；不得新增依賴。
- `tests/skill-size.test.js` 的寫法照現有：`CAPS` 一行一個 skill，數字後面是行尾註解，記這個上限被哪一次改動調高（`:18-30`）；新的理由接在原註解後面，用「, then 」或「; + 」接，照該行原本的接法。
- 上限 = 實測位元組數除以 100 無條件進位再乘 100（`Math.ceil(bytes / 100) * 100`），和測試開頭註解（`:9`）說的「rounded up」一致；實測小於等於原上限時，那一個不動。
- 只動 `fankeel-ask`、`fankeel-design`、`fankeel-verify` 三行，其他 skill 的上限不碰。
- 鄰居 session `ac20971e` 在改 `lib/stages.js`、`hooks/gate.js`、`lib/stagegate.js`、`docs/90-agent/reference/enforcement.md`；這一組不碰。

## Risks

- D 組還沒寫完就跑，量到的是舊大小 — Task 1 — 第一步先確認三份 SKILL.md 都已含 D 組的新段落（grep `upstream.js sources`），沒有就回 `blocked: group D not landed`。

## Task 1: 三個上限調到實測大小

**Files:**
- Modify: `.fankeel/build/task-20261123T160542/scratch/e-caps.js` — 改寫上限用的一次性 script，不 commit
- Modify: `tests/skill-size.test.js` — `CAPS` 的 `fankeel-ask`、`fankeel-design`、`fankeel-verify` 三行的數字與行尾註解
- Read: `skills/fankeel-ask/SKILL.md` — D 組改完後的大小
- Read: `skills/fankeel-design/SKILL.md` — D 組改完後的大小
- Read: `skills/fankeel-verify/SKILL.md` — D 組改完後的大小
- Test: `tests/skill-size.test.js`

**Interfaces:**
- 無對外介面；只讀 `scripts/input-check.js --skills` 印的 `<bytes> B … skills/<name>/SKILL.md` 行。

**Dispatch:** implementer, sonnet — 一個檔、三個數字，計畫帶了全部程式碼。

1. 確認 D 組已落地，並看現在紅在哪裡：

```bash
cd F:/ymlab/fankeel/.fankeel/worktrees/3afce359 && grep -l "upstream.js sources" skills/fankeel-ask/SKILL.md skills/fankeel-design/SKILL.md skills/fankeel-verify/SKILL.md && node --test tests/skill-size.test.js
```

   三個檔名都要印出來；少一個就回 `blocked: group D not landed`。`skill-size` 這時應該紅，訊息是 `<skill> is <n> bytes, cap <cap>`。

2. 寫 `.fankeel/build/task-20261123T160542/scratch/e-caps.js`，用實測算出新上限，改寫 `tests/skill-size.test.js` 那三行的數字並接上理由：

```js
// .fankeel/build/task-20261123T160542/scratch/e-caps.js — 改寫 tests/skill-size.test.js，不手改
const fs = require('fs');
const file = 'tests/skill-size.test.js';
let src = fs.readFileSync(file, 'utf8');
for (const name of ['fankeel-ask', 'fankeel-design', 'fankeel-verify']) {
    const bytes = fs.statSync('skills/' + name + '/SKILL.md').size;
    const re = new RegExp("(\\s'" + name + "': )(\\d+)(,\\s*//.*)$", 'm');
    const m = src.match(re);
    if (!m) throw new Error('no cap line for ' + name);
    const cap = Math.max(Number(m[2]), Math.ceil(bytes / 100) * 100);
    if (cap === Number(m[2])) continue;
    src = src.replace(re, m[1] + cap + m[3] + ', then the upstream cold-read rule (11-24 handoff-upstream D)');
    console.log(name + ': ' + m[2] + ' -> ' + cap + ' (' + bytes + ' B)');
}
fs.writeFileSync(file, src);
```

   存成 `.fankeel/build/task-20261123T160542/scratch/e-caps.js` 後在 worktree 根目錄跑 `node .fankeel/build/task-20261123T160542/scratch/e-caps.js`（`F:/ymlab/fankeel/.fankeel/build/...` 的絕對路徑也可），每個調高的 skill 印一行 `<name>: <舊> -> <新> (<bytes> B)`。

3. 測試回綠：

```bash
cd F:/ymlab/fankeel/.fankeel/worktrees/3afce359 && node --test tests/skill-size.test.js && git diff --stat tests/skill-size.test.js
```

   `skill-size` 全綠，diff 只動三行。

## Coverage

| promise | task |
|---|---|
| plan gate 使用者選「調高三個上限 (Recommended)」：D 組多擁有 tests/skill-size.test.js，把三個上限調到實測大小進位到百 | Task 1（拆成 E 組，因為上限要等 D 組三份 skill 都寫完才量得準） |
