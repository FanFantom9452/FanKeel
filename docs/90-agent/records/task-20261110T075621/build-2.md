- tests/guard-rules-commit.test.js +7/-0 — 新增回歸測試：commit 訊息帶 `$(` 或反引號並導向 profile.json，仍回 `rules`
- docs/90-agent/todo/guard-16.md (new) — TODO：直接改 `.fankeel/sessions/<id>.json` 仍可改寫預答規則快照，含「完成條件：」
- docs/90-agent/plans/2026-11-10-patrol-6.md (new) — 計畫檔，已隨本輪 commit 入庫

lib/guard.js 沒有改：要求的修補不需要。`maskQuoted`（lib/guard.js:372-374）在雙引號內有 `$(` 或反引號時整行不遮罩，所以 `git commit -m "$(echo {} > .fankeel/profile.json)"` 的 profile.json 檢查會命中，現況已回 `rules`。implementer 另試 tee、cp、sed -i、`>>` 也都擋住。因此無法先看到「守門改動前」的紅；改以把 `maskQuoted` 該子句換成 `false` 的變異讓新測試變紅（pass 2、fail 1）作證，審查者只靠讀程式確認，沒有重跑變異（hook 擋下它的暫存檔操作）。

done: 本輪追加項目 2 of 2 完成（計畫本身的任務已在前一輪完成）
docs-check: clean（所有引用都能解析，列出的只是無引文提示）
suite: 7514 pass, 0 fail @ ada48ce2（fast；FANKEEL_BROWSER 未設，渲染測試走備援瀏覽器）
review: 1 位 reviewer，clean（唯一保留：變異沒有重跑）
deferred: guard-16 — 已建為 TODO；第二條與第一條重複，故未另開

reads:
lib/guard.js — 372-374 行 maskQuoted 的 fail-closed 子句，說明為何不用改
tests/guard-rules-commit.test.js — 新增的回歸測試
docs/90-agent/todo/guard-16.md — 新 TODO 條目

```json gate
{
  "plain": {
    "done": "確認 commit 分支的繞過其實已被 maskQuoted 擋住，補上回歸測試，建立「預答快照可被改 session 記錄」的 TODO，並把計畫檔入庫；fast suite、docs-check、審查都已跑。",
    "result": "7514 項測試全綠，docs-check 乾淨，審查沒有發現問題；lib/guard.js 沒有改動。",
    "decide": "是否接受「要求的修補不需要」這個結論並進入 verify。",
    "risk": "沒能先看到修補前的紅，只用變異證明新測試有效；審查者的變異沒有重跑；該 TODO 的根本繞過仍未處理。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，lib/guard.js 無需修補、已補測試並建預答快照的 TODO，是否進入驗證？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進入 verify：現況已回 rules，新測試與全部 7514 項測試皆綠，docs-check 乾淨，守門沒有被改動。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build：若你仍想在 commit 分支加上明確的 `$(`、反引號、`>` 拒絕，可以再追加，但目前它不會改變任何結果。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，之後再接續；已提交的測試與該 TODO 都在，沒有未完成的改動。"
        }
      ]
    }
  ],
  "next": "回 verify：確認 guard 測試與該 TODO 條目，再決定是否進 land。"
}
```
