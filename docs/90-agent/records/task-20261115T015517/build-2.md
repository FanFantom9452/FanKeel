# Build 第二輪：沒有基線時，卡頓報告不再印基線數字

- lib/stall-report.js +12/-7 — 沒有基線快照時，「程序」段改列引用快照的程序（依 CPU 高低、不帶 `+N%`、不印「基線」或「不在前幾名」），空的時候寫「這筆快照沒有程序資料。」；有基線時的輸出完全沒變
- tests/stall-report.test.js +19 — 新測試用單一快照走真正的 `report()`，在舊碼上會紅

done: 1 of 1 — 驗證退回的那一條（沒有 plan，一列 file table）；commit f521362c2
docs-check: 沒動 `docs/`；剩下的 `gone` 是 `docs/90-agent/todo/render-gate.md` 指向舊 build 報告，不是這一輪造成的

## 結果

- 實作者用 opus、effort high，一位；reviewer 同樣 high，一位，回 `clean`，並確認 `docs/01-guide/stall.md:115` 的說法和程式一致。
- 快速套件 `suite.js --fast`：8535 通過、1 失敗。失敗的是 `tests/land.test.js:143` 的 clean 測試，原因是套件自己正在這個 worktree 裡跑，測試把那些程序當成「殘留」。單獨重跑 `tests/land.test.js` 是 17 通過、0 失敗，所以我判斷與這次修改無關。
- 沒做的事：四個突變檢查（verify 下一輪才跑）；「建議」的保底句「這筆快照沒有比基線差的項目」在沒有基線且沒有程序資料時仍會出現，reviewer 認為不違反 `stall.md:114`，我沒改。

reads:
lib/stall-report.js — 第 204-222 行，沒有基線時的程序列
tests/stall-report.test.js — 第 285 行起的新測試
lib/stall-watch.js — 突變 :259、:129 要在這份碼上跑
scripts/land.js — 突變 :51（TUNE_SERVE 的範圍）

```json gate
{
  "plain": {
    "done": "我修好了沒有基線快照時，卡頓報告的「程序」段仍印基線數字的問題，並補了一個在舊碼上會紅的測試。",
    "result": "快速套件 8535 通過、1 失敗；失敗的 land 測試單獨重跑 17 通過，是套件自己的程序造成的。",
    "decide": "要不要進 verify，讓它重跑那四個突變檢查並確認 stall.md 的說法。",
    "risk": "四個突變檢查尚未跑；沒有基線時「建議」保底句仍提到基線，reviewer 認為可以不改。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 卡頓取證，第二輪 build 修好了，進 verify？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify：修正已提交，reviewer clean，套件只剩一個與本次無關的環境性失敗；verify 會補跑那四個突變檢查。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build：例如要把沒有基線時的「建議」保底句也改掉，會多一輪小修，stall.md 目前沒有要求。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，修正已提交在這個任務的分支上，之後再接 verify。"
        }
      ]
    }
  ],
  "next": "進 verify：重跑四個突變檢查，確認沒有基線的報告與 stall.md 一致。"
}
```
