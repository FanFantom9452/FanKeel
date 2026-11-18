# Build 報告：TODO 全表盤點（八組）

- 八組計畫共 23 個任務，完成 19 個。每個完成的任務都有 reviewer 的 `clean` 或已修完的 findings；page 任務有 render 判決 `ship`（舊 bundle 與重建後的 28888 頁面）。
- 實際 ledger：A 3 of 3、B1 3 of 3、B2 3 of 3、C 3 of 3、D 3 of 3、E 2 of 2、F 2 of 3、G 0 of 3（Task 2 已提交但未記完成）。

## 檔案

- station-ui/src/components/Now.tsx、Mobile.tsx、Session.tsx、Projects.tsx — 改用 `format.ts` 的 `dur`、`median`、`toneOf`；停止鈕拒絕原因全中文（`stopWhy`）；專案頁「Blocked」改「卡住」
- station-ui/src/lib/route.ts、model.js、components/Weekly.tsx、List.tsx — 刪死程式碼（`OldKey`、`spendToday`、沒掛載的 `Weekly`、List 的多餘匯出）
- station-ui/src/components/ui/button.tsx、Docs.css、Spend.tsx、Settings.css、Weekly.css、index.css — 點擊區 44x44、搜尋框焦點環、Spend 連結 title、刪 13 個死 class 並加 `css-dead` 測試
- station-ui/src/components/Mobile.css、assets/station-v2/app.js、app.css — 底部分頁 8px 欄距、加照片 input 撐滿 44px，bundle 重建
- station-ui/src/lib/live.ts、sessions.ts — 拿掉不再有人用的 `dur`、`median` 轉出口
- docs/90-agent/reference/station.md、docs/01-guide/troubleshooting.md、judgements、records/render-mobile.md、.fankeel/prose.md、tests/station-doc.test.js、docs/90-agent/todo/station-108.md — 文件、測試、TODO 收尾

done: 19 of 23 — 兩個 group 還有任務沒完成（見下）
docs-check: 清；本次頁面沒有 moved/gone/past-end，剩下是別處的 bare-code 舊提醒
task-check: none（沒有 task tier）
listed: none

## 沒完成與沒查的事（照實說）

- G 的 Task 1、Task 3（/m 手機重判）沒有記為完成：重判回 `recapture`，11 格裡 5 格（m-attach、m-undo、m-away、m-away-long、m-gate-plan）沒拍到，像是 fixture 或選擇器漂移，不是 CSS 問題。上一輪四項：focus-visible 已消失、底部分頁 0px 已消失、加照片 1x1 已消失但沒被拍到所以未確認、進度分頁 4px 仍在（使用者決定留給 station 重新設計，只記錄）。G 的 Task 2（Mobile.css 與 bundle）已提交，但因為 render 判決不是 `ship`，ledger 拒絕記完成。
- 重建後的 bundle 桌面頁面（28888）兩次重拍都停在骨架畫面，所以 sessions 比較表的「N 時 M 分」沒有親眼看到。
- F 的 Task 3 只做一半：`.fankeel/prose.md` 已換成乙、判斷頁已記，但 `prose.style=custom` 這個設定被 hook 擋下（使用者自己的設定），所以新寫法還沒生效，要使用者執行 `node scripts/task.js profile set prose.style custom`。
- 已核可的兩個刪除（`station-ui/src/render-main.tsx`、`station-ui/vite.render.config.ts`）被 hook 擋下，兩個檔還在磁碟上，`tsc` 在主樹會因 render-main.tsx 失敗；列入收工清單。
- 快速 suite：7203 通過、2 失敗（`tests/contract.test.js` 說 docs/ 有 39 頁而 README 寫 38；`tests/seen.test.js` 的 TikTok 列）。這兩個我判斷不是本次造成的（本次範圍沒有新增 docs/ 頁面；使用者自己未追蹤的 `tiktok-sources.md` 與它有關），但我沒有在基準 commit 上重跑確認。
- 整分支 review 的低嚴重度問題沒修：`scripts/await.js` 的 `resumeVerdict` 在 fanout 檔空時會印「Fanout returned: .」；`live.ts` 的 `idOf` 只剩測試在用（本次之前就有）。
- 專案頁「卡住最久 0 天」（Projects.tsx:252）與頁面路徑重複顯示，是 reviewer 抓到但這輪沒修的新項目，已寫進 render-mobile.md 與此處，待開 TODO。
- 兩個 render 判決都是對舊 bundle 或骨架頁面，新字樣（卡住、停止鈕中文）沒有在畫面上看過。
- 各 worktree 留下的 node_modules junction（含一個 `station-uinode_modules` 與壞掉的 symlink，分別移到 scratch/badlink）要在 land 清掉，只刪連結，不刪目標。
- 實作者中 E1、E2、B2 Task 3、G2 的新測試沒有親眼看過先紅，紅的條件是 reviewer 讀碼推論。

reads:
docs/90-agent/records/task-20261118T155556/render-mobile.md — G 沒做完的 /m 重判現況與新項目
.fankeel/build/task-20261118T155556/render-g-mobile-return.txt — 兩個 render reviewer 的回傳摘要
.fankeel/build/task-20261118T155556/suite.tap — 快速 suite 的 TAP
docs/90-agent/plans/2026-11-19-todo-patrol-index.md — 八組計畫與介面表
docs/90-agent/reference/station.md — F 重寫的頁面，驗證時抽查
station-ui/src/components/Mobile.css — G Task 2 的兩條規則

```json gate
{
  "plain": {
    "done": "八組計畫做完 19 個任務：共用時長 helper、停止鈕中文、死程式碼清理、UI 小修、專案頁文案、station.md 更新，並重建 station bundle。",
    "result": "快速 suite 7203 通過、2 失敗，兩個失敗我判斷與本次無關但沒在基準上重跑；整分支 review 的實質問題已修。",
    "decide": "要不要現在進 Verify，還是先補 G 的手機重判（5 格 fixture 漂移）再進。",
    "risk": "手機 /m 重判沒完成、重建後桌面頁沒親眼看到資料、F 的寫法設定沒生效、兩個核可的刪除被擋、`render-main.tsx` 仍讓主樹 tsc 失敗。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，G 的手機重判與寫法設定還沒完成，要進 Verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 Verify 驗 19 個已完成任務；G 的 /m 重判、prose.style 設定與兩個被擋的刪除記在收工清單，由你之後處理。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build 先修 fixture 或選擇器漂移，讓 G 的 /m 重判能 ship 再記完成；要多花一輪 render，且 fixture 已被你起了。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，不進 Verify；已提交的內容保留，你想好之後再回來。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "Build 完成 19/23，進 Verify；G 的 /m 重判與寫法設定留收工清單。"
}
```
