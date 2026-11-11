# Build 收尾（任務 1 到 4，任務 5 移交）

- tests/station-settings-detail-fit.test.js +30/-1、.fankeel/render.json +3 — 英文封存頁 390 寬與提示不超出視窗
- docs/90-agent/reports/2026-11-11-build-parallelism.md (new)、speed-7/8/9 (new)、sources.md +1 — build 並行度報告；收尾補上 todo-patrol-5 為第二個例外
- docs/90-agent/todo/phone-qr-2.md、build-17.md — 改為 Watch；knip 重新量測
- scripts/sessions.js +138、tests/sessions-waits.test.js (new) — `--waits` 報表，另計讀不到的 transcript
- docs/90-agent/todo/sessions-4.md — 已結案，因為 `--waits` 已出貨（收尾提交 181eb3586）

done: 4 of 5 — 任務 5 是 `user` 派工（`hands: 5`），已由使用者另一個進行中的工作階段承接，不屬本工作，未動其 TODO 條目。
docs-check: 清楚（只有「無引文」提示，不是缺陷）。
suite: 快速測試 7625 通過、1 失敗（speed-9 的 description 含 repository 路徑），已修，`tests/source.test.js` 與 `tests/sources-doc.test.js` 重跑通過；修的是 .md，未再跑全套。
whole-branch review: 4 項。1、2 已修（報告例外清單、sessions-4 結案）。3（`waitsOf` 的 array content 分支沒有測試，真實 transcript 皆為字串）與 4（css:267 多餘的說法未經移除變異驗證，審查者認為 :267 也能讓提示留在視窗內）作為 ruling 保留，成本是兩處註解或分支可能不準，不影響功能。
deferred: 無。

reads:
docs/90-agent/reports/2026-11-11-build-parallelism.md — 新報告，verify 要核對數字與例外清單
scripts/sessions.js — `--waits` 實作，對照判決 277-291 行
tests/sessions-waits.test.js — 檢查 array content 分支是否該補測試
tests/station-settings-detail-fit.test.js — 390 寬提示測試與 css:93／:267 的說法

```json gate
{
  "plain": {
    "done": "任務 1 到 4 完成並提交：390 寬提示測試、build 並行度報告、Watch 與 knip 更新、sessions --waits 報表；收尾修了一個 description 路徑與兩處文件說法。",
    "result": "快速測試只失敗一項，已修並重跑相關測試通過；docs-check 清楚；任務 5 由另一個工作階段承接。",
    "decide": "是否進入 Verify；任務 5（hands）由使用者的另一工作階段處理，不在此驗證。",
    "risk": "waitsOf 的 array content 分支沒有測試；css:267 多餘的說法沒有做移除變異驗證；修完 .md 後沒有重跑全套測試。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，任務 1 到 4 已完成，進入驗證嗎？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "驗證任務 1 到 4 的提交；任務 5 在另一個工作階段，不在範圍內。有兩項審查建議留作 ruling，驗證可一併看。"},
        {"label": "Stay in Build", "description": "再補 waitsOf array content 分支的測試，並對 css:267 做移除變異驗證，之後再進 Verify。"},
        {"label": "暫停", "description": "先停在這裡，之後再繼續。"}
      ]
    }
  ],
  "next": "Build 完成；進 Verify，或補兩項審查建議後再驗證。"
}
```
