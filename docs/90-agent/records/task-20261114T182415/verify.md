# Verify：Pane 的所有按鈕與排版調整

結論：自動能驗的都過了，可以進 land；Desktop 實機看過的部分仍是空白，要使用者自己看。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --root F:/ymlab/fankeel --session c4ec5cd5-... --fast
suite: 8447 pass, 1 fail @ 219c69a5 — retried tests/fixture-start.test.js alone, passed: a held port rejects well inside 60s and names EADDRINUSE
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
gone: docs/90-agent/todo/render-gate.md:56 links to .../research-browser.md [todo]（只剩舊 research 連結，與本次無關）
```

- 完成條件 7 條（字串表、頁尾恰一個 station 與一個 lang 且無網址列、`langAt`、route 外環與自檢、both 模式 `tabAt`、花費 null 與百分比、回報次數 2 Agent 1 Workflow）— held。adversary 逐條找到測試，確認測試會紅（例如 `tests/pane-status.test.js:527`、`tests/pane-svg.test.js:170`、`:240`、`:275`、`:816`）。
- 整套 suite 綠 — held，但是 `--fast`（不含 `@slow`），且 fixture-start 一個測試第一次紅、單獨重跑綠（機器負載）。land 會跑完整 suite。
- `TODO` 為 `#878787`、away 用 `GUARD`、`pane.lang` 不影響 `lib/profile.js` 其他 98 個呼叫者的 key — held。
- Desktop 縮放下點擊層對不對、SMIL 掃描線播不播、`@media (prefers-reduced-motion)` 生不生效 — 沒驗，也無法自動驗。
- 花費的 workflow 與前景 subagent 只有依設計寫的 fixture，沒有真實樣本 — 沒驗。
- render reviewer 沒派：Pane 是 Desktop 的 Svg，不是可截圖的頁，專案也沒有 `.fankeel/render.json`。
- docs: none（`profile.md`、`what-runs.md` 已在 build 更新，docs-check 沒有新增失效）
- fixed here: none（沒有 fixer、沒有 verify-commit.md）
- adversary: nothing（一台 reviewer 範圍含 Security、Silent failure、Comment 與 blast radius，全部沒有 defeated 的列；它沒有跑 suite，也沒看 Desktop 渲染）

要使用者實機看的：開 Desktop 的 Pane，(1) 點每個區塊標頭看會不會折疊、點擊位置有沒有偏；(2) 縮放視窗再點一次；(3) 看 route 的掃描線有沒有 6 秒繞圈、經過目前那站會不會放慢；(4) 按頁尾語言鈕與 `l`、`s` 鍵（只在 Pane 頁尾有焦點時有效，Tab／Enter 焦點是舊有問題）；(5) 雙語下 tab 是否排成兩列。

reads:
hooks/pane-svg.ts — route G 與點擊層幾何，實機看歪不歪對照這裡
hooks/pane.ts — 語言鈕、花費接線、s／l 鍵

```json gate
{
  "plain": {
    "done": "做了什麼：我跑了快速 suite、docs-check，並派一位 reviewer 當 adversary 逐條對過完成條件與測試。",
    "result": "結果：8447 個通過、1 個失敗（單獨重跑通過）；docs-check 沒有新增失效；adversary 沒有打掉任何一列。",
    "decide": "要你決定：現在進 land，還是先在 Desktop 實機看過 Pane 再進。",
    "risk": "還沒驗過或有風險：Desktop 點擊層縮放對位、掃描線動畫、workflow 與前景 subagent 花費都沒有真實樣本，所以只能你實機看。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : Pane 的所有按鈕與排版調整，驗證完成，進 land？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 land 合併；自動驗證都過，Desktop 實機點擊與掃描線動畫留給你合併後自己看，看到歪再開新任務修。"
        },
        {
          "label": "Stay in Verify",
          "description": "沒有還開著的決定；選這個代表你想先在 Desktop 實機看過 Pane 再回覆結果。"
        },
        {
          "label": "暫停 Verify",
          "description": "先停在這裡，next 設成「verify 完成待核准，等 land；Desktop 實機未看」。"
        }
      ]
    }
  ],
  "next": "verify 完成，等 land；Desktop 實機點擊與掃描線未驗"
}
```
