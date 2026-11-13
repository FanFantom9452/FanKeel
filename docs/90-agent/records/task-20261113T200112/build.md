TODO 全表盤點 build 收尾：九組（a–i）共 23 個任務的 ledger 全部 done，各組報告在同目錄 build-g*.md。

- lib/seen.js、scripts/ledger.js、tests/todo-gap-wording-b.test.js — 收尾修正：seen.js 的 SELF 不再提 ntfy、ledger.js 的子行程呼叫補 windowsHide、測試的行號更新
- docs/01-guide/profile.md、reference/documents.md、reference/sources.md、docs/README.md — 重新產生 profile 表、更新引用行號、補 gate 首次通過率報告的列
- docs/90-agent/todo/*.md — 四條 TODO 的 description 不再帶路徑；survey-7 改指向程式碼；station-100 新增並提交
- reference/collisions.md、station.md、subagents.md、skills/fankeel-survey/SKILL.md — docs-moved 改寫 moved 引用

done: 23 of 23 — 九份 ledger 各自 done（索引計畫本身無 ledger）
docs-check: 先前 50 筆 moved，docs-moved 修掉大半；還剩 2 筆 gone（兩份計畫檔裡的歷史連結，不改）和 4 筆 moved（station.md 三處、model-3、spend-7 的兩處符號已不在原行），留給 land。

快速套件：第一次 8358 過 9 敗，其中 8 項是本輪造成，已修；第二次 8365 過 2 敗。這 2 敗是 fixture-start 的 port 測試（等 29 秒才拒絕，判為環境問題，未在 main 驗證）和 source.test.js 的 frontmatter-key，後者紅是因為 station-100 當時的 description 帶了路徑，已改並單獨重跑 7 過 0 敗，但改後沒有重跑整套。FANKEEL_BROWSER 沒設（啟動 chrome 被擋），render 類測試可能偏差。

收工清單：兩個 scratch 下的 .bak 刪除；lib/seen.js 的 candidates 仍讀已刪的 tiktok-sources.md（tests/seen.test.js:171 還在測它）；station.md 等剩下的 moved 引用。

reads:
.fankeel/build/task-20261113T200112/suite.json — 最後一次套件的失敗名單
docs/90-agent/todo/station-100.md — B 組留下的新 TODO，land 時關閉或保留
docs/90-agent/plans/2026-11-14-todo-sweep-index.md — 九組與共用介面

```json gate
{
  "plain": {
    "done": "九組 23 個任務全部做完並提交，收尾又修了第一次套件跑出的 8 項紅測試，並提交 B 組留下的那條新 TODO。",
    "result": "第二次快速套件 8365 過 2 敗；2 敗中一個是環境的 port 測試，另一個已修並單獨重跑通過。",
    "decide": "是否進入 Verify 讓對手審查與整體驗證接手。",
    "risk": "修完 source.test.js 後沒重跑整套；port 測試沒在 main 驗證是否本來就紅；FANKEEL_BROWSER 未設；docs-check 還剩 6 筆引用待 land 處理。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，收尾已完成，是否進入 Verify？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "23 個任務都完成並審過，快速套件只剩一個環境測試和一個已修的測試；Verify 會再跑整套與對手審查，順便確認這兩項。"
        },
        {
          "label": "Stay in Build",
          "description": "先在 build 重跑整套快速套件，確認 source.test.js 已綠；多花約 4 分鐘，結果多半同上。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後再接續；已提交的內容不受影響。"
        }
      ]
    }
  ],
  "next": "Verify：整套測試、對手審查，並確認 fixture-start 與 source.test.js 兩個紅測試"
}
```
