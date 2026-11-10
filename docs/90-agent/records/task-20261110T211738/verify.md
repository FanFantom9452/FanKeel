# Verify：TODO 全表盤點

結論：整套快速測試全綠，但你交代要查的兩件事都沒有被證實。任務 4 的英文封存頁沒有拍成真實畫面，所以沒有 `ship` 判定。任務 8 的測試不穩（flaky-5）只能記成「緩解、未證實」。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 2624ae72-988f-4968-b5cb-ea36a0771433 --fast
suite: 7582 pass, 0 fail @ d44037ff
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
moved: docs/90-agent/reference/subagents.md:602  lib/profile.js:223 does not hold `if (s === 'false' || s === '') return { value: [] };`
moved: docs/90-agent/todo/model-3.md:12  lib/stages.js:772 does not hold `model`
```

- 快速測試 7582 通過、0 失敗 — held（沒有設 FANKEEL_BROWSER，suite 提示 render 測試會退回 Edge 或 Chrome）。
- 任務 4 英文封存頁有真實 render 判定 — did not hold。我派了 render reviewer，它的 agent 檔是唯讀，hook 擋下它寫暫存 HTML，所以 1280、900、390 三個寬度都沒拍。原因是這頁沒有 render.json 條目，必須先用測試的 `html()` 組出靜態頁，而這需要寫檔。結果不是 `ship`，也不是 `fix`，是「未判定」。現有證據只有探針測試：`tests/station-settings-detail-fit.test.js` 在 1600、1280、900 三個寬度檢查沒有橫向捲動，另有一個測試檢查 `.qk-qh` 的說明框會縮到文字寬度。
- 手機寬度 390 沒有任何測試涵蓋 — did not hold。`settings-detail.css:93` 新加的 `max-width:min(380px,calc(100vw - 48px))` 在 390 沒被驗過。`settings-detail.css:267` 在 media query 內另有 `.v9-help .v9-tip{left:auto;right:-8px;width:min(330px,82vw)}`，我沒能確認它在哪個寬度蓋過新規則，只有 390 的畫面能回答。
- 任務 8（flaky-5）已修好 — did not hold，只能說緩解。24 次負載重跑前後都是 0 次失敗，所以無法證明修前會紅。adversary 另指出 `listener()` 在 `server.listen` 回呼內才回傳，socket 本來就在收連線，`answering()` 等的是慢，不是「尚未監聽」；測試一還把期限改成 `Date.now()+10000`，不再走原本失敗的 3007 毫秒預設期限，可能掩蓋真實的慢。`tests/serve.test.js:41-42` 的註解和計畫 `2026-11-11-todo-patrol-4.md:39`、`:539` 把原因寫成事實，應改為推測。`build-g1.md` 本身寫的是「緩解、未證實」，這點正確。
- `.qk-qh` 測試能在基準版本失敗 — did not hold。基準的 `.v9-help .v9-tip` 只有 `left:-12px` 沒有 `right`，`.qk-qh` 規則又設 `left:0`，框本來就縮到文字寬度，所以新增的 `right:auto` 只防未來退步。三個溢位測試（1600、1280、900）則推測在基準會失敗，adversary 沒實跑。
- 安全面（`hooks/gate.js`、`lib/guard.js`、`lib/registry.js`）— held，adversary 無發現：預答仍要求選項標籤與顯示一致且恰一個 `(Recommended)`，每站最多預答一次 `Back to`，`PROFILE_PATH` 正規式只增加攔阻。
- docs: `docs/90-agent/reference/subagents.md:602` 與 `docs/90-agent/todo/model-3.md:12` 的行號引用已移位（docs-check 的 moved），是 `lib/profile.js` 與 `lib/stages.js` 本範圍內改動造成；兩者是引用行號漂移，不是敘述變錯，我沒修。
- fixed here: none（沒有派 fixer，沒有 commit 檔）。
- adversary: 任務 8 的「已修好」措辭與計畫文字過度宣稱、任務 4 的 390 寬度無覆蓋 → build（確認者未派，因這些是證據缺口而非程式錯誤；分類由你在閘門決定）。

派遣：render reviewer 1 個（sonnet），adversary 1 個（sonnet）；未派 verifier（8 列 ledger 範圍互不重疊，但本次只做你指定的兩項與整套快速測試）。

reads:
assets/station/settings-detail.css — 第 93 與 267 行的說明框規則，390 寬度要看這兩條誰生效
tests/station-settings-detail-fit.test.js — 第 17-25 行的 `html()` 可組出英文封存頁做真實拍攝
tests/serve.test.js — 第 41-49、222-227 行的 `answering()` 與 10 秒期限
docs/90-agent/plans/2026-11-11-todo-patrol-4.md — 第 39、539 行過度宣稱的措辭

```json gate
{
  "plain": {
    "done": "整套快速測試跑過，派 render reviewer 與 adversary 各一個，檢查任務 4 的英文封存頁與任務 8 的測試不穩問題。",
    "result": "7582 通過 0 失敗；任務 4 的英文封存頁沒拍成真實畫面所以沒有 render 判定；任務 8 只算緩解、未證實。",
    "decide": "是否接受這兩項為已知缺口就進 Land，或退回 Build 補拍 390 寬度並修正過度宣稱的措辭。",
    "risk": "英文封存頁在 390 寬度的說明框位置從未被看過；任務 8 的測試不穩若復發要重新調查；docs-check 有兩處行號引用移位未修。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，英文封存頁沒有 render 判定、任務 8 只算緩解，要照這樣收尾嗎？",
      "options": [
        { "label": "Go to Land (Recommended)", "description": "照現狀收工：快速測試全綠；英文封存頁與測試不穩兩條 TODO 保持開著，註記「無 render 判定」與「緩解、未證實」，下次整套觀察再關。" },
        { "label": "Stay in Verify", "description": "留在 Verify：先決定要不要讓能寫檔的 verifier 代拍這頁，再重新判定。" },
        { "label": "Back to Build", "description": "退回 Build：補拍 1280、900、390 取得 render 判定，並把過度宣稱的措辭改成推測。" },
        { "label": "暫停", "description": "先停在這裡，不進 Land 也不退回，稍後再決定。" }
      ]
    }
  ],
  "next": "暫停：英文封存頁 390 寬度無畫面判定，任務 8 為緩解，待決定進 Land 或回 Build"
}
```
