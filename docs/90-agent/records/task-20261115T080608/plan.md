docs/90-agent/plans/2026-11-16-away-stuck-index.md — 19 tasks，分成八組

這份 spec 要改十九個檔，一份計畫最多只能放三個 task、800 行，所以我拆成一份索引加八份分組計畫。組與組之間只透過索引的 `## 共用介面` 表相連（表裡寫出每個跨組名字的精確形狀）。施工順序是：A、B、C 三組同時做；D、E、F、G 等前三組做完再一起做；H 最後做。

1. A 計畫的 Delete 項目（2 個 task）— lib/plantasks.js, lib/detail.js, scripts/ledger.js, skills/fankeel-plan/SKILL.md, agents/fankeel-planner.md
2. B stuck 紀錄（3 個 task）— lib/registry.js, scripts/task.js, lib/queued.js
3. C guard 只放行清單上的路徑（2 個 task）— lib/guard.js
4. D 交棒題列出刪檔清單（2 個 task）— lib/stages.js, lib/stagegate.js, lib/handoff.js, hooks/gate.js, hooks/resume.js, hooks/gate-write.js
5. E 過期鎖（2 個 task）— scripts/commit.js, docs/90-agent/reference/collisions.md
6. F 交棒中的 stop hook 與 StopFailure（3 個 task）— lib/stop.js, hooks/stop.js, hooks/stop-failure.js, .claude-plugin/plugin.json, 以及 hook 數量相關的文件與測試
7. G 回來先看到（3 個 task）— hooks/inject.js, hooks/pane.ts, hooks/pane-status.ts, lib/mobile.js, lib/station.js, assets/station/mobile.js
8. H 文件與整段模擬（2 個 task）— docs/90-agent/reference/away-stops.md, tests/away-sim.test.js

constraints：Global Constraints 寫在每份組計畫裡，來源是 map.md、CONTRIBUTING.md 與 package.json。最重要的幾條是：Node >=22.13；不得加相依套件；`lib/` 不得 require `scripts/` 或 `hooks/`；每個匯出的名字都要有使用者；`hooks/` 下多一個新檔算 Behavior 等級的改動，由 land 階段在合併說明裡交代。

lint：索引是 clean。各組計畫只剩「promise with no task」，而且每一條都屬於別組負責的章節，各組自己的章節一條都沒有。

reviewer：我派了 8 個 fankeel-reviewer（每組一個，effort high）。其中 6 組回報了問題，加起來約 20 處。問題分兩類。一類是缺了檔：A 組的 Delete 只算進 `conflict()`，`detail.js`、`ledger.js` 和 lint 都還沒算進去；D 組漏了 `hooks/gate-write.js` 這第三條路徑。另一類是內文錯誤：測試數、行號、Files 清單與步驟對不上。我把這些都交回各組的 planner 修好了。

所有權有三處調整。F 組多收了 hook 數量的五個檔（contract.test.js、hook.test.js、development.md、pipeline.md、hooks.mmd），因為註冊 StopFailure 之後這五個檔一定會紅。E 組多收了 `collisions.md`，因為它寫著「commit.js 永不刪鎖」。D 組多收了 `lib/handoff.js` 和 `lib/stagegate.js`，因為交棒題 option one 要列出刪檔清單，一定會超過每條說明 100 字的上限，所以要在 `formatProblems` 這一個共用的地方豁免。`task.js intends` 結果是 none，沒有任何鄰居撞檔。

有三件事比 spec 走得更遠，需要你知道。第一，guard 比對清單路徑時，把整個指令片段錨定成「一個刪除程式、一條路徑」，所以 `rm 清單檔 別的檔` 不會被整段放行；另外 `.fankeel/` 與 `.git/` 下的路徑一律不放行。第二，gate 在交棒中替你選了任何暫停，都會記一筆 stuck，不只第二次退回那一種。第三，E 組把 worktree 區塊的重試也做了，而且鎖檔提示的結尾改成「只在交棒中、沒有 git 程序時才自己刪」。

reads:
docs/90-agent/plans/2026-11-16-away-stuck-index.md — 共用介面、各組擁有的檔與施工順序
docs/90-agent/plans/2026-11-16-away-stuck-b-record.md — D、E、F、G、H 都依賴的 registry 函式
docs/90-agent/plans/2026-11-16-away-stuck-a-delete.md — D 組要用的 deletesOf
docs/90-agent/plans/2026-11-16-away-stuck-c-guard.md — 第一批的第三組
docs/90-agent/plans/2026-11-16-away-stuck-design.md — spec 本身

```json gate
{
  "plain": {
    "done": "做了什麼：我把 spec 拆成一份索引和八份分組計畫，共 19 個 task，並派 8 個 reviewer 各審一組，再請各組 planner 修好約 20 處問題。",
    "result": "結果：A、B、C 三組可以先同時做，D 到 G 四組接著做，H 最後做；各組的 lint 只剩別組章節的承諾，索引的 lint 是 clean。",
    "decide": "要你決定：同不同意照這份計畫進 build，以及交棒之後 build 到 land 是否都自動選 Recommended。",
    "risk": "還沒驗過或有風險：計畫裡的測試都還沒跑過；StopFailure 的 payload 欄位只核對了 error；「沒有 git 程序就刪鎖」是否安全也沒量過。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : 查 away 交棒後 session 自己停下的原因與能自己跑完的機制，同意照八組 19 個 task 進 build 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "開始 build，之後每站自動選 Recommended；推送、刪檔、合併會排進收工清單。這份計畫沒有列 Delete 路徑。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "開始 build，但 verify、audit、land 的每個 gate 仍會停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "留在 plan 改分組或 task，例如把 F 組第三個 task 由 sonnet 改回 opus。"
        },
        {
          "label": "暫停 Plan",
          "description": "停在這裡；索引、八份組計畫與這份報告都已存好，回來後從 plan 的 gate 接著做。"
        }
      ]
    }
  ],
  "next": "進 build：先同時做 A、B、C 三組，完成後再做 D、E、F、G，H 最後做。"
}
```
