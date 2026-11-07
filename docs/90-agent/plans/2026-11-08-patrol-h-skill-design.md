---
status: design-intent
last_verified: 2026-11-08
---

# 主 skill 瘦身詳細設計 Implementation Plan

**Goal:** 把 `docs/90-agent/judgements/2026-11-04-slim-core-concepts.md` 的每條規則逐條對上它現在的程式碼載體，產出一份帶「搬／留」結論的設計文件，並讓 `docs/90-agent/todo/skills-8.md` 指向它。
**Architecture:** 一個需要逐條判斷的任務：先讀 judgement，再為每條規則找到現有載體（`lib/stages.js` 的注入、script 的檢查或拒絕、測試）的 `path:line`，寫成一張表；用一行 node 指令數表列對 judgement 規則，缺一條就失敗。這一輪只產出設計，不動 `skills/fankeel/SKILL.md`，也不動 `tests/skill-size.test.js`；搬移的 build 是後續任務。
**Tech Stack:** Node `>=22.13`；設計文件是 markdown，沒有新相依。
**Spec:** `../records/task-20261107T175528/survey.md`

## Global Constraints

由 `node F:/ymlab/fankeel-dist/scripts/map.js`（輸出 `.fankeel/map.md`）、`CONTRIBUTING.md`（本 repo 沒有 `CLAUDE.md` 和 `AGENTS.md`）與 `package.json` 產生。

- 沒有 `CLAUDE.md`；慣例寫在 `CONTRIBUTING.md`。
- `package.json`：`"engines": { "node": ">=22.13" }`；沒有 `dependencies`，不加相依套件。
- 測試指令：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`（`npm test`）；快速版 `npm run test:fast`。本任務不寫測試檔，只跑下面的 node 指令。
- `.fankeel/docs.json` 沒有 `role: design` 的 bucket；`docs/90-agent/plans`（`role: plan`）是過去放 `*-design.md` 的地方（例：`docs/90-agent/plans/2026-11-04-skill-slim-design.md`），設計文件也放這裡，frontmatter 用 `status: design-intent`。
- 文件歸檔照 `.fankeel/docs.json` 的 `audience` preset；新頁要補 `docs/README.md` 的索引列（`CONTRIBUTING.md` 的 Documentation 列）。這一列由 controller 在 land 時補，implementer 不動 `docs/README.md`，只在報告裡指出缺這一列。
- TODO 條目由 `scripts/todo.js` 管，本輪不執行 `todo.js done`：完成標準要求搬移已落地。條目本文至少 200 字元，要寫來源、要變成什麼、完成的標準（`docs/90-agent/reference/todo.md`）。
- `tests/skill-size.test.js` 的 `CAPS.fankeel` = 44100（目前 `skills/fankeel/SKILL.md` 為 44096 位元組）：本輪不碰這個數，也不碰 `skills/fankeel/SKILL.md`。
- 引用程式碼一律 `path:line`；沒讀到的寫 `unverified`，不憑記憶填。
- 設計文件與 TODO 本文用繁體中文，程式碼與路徑照原樣。
- 每次 fankeel 變更都發版（auto-memory）：本輪只改文件，只跑 `version.js` 與 `todo-check.js` 兩項，由 controller 處理，implementer 不碰版本。
- commit 訊息結尾加 `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`；implementer 不 commit。

## Risks

- judgement 的規則表（`### 九項核心概念的載體（A 之後）`）之外，還有只出現在風險段與三任務總表的規則（`context.js add`、只活在 rationale.md 的細則、`copy each one`）— Task 1 — 先列出「規則集」＝表內每列加這三類，再寫設計表，缺一條檢查就失敗。
- judgement 引的行號是 2026-11-04 在 worktree 量的，主樹之後改過（`skills/fankeel/SKILL.md` 現為 44096 位元組）— Task 1 — 每個 `path:line` 都在現在的檔案上重新 `grep -n` 確認，行號不一致就以現在為準並註明。
- 把「留」寫成沒有載體的理由 — Task 1 — 判斷一條規則可以搬走的條件是它另有 script、注入或測試載體；沒有載體的規則一律寫「留」，並寫要補什麼載體才能搬。
- 設計誤改 `skills/fankeel/SKILL.md` 或 `tests/skill-size.test.js` — Task 1 — 這兩個檔只讀，Files 區塊沒有列為 `Modify:`。

## Task 1: 逐條規則的搬／留設計與檢查

