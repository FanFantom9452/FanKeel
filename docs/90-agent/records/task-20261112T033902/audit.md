# Audit 報告

結論：verify 交來的三處行號偏移已修好（docs-check 的失效引用由 13 降到 10），但還有 6 處 reference 頁和 4 處 todo 頁的行號引用是舊的，不在本任務範圍，只列出不動。

node F:/ymlab/fankeel-dist/scripts/docs-check.js
修後輸出（節錄）：

```
10 references that no longer resolve:
  moved: docs/90-agent/reference/collisions.md:182  hooks/guard.js:324 does not hold `others`  [reference]
  moved: docs/90-agent/reference/collisions.md:200  hooks/guard.js:321 does not hold `targetOf(payload)`  [reference]
  moved: docs/90-agent/reference/collisions.md:203  hooks/guard.js:125 does not hold `if (shell) {`  [reference]
  moved: docs/90-agent/reference/collisions.md:204  hooks/guard.js:133 does not hold `if (payload.agent_id && ...`  [reference]
  moved: docs/90-agent/reference/subagents.md:58  hooks/guard.js:133 does not hold `if (payload.agent_id && ...`  [reference]
  moved: docs/90-agent/reference/subagents.md:88  hooks/guard.js:240 does not hold `if (payload.tool_name === 'Write' || ...`  [reference]
  moved: docs/90-agent/todo/away-12-analysis.md:11  lib/queued.js:46 does not hold `queuedLine`  [todo]
  moved: docs/90-agent/todo/away-12-analysis.md:11  hooks/gate.js:220 does not hold `handoverFor`  [todo]
  moved: docs/90-agent/todo/away-12-analysis.md:47  hooks/wrap-up.js:35 does not hold `unattended`  [todo]
  moved: docs/90-agent/todo/model-3.md:12  lib/stages.js:773 does not hold `model`  [todo]
```

修前多出的三條已消失：`improvement-brief.md:1053`（512 改 518，`touch` 宣告在 `lib/registry.js:518`）、`registry.md:34`（275 改 281，`'sessions/\n'` 在 `lib/registry.js:281`）、`subagents.md:913`（244 改 245，`.concat(promptRules(...))` 在 `lib/render.js:245`）。三處我都用 sed 開檔核對過。

node F:/ymlab/fankeel-dist/scripts/residue.js
輸出被截斷（1652 條以上未列出）。內容是未追蹤且未忽略的路徑，主要在 `.claude/worktrees/*` 與 `.fankeel/build/*` 底下；另有 `git status` 的未追蹤檔 `docs/90-agent/plans/2026-11-10-patrol-h-mutation.md`、`docs/90-agent/todo/away-12*.md`、`pane-20.md`、`retro-1.md`。這些不是本任務產生的，我沒有刪除或搬動。

knip --dependencies · deptry
兩者都沒有安裝（`which` 找不到），未執行。

node F:/ymlab/fankeel-dist/scripts/docs-audit.js
我只讀到前段與被截斷的輸出：docs/01-guide/concepts.md 列為落後於程式碼，另有 sources.md 與其他頁的同檔配對。我沒有逐對派 reader 讀，所以這部分沒有判斷。

memory-check：15 筆索引與檔案一致；兩筆記憶引用的 `scripts/suite.js`、`lib/suite.js` 在寫入後有變動（只列出，不算失敗）。

- docs/90-agent/reference/collisions.md:182,200,203,204 與 subagents.md:58,88 — 引用 `hooks/guard.js` 的行號已偏移，引號內的程式碼還在，只是行數變了。
- docs/90-agent/todo/away-12-analysis.md:11,47 與 model-3.md:12 — todo 頁的行號偏移，其中 away-12-analysis.md 是未追蹤檔。

adversary: 未派（修改只是三個行號，並用 sed 直接比對過）
prompt lens: none
clean: 已讀 `lib/render.js:228-250`、`lib/registry.js:281,518`、三個被修的引用行。
未檢查：code 半邊的三個 reviewer、docs-audit 的逐對 reader、input-check、verify-map。

reads:
lib/render.js — 245 行 promptRules 引用的來源
docs/90-agent/reference/collisions.md — 剩下的 hooks/guard.js 行號偏移
docs/90-agent/reference/subagents.md — :58、:88 的 guard.js 行號

```json gate
{
  "plain": {
    "done": "我把 verify 交來的三處行號偏移（subagents.md、registry.md、improvement-brief.md）改正，並重跑 docs-check。",
    "result": "失效引用由 13 條降到 10 條，三處已修的引用都在原始碼對得上。",
    "decide": "要進 land，還是先把剩下 10 條行號偏移（6 條 reference、4 條 todo）也修掉。",
    "risk": "knip、deptry 沒裝；docs-audit 的逐對 reader 與 code 半邊 reviewer 沒派；residue 有大量未追蹤路徑沒處理。"
  },
  "questions": [
    {
      "header": "Audit→Land",
      "question": "Audit -> Land | fankeel : 漏模組分析，剩下 10 條舊行號要現在修嗎？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "三處指定的行號已修好，進 land 收尾；剩下 10 條行號偏移留在原處，不影響本任務的內容。"},
        {"label": "Stay in Audit", "description": "留在 audit，把 collisions.md、subagents.md 的 guard.js 行號與 todo 頁的行號也改掉，再重跑 docs-check。"},
        {"label": "暫停", "description": "先停在這裡，之後再決定是否處理剩下的行號。"}
      ]
    }
  ],
  "next": "Audit 完成，三處行號已修；等你決定進 land 或續修剩下 10 條。"
}
```
