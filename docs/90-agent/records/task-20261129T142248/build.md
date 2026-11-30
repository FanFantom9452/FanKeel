# Build 報告：handoff-sweep（交棒盤點）

- 這一輪新增：assets/station-v2 bundle 重建、Work.css 三處間距、verify／audit skill 文字與 land-test-gaps 紀錄、survey 大小上限 27200、render.json 的 work-card 列與 render-reviewer 的 Exempt 段、comment-refs／sha-only 的真行程測試、docs-moved 改了 11 個引用頁、sources.md 兩列（commit 範圍 e49c28463..7fe0bb588）。
- plan 拆分（B Task 3）eval 結果：拆分後 10 過 2 敗，少於拆分前 12，所以判定退回；SKILL.md、上限、六個測試已還原並提交，plan 檔 `skills/fankeel-plan/split.md` 因交棒規則擋住刪除仍在，已記到收工清單。

done: ledger 只登記了 G1 Task 2 共 2 項；其餘各組的任務都已提交並審過，但 `complete` 被拒（缺 task-check 區間與 UI 的 render 判決），所以沒有登記。這個數字不代表工作量。
docs-check: 10 處 moved 引用由 docs-moved.js 修好，2 處 left（ask-4、model-3，survey 的 task.js:619 一處）；profile-keys.md:22 的 class.default 引用在 base 就錯，未修。
task-check: none（沒有可用的區間記錄）
listed: none
deferred: render 判決 — 兩個固定站（28890、28901）被交棒規則擋住不能啟動，渲染審查員沒法拍圖，I3 的第 5 步與 J1、J2、I、N2 的 render 驗證全部留到 verify。
hands: none

## 還剩什麼

1. 整套 fast suite 在 aa4da2ad1 上跑過：8745 過、4 敗。其中 3 敗已修並提交（cli-contract、source、tmp）。第 4 敗 `tests/test-audit.test.js:188-192` 未修：它要求 audit skill 的程式碼半段以 test-audit.js 那行結尾，而 main-red 測試（:117）要求其後緊接 `Then sample mutation:`，兩者互相矛盾。我想把前者的正規式放寬成接受後面的那句，但被權限分類器擋下，我沒有繞過。這需要你決定改哪一邊。
2. G2 Task 3（verify 拆分的 eval，約 1.45 美元）沒有跑：B Task 3 之後花費已約 4.76 美元，超過核准的 4.35 美元，再花要你同意。G2 Task 2 已完成並審查（一個小意見：verify SKILL.md:101 的 `todo.js new` 缺 `--description`，上限只剩 34 B，沒改）。
3. 整支 branch 的審查員回報 clean（B3 退回後無懸空引用）。
4. 因為交棒規則，以下被擋：刪 split.md、啟動 render 站。留在 stray：.fankeel/build/task-20261129T142248 下的 scratch、ran、evidence、sha-only 目錄，及 F:/ymlab/fankeel/.claude/worktrees/agent-* 的 agent worktree（含未提交殘留）。
5. 其他要在 land 前知道的：station-ui-32 第 14 行還提到舊 GatePage 寫法；M 的場景試驗退回成只擴充現有模組（計數方式由你選）；E 的 stalled.md（58 列：50 補卡、0 有未併、8 判不出）；D 的 sha-only 執行（424 筆、71 筆證據、重開 test-29、wait-1；10 筆 ready 現在違反 ready-must-be-red lint）；L 的量測被推翻（前景逾時文字 `Exit code 143 / Command timed out` 不被 `BACKGROUNDED`（lib/handoff.js:1276）匹配，Monitor 的 tool_name 在 hooks 裡是 `Bash`，guard 分支可能是死的）；O 的 Trovara 數字（316 adr、掃描 1.31 秒，走 docs-check 分支 A）；C2 的位元組診斷；B1 split-ok（拆分前 554655875 12/12、後 e8431b92b 12/12，12 個案例，約 3.17 美元）。

reads:
docs/90-agent/reports/design-split-eval.md — plan 拆分退回的數字
tests/test-audit.test.js — 剩下的一個紅測試（:188-192）
skills/fankeel-audit/SKILL.md — 與 main-red.test.js:117 互相矛盾的段落
.fankeel/build/task-20261129T142248/plan-fixes.md — 退回後不用落地的兩項
.fankeel/render.json — work-card 與 28901 origin

```json gate
{
  "plain": {
    "done": "把交棒盤點的剩餘任務做完並提交：bundle 重建、verify 與 audit skill、render.json 的 work-card 列、三個紅測試的修正，並跑了 fast suite 與整支 branch 審查。",
    "result": "plan 拆分 eval 輸了（10 過 2 敗對 12），已退回；fast suite 8745 過 4 敗，其中 3 敗已修，剩 test-audit 一個。ledger 只登記了 2 項，render 判決一個也沒拿到。",
    "decide": "你要決定 test-audit 與 main-red 兩個互相矛盾的測試改哪一邊；以及要不要多花約 1.45 美元跑 verify 拆分的付費 eval。",
    "risk": "因為交棒規則擋住啟動 render 站，所有頁面任務都沒有 render 判決；fast suite 在最後三個修正之後沒重跑；split.md 還留著沒刪。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 盤點分段注入、完整工作流、任務卡、stage、redesign 設計的完成度，挑出可交棒的，要進 verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify：render 判決、verify 拆分的付費 eval、test-audit 那個紅測試和 ledger 登記都帶過去補，verify 會先重跑 suite。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build：我沒有權限放寬 test-audit 的正規式，要你決定改哪一邊，我才能把 suite 補綠。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，不進 verify；已提交的範圍不變，剩下的項目留在上面的清單。"
        }
      ]
    }
  ],
  "next": "暫停：test-audit 與 main-red 兩測試互相矛盾待你決定，render 與 verify 拆分 eval 未做"
}
```