**Files:**
- Modify: `docs/90-agent/plans/2026-11-08-skill-slim-detail-design.md` — 新建的設計文件（design 用途的頁放在 plan bucket）
- Modify: `docs/90-agent/todo/skills-8.md` — 本文改為指向設計，並把還沒做的後續 build 寫成剩下的工作
- Read: `docs/90-agent/judgements/2026-11-04-slim-core-concepts.md` — 規則來源：`### 九項核心概念的載體（A 之後）` 表、`### 三任務總表`、`### 風險逐條`
- Read: `skills/fankeel/SKILL.md` — 每條規則現在寫在哪一段，以及各段位元組數（`grep -n '^## '` 加 `wc -c`）
- Read: `lib/stages.js` — ALWAYS 與各站 rules 的注入載體
- Read: `lib/render.js` — brain brief 的規則載體
- Read: `lib/profile.js` — dispatch floor 的載體
- Read: `hooks/gate.js` — gate 形狀的強制
- Read: `tests/skills.test.js` — 錨定規則的測試
- Read: `tests/skill-size.test.js` — 目前的上限與註解，只讀不改
- Read: `docs/90-agent/todo/skills-8.md` — 現有本文與 frontmatter
- Read: `docs/README.md` — 索引列格式；新頁的索引列由 controller 在 land 時補，本任務不改它，報告裡指出缺這一列
- Read: `../records/task-20261107T175528/survey.md` — spec：skills-8 的 do now 判定與 architectural 分類
- Read: `scripts/*.js` — Step 2 找 script 的檢查或拒絕載體（例：`scripts/task.js`、`scripts/skills-check.js`、`scripts/input-check.js`）
- Read: `tests/*.test.js` — Step 2 找測試載體（例：`tests/skills.test.js`、`tests/plugin-path.test.js`、`tests/rationale.test.js`）

**Interfaces:**
- Consumes: none
- Produces: 設計文件 `docs/90-agent/plans/2026-11-08-skill-slim-detail-design.md`，裡面有一張五欄表 `| rule | current carrier | 搬/留 | reason | target |`：第一欄逐字照抄 judgement 規則表的第一欄（加上 Step 1 的 8 條額外規則 id）、第二欄是 `path:line`（可多個）、第三欄以 `搬` 或 `留` 開頭、第四欄是理由、第五欄是搬去哪（留的寫 `—`）。後續 build 任務（本輪不做）依這張表搬移並降 `CAPS.fankeel`。

**Dispatch:** implementer, opus — 逐條規則要判斷「搬走之後還有沒有第二載體」，是設計判斷，不是照抄；寫錯一條就是 fankeel 的核心規則失去載體。

- [ ] **Step 1: 列出規則集**

Run:

```
node -e "const fs=require('fs');const j=fs.readFileSync('docs/90-agent/judgements/2026-11-04-slim-core-concepts.md','utf8');const sec=j.split('### 九項核心概念的載體')[1].split('\n###')[0];console.log(sec.split('\n').filter(l=>/^\|/.test(l)).slice(2).map(l=>l.split('|')[1].trim()).join('\n'))"
```

Expected: 印出表內每一列的第一欄（目前 10 列，從 `gate 形狀（三選項、option one 核准、暫停）` 到 `分工原則「Nothing load-bearing lives only in a skill」`）。這 10 條加上下面 8 條額外規則就是規則集（共 18 條）；額外規則的第一欄必須逐字用這些 id：

- `context.js add 程序句與 openingLines 缺口`（judgement 「A 具體要改」Task 3：`scripts/task.js` openingLines 加一行、`tests/skills.test.js:157-160`）
- `十個 stage skill 的指向句`（Task 3／D:23：`<plugin>` 是本檔往上兩層）
- `Task 11 保留 :547-553`
- `Task 12 eighteen places`
- `Task 14 註解矛盾`（P:1200-1201 對 P:367／D:22）
- `只活在 rationale.md 的細則`（audit/rationale.md:57、:114、:125；plan/rationale.md:43；build/rationale.md:165、:313）
- `copy each one`（「未補回」C 項）
- `C 的六句 because… 理由句`（「未補回」C 項其餘六句）

- [ ] **Step 2: 找每條規則現在的載體**

對規則集的每一條：在 `skills/fankeel/SKILL.md` 找它現在寫在哪（`grep -n`），再在 `lib/stages.js`、`lib/render.js`、`lib/profile.js`、`hooks/gate.js`、`scripts/*.js`、`tests/*.test.js` 找它的程式碼或測試載體，記下 `path:line`。找不到載體的規則，載體欄寫 `無`，結論只能是 `留`。

- [ ] **Step 3: 寫設計文件**

In `docs/90-agent/plans/2026-11-08-skill-slim-detail-design.md`, create the file in 繁體中文 with: frontmatter（`status: design-intent`、`last_verified: 2026-11-08`、`source_of_truth: docs/90-agent/judgements/2026-11-04-slim-core-concepts.md`）；`**Spec:**` 指向 survey；`## 結論`（兩三句：預計能搬多少位元組、新上限的估算方式）；`## 規則表`（Interfaces 寫的五欄表，每條規則一列，第一欄逐字照抄）；`## 段落表`（`| section | bytes | 搬/留 | target reference page |`，主 skill 每個 `## ` 段一列，用 `wc -c` 量得的數字，範圍包括 judgement 提到的 Calibration 成因表、Subagents 量測、Task memory、While the mode is on）；`## 後續 build`（要搬的段落順序、每一步要先補的載體、`tests/skill-size.test.js` 的 `CAPS.fankeel` 改為搬完後量到的位元組數向上取到 100 的倍數）。

- [ ] **Step 4: 三項檢查**

First, every rule id of the set is its own table row with a verdict and a non-empty reason. Run:

