- lib/registry.js +2/-2 — `writeAtomic` 多一個選用的 `mode`，暫存檔建立時就帶這個權限
- lib/webpush.js +1/-6 — `save` 傳 `0o600`，原本事後的 `chmodSync` 因此多餘，已移除
- tests/webpush.test.js +12/-0 — 新測試：把 `chmodSync` 換成空函式，私鑰檔仍須沒有 group/other 權限

done: 2 of 2 — e1-push-lib 帳本；這一輪的修正以 `95b638e32` 記為 task 1 的 fix（帶 render-e2.md 的 ship 判決）
docs-check: 沒有新發現；fast suite 的 `tests/sources-doc.test.js` 兩條紅，原因是 STATION-HISTORY-261124 引用了鄰座未列入的 judgements 與 records 頁，不是本輪檔案造成
task-check: none
listed: none

說明：這個修正只有 3 個檔、diff 我自己逐行讀過，沒有另派 reviewer。新測試在 Windows 上被 skip，所以沒有在 POSIX 上親眼看過它紅或綠，只讀過 `writeAtomic` 確實把 `{ mode }` 傳給 `writeFileSync`。`tests/webpush.test.js` 與 registry 相關測試共 139 過、0 掛、2 skip。

reads:
lib/registry.js — writeAtomic 的新 mode 參數
lib/webpush.js — save 的 0o600
tests/webpush.test.js — 新的權限測試（POSIX 才會跑）

```json gate
{
  "plain": {
    "done": "把 webpush 私鑰檔改成建立暫存檔時就帶 0o600，並補了一個測試。",
    "result": "webpush 與 registry 相關測試 139 過、0 掛；私鑰不再有先寫後改權限的空窗。",
    "decide": "要進 verify 重驗這一列，還是先暫停。",
    "risk": "新測試只在 POSIX 跑，這台 Windows 上被 skip，沒親眼看過紅綠；tests/sources-doc.test.js 因鄰座未列入的頁面而紅，不是本輪造成；沒有另派 reviewer。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點 11-26，webpush 私鑰權限已修好，進 verify 重驗嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 重驗私鑰檔權限這一列；改動只有 3 個檔，其餘計畫內容沒有重開。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，例如先請 reviewer 看這個 diff，或在 POSIX 機器上跑新測試。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後再決定；修正已經提交，不會遺失。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "webpush 私鑰權限已修好並提交，等你決定進 verify 或先暫停"
}
```
