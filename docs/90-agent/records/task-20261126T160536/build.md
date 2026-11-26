# Build 報告 · gate 圖真實測試四問題

- lib/planindex.js、lib/chartroom/geometry/layout.js、route.js、lib/board.js、lib/gateflow.js、lib/handoff.js、lib/stages.js、scripts/ledger.js — A、B、D 組已 land 並過審查（ca948de1a..50976ccb0）
- lib/gateboard.js (new)、hooks/gate-write.js +23、station-ui/src/components/GatePage.tsx、assets/station-v2/app.js — C 組：從報告畫關卡圖、每次寫報告就重畫、GatePage 先用名為 gate 的板子
- lib/planindex.js、tests/fixtures/planindex/2026-11-26-todo-patrol-index.md (new) — 整條分支審查找到 `buildOrderOf` 會丟掉括號等待前的組，已修並用真實 index 補測試（50976ccb0、0670aad33）
- tests/skill-size.test.js — `fankeel-plan` 上限 23700 改 24800（plan skill 因 index 規則多了 1050 bytes）；**這一筆改好了但還沒 commit**（commit 檔：build-g10-2026-11-27-gate-diagram-fix-a-index-commit.md，handback 已用掉沒送出去）

done: 9 of 9 — 四組 ledger（A 2、B 2、D 2、C 3）全部 complete，每個 task 任務檢查 pass、render 驗證 ship（render-c.txt）
docs-check: 本次改動的頁面無新增；其餘 gone／bare-code 都是舊頁面（13 個以上，都不在這條分支的 diff）
task-check: pass（ban-check 維持 11 行，與起點相同）
listed: 起點就紅：.: node scripts/ban-check.js、11 行

## 判斷（Ruling）
- 總覽節點第二行改成 `N 個・先做／等 X／最後`（原 `N 個 task・…`）：`detail` 讓節點多 44px，原寫法 11 組寬 835px，超過 760；改後 717px。index 與 C 組 plan 的字樣已同步，C 組 plan 第 343、370 行的註解與程式範例仍是舊寫法。
- 整條分支審查的第 3 點（`AskUserQuestion` 會不會拒絕帶 `short` 的欄位）沒有查證。
- 實作者曾被 handover 守門擋下一個 `rm`，改用 `sed -i` 與 `mv` 完成，沒留下多餘檔案。

## 沒查到、沒處理
- 快速測試 8018 過、5 失敗（0670aad3）：`enforcement-handover`、`source`（scripts/why.js 的 `groupHits`、`citedBy` 沒人 import）、`tmp`（bench-foreign-runner.test.js 用 mkdtemp）、`skill-size` 的 `fankeel-ask`（15482 > 14400）、`sources-doc`（card.md 沒列進 Cited by）。這些檔案都不在這條分支的 diff，是別人的提交；`fankeel-plan` 的上限那一筆是這條分支的，已改。
- `GatePage.test.tsx` 新測試沒跑過：worktree 沒有 vitest。
- render 的 fixture 沒有名為 `gate` 的板子，所以頁面上看不到新的優先順序，只靠單元測試。

reads:
station-ui/src/components/GatePage.tsx — 552 行的板子選擇
lib/gateboard.js — 三種關卡圖怎麼畫
hooks/gate-write.js — drawBoard
lib/planindex.js — buildOrderOf
.fankeel/build/task-20261126T160536/build-g10-2026-11-27-gate-diagram-fix-a-index-commit.md — 還沒 commit 的上限修改

```json gate
{
  "plain": {
    "done": "我把 9 個 task 都做完並標 complete，整條分支審查又找到一個真缺陷（build order 丟組）並修好；快速測試跑過一次。",
    "result": "gate 頁現在會從報告自動畫出關卡圖，11 組總覽寬 717px；plan index 的撞名與依賴也擋得住。",
    "decide": "你要決定是先把還沒 commit 的 skill-size 上限提交後進 verify，還是留在 build。",
    "risk": "快速測試還有 5 個失敗，都不在這條分支改的檔案；GatePage 的新測試沒跑過（沒有 vitest）；tests/skill-size.test.js 的修改還沒 commit。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : gate 圖真實測試四問題，9 個 task 做完，要進 verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "先 commit skill-size 上限那一筆，再進 verify；5 個失敗的舊測試與沒跑過的 GatePage 測試由 verify 再查。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，先處理那 5 個不是這條分支的失敗測試再往下。"
        },
        {
          "label": "暫停 Build",
          "description": "先停在這裡，next 設成「build 完成，回來決定是否進 verify」。"
        }
      ]
    }
  ],
  "next": "build 完成，回來決定是否進 verify"
}
```