```
node -e "const fs=require('fs');const j=fs.readFileSync('docs/90-agent/judgements/2026-11-04-slim-core-concepts.md','utf8');const sec=j.split('### 九項核心概念的載體')[1].split('\n###')[0];const ids=sec.split('\n').filter(l=>/^\|/.test(l)).slice(2).map(l=>l.split('|')[1].trim()).concat(['context.js add 程序句與 openingLines 缺口','十個 stage skill 的指向句','Task 11 保留 :547-553','Task 12 eighteen places','Task 14 註解矛盾','只活在 rationale.md 的細則','copy each one','C 的六句 because… 理由句']);const d=fs.readFileSync('docs/90-agent/plans/2026-11-08-skill-slim-detail-design.md','utf8');const rows=d.split('\n').filter(l=>/^\|/.test(l)).map(l=>l.split('|').slice(1,-1).map(c=>c.trim()));const bad=ids.filter(id=>{const r=rows.filter(c=>c.length===5&&c[0]===id);return r.length!==1||!/^(搬|留)/.test(r[0][2])||!r[0][3]||!r[0][4]||!(/\S+:\d+/.test(r[0][1])||r[0][1]==='無')});console.log(ids.length+' rules, '+bad.length+' without exactly one valid row');if(bad.length)console.log(bad.join('\n'));process.exit(bad.length?1:0)"
```

Expected: `18 rules, 0 without exactly one valid row`, exit 0. Fix the named rows and rerun.

Second, the 段落表 names every `## ` heading of the main skill with a byte count. Run:

```
node -e "const fs=require('fs');const s=fs.readFileSync('skills/fankeel/SKILL.md','utf8');const heads=s.split('\n').filter(l=>/^## /.test(l)).map(l=>l.slice(3).trim());const d=fs.readFileSync('docs/90-agent/plans/2026-11-08-skill-slim-detail-design.md','utf8');const rows=d.split('\n').filter(l=>/^\|/.test(l)).map(l=>l.split('|').slice(1,-1).map(c=>c.trim()));const bad=heads.filter(h=>!rows.some(c=>c.length===4&&c[0].includes(h)&&/^\d+$/.test(c[1])&&/^(搬|留)/.test(c[2])));console.log(heads.length+' headings, '+bad.length+' uncovered');if(bad.length)console.log(bad.join('\n'));process.exit(bad.length?1:0)"
```

Expected: `<n> headings, 0 uncovered`, exit 0.

Third (after Step 5), the skills-8 entry points at the design and is still open. Run:

```
node -e "const fs=require('fs');const t=fs.readFileSync('docs/90-agent/todo/skills-8.md','utf8');const body=t.replace(/^---[\s\S]*?\n---\n/,'').trim();const ok=body.includes('docs/90-agent/plans/2026-11-08-skill-slim-detail-design.md')&&body.length>=200&&/^state:\s*(?!done)\S+/m.test(t);console.log(ok?'skills-8 ok':'skills-8 not ok');process.exit(ok?0:1)"
```

Expected: `skills-8 ok`, exit 0.

- [ ] **Step 5: 更新 skills-8 本文**

In `docs/90-agent/todo/skills-8.md`, replace the body paragraph after the frontmatter (keep the frontmatter lines, `state: ready` included) with text that says, in 繁體中文: 設計已寫成 `docs/90-agent/plans/2026-11-08-skill-slim-detail-design.md`、judgement 的每條規則都有「搬／留」結論；還沒做的是後續 build（依設計把採納的搬移落地、補必要的載體、把 `CAPS.fankeel` 降到新量到的位元組數）；完成標準不變：搬移落地、上限降到新量到的位元組數、被搬走的規則在程式碼或測試裡仍有載體。It must be at least 200 characters and must contain the design's path. Start the body with:

```md
來源：skills-6 與 2026-11-07 第二輪盤點的 survey gate；設計已於 2026-11-08 寫成 docs/90-agent/plans/2026-11-08-skill-slim-detail-design.md，
```

(in `docs/90-agent/todo/skills-8.md`; the rest of the body follows from the sentence above.)

- [ ] **Step 6: 檢查本文與 TODO**

Run:

```
node F:/ymlab/fankeel-dist/scripts/todo-check.js
git diff --stat
```

Expected: `todo-check.js` 沒有針對 `skills-8` 的問題；`git diff --stat` 只列 `docs/90-agent/todo/skills-8.md`（設計檔是新檔，`git status` 才看得到）。`skills/fankeel/SKILL.md` 與 `tests/skill-size.test.js` 不在變更裡。

- [ ] **Step 7: 回報**

報告寫：設計文件路徑、規則數與 Step 4 的輸出行、`docs/README.md` 還缺的索引列（由 controller 補）。不 commit。

## Coverage

| promise | task |
|---|---|
| skills-8 主 skill 瘦身詳細設計 — 讀本文，上輪才開；do now（architectural，走 design 產出設計文件） | Task 1 |
| 設計文件路徑；judgement 每條規則一行「搬／留」 | Task 1 |
| 新設計文件（design bucket）一份；不改 `skills/fankeel/SKILL.md` | Task 1 |
