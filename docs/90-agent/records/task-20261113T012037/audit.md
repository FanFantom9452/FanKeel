# Audit：gate 一次寫對

結論：沒有擋 land 的缺陷。找到一處過時句子（subagents.md:1143）和五份計畫文件的狀態還寫 `design-intent`，都不影響程式。其餘 docs-check、residue 的紅字都來自舊分支或別的任務，不是這次改動造成的。

node scripts/docs-check.js
- 2284 份 markdown；78 條引用沒有引文所以不檢查行號（既有）。
- 11 條 gone/moved：docs/90-agent/todo/{design-7,design-8,render-3,render-4,render-gate}.md 連到 task-20261104T042157 的 research 檔（已不在），以及 model-3.md:12 的 lib/stages.js:791。皆為既有 TODO，與本任務無關。

node scripts/residue.js
- 一條已用完的 agent 分支 worktree-agent-ac13fbf7794a0575f（`git branch -D` 可清）；`.fankeel/build/2026-10-09-build-verify-ab` 為空目錄；未追蹤檔無。

knip / deptry：本機未安裝（which 找不到），沒跑。

node scripts/docs-audit.js
- 4 份參考文件落後程式（skills/fankeel-upgrade/SKILL.md、docs/01-guide/concepts.md、tailscale-setup.md 等），其中 concepts.md 的落後正是本任務改 lib/stages.js 造成，內容未講到被改的規則，不需改。
- 五份 gate-first-try 計畫（design、index、a-lib、b-hook、c-rules）列為 design-intent。

- docs/90-agent/reference/subagents.md:1143 × :626 — 1143 還說「`hooks/gate.js` only checks the copy」，626 已寫 gate.js 會驗證後用 `updatedInput` 代換。程式（hooks/gate.js）支持 626，1143 過時。
- docs/90-agent/plans/2026-11-13-gate-first-try-*.md 五份 — frontmatter 仍是 `status: design-intent`，功能已做完，應改 implemented 或歸檔。
- .fankeel/map.md:55 — 只說 gate.js「on a controlled stage it also validates」，這句仍為真，只是漏講代送；map.md 被 git 忽略、由產生器重建，不處理。

adversary: 1 個 sonnet reviewer 唯讀，擊破 1 處（上面的 subagents.md:1143）；layout.md:115、enforcement.md:26/:96、todo/gate-first-try-rate.md 對照 hooks/gate.js、lib/intercepts.js、scripts/sessions.js:162-196 皆成立。
pairs disagree: subagents.md:1143 與 :626。
prompt lens: none
routed: gate-first-try-rate — docs/90-agent/todo/gate-first-try-rate.md（watch，本任務新增）
clean: docs/02-architecture/layout.md:115、docs/90-agent/reference/enforcement.md:26/:96、todo/gate-first-try-rate.md、todo-check（38 條，連結全通）。
survey-miss: 4 — lib/gates.js, lib/replay.js, docs/02-architecture/layout.md, docs/02-architecture/pipeline.md（以 --root 主 checkout 跑，因 worktree 內找不到任務；不擋關）
land 要注意：docs/90-agent/judgements/2026-11-13-gate-first-try.md 還未提交，在主 checkout，不在此 worktree，land 時要帶上；版本升 0.218.0 在 main 合併後做；sources-doc 紅字在合併 main 後重跑。我沒跑 skills 規則刪除測試（沒有候選）、沒跑 memory-check 與 input-check。

reads:
docs/90-agent/reference/subagents.md — 第 1143 行要改
docs/90-agent/plans/2026-11-13-gate-first-try-index.md — 狀態欄要改
docs/90-agent/judgements/2026-11-13-gate-first-try.md — 主 checkout 未提交，land 要帶

```json gate
{
  "plain": {
    "done": "跑了 docs-check、residue、docs-audit、survey miss，並派一個唯讀 reviewer 挑錯。",
    "result": "沒有擋 land 的缺陷；一句過時句（subagents.md:1143）和五份計畫的 design-intent 狀態可順手改。",
    "decide": "要不要在 land 前改那一句，並把五份計畫標成 implemented。",
    "risk": "knip 與 deptry 沒裝所以沒跑；判決檔在主 checkout 未提交，land 要記得帶；版本升 0.218.0 要在 main 合併後做。"
  },
  "questions": [
    {
      "header": "Audit→Land",
      "question": "Audit -> Land | fankeel : gate 一次寫對，要不要 land？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "進 land，順手改 subagents.md:1143 並把五份計畫標成 implemented；判決檔從主 checkout 帶上。"},
        {"label": "Stay in Audit", "description": "先不 land，留在 audit 再看一輪；目前沒有未決的缺陷，只有上面兩項小修。"},
        {"label": "暫停", "description": "停在這裡，什麼都不改，之後再接。"}
      ]
    }
  ],
  "next": "Land：改 subagents.md:1143、計畫改 implemented，帶上判決檔，合併後升 0.218.0"
}
```
