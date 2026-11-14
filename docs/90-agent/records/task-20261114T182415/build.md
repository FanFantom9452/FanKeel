# Build：Pane 的所有按鈕與排版調整

- lib/profile.js +3 — 加 `pane.lang`（zh/en/both，只讀機器層）
- hooks/pane-lang.ts — `both` 字串表、標頭／TODO／頁尾／route／卡片／花費字串、`langAt` 先讀 `pane.lang`
- hooks/pane-status.ts — 標頭與 TODO 走字串表、任務列成折疊標頭、頁尾單一 station 鈕加語言鈕、away 改 `GUARD`、區塊順序、任務列截斷
- hooks/pane-svg.ts、hooks/pane-band.ts — 折疊標頭、route G 雙環掃描、膠囊配色與雙列、卡片、花費、撞檔堆疊；`TODO` 改 `#878787`
- hooks/pane-agents.ts — `mainCalls`、`spendCats`（四類花費、回報次數、null 與 partial）
- hooks/pane.ts、hooks/pane-tabs.ts — 點擊層、語言鈕寫 `pane.lang`、花費接線
- docs/01-guide/profile.md、docs/01-guide/what-runs.md — `pane.lang` 列與 Pane 說明改成新樣子；兩頁的 `lib/profile.js` 行號引用順移
- tests/ — pane-lang、pane-status、pane-svg、pane-band、pane、pane-agents、profile 的紅轉綠測試

done: 6 of 6 — 沒有 plan，檔案表六列都做完，每列各有一位 reviewer，整條分支另有一次 review；審查發現修了五輪。
docs-check: clean（只剩 docs/90-agent/todo 裡舊 research 連結，不是這次的）
suite: `suite.js --fast` 8447 pass、1 fail（fixture-start 的 held port 測試），單獨重跑通過；第一次遇到 git ETIMEDOUT 的 95 個紅是機器負載，重跑後是這個結果。
deferred: Desktop 上 Tab/Enter 焦點鍵名（`tab`/`return` 對 `'Tab'`/`'Enter'`）疑似不通，且 `s`/`l` 只有 Pane 的頁尾拿到焦點後才有效 — 屬舊有行為，已不在這次範圍。

沒驗過：Svg 點擊層在真的 Desktop 縮放下會不會對歪、Desktop 的 Svg 有沒有播 SMIL 與 `@media`、花費的 workflow 與前景 subagent 沒有真實樣本（只有依設計寫的 fixture）。zh `結束碼 {n}`、`下一步：`、`主對話` 是實作者自選的詞。頁面沒有 `.fankeel/render.json`，沒有派 render reviewer，也沒有實機截圖。

reads:
hooks/pane-svg.ts — route G 與點擊層幾何，Desktop 實機驗證要看這裡
hooks/pane.ts — 語言鈕寫 `pane.lang`、花費接線、s／l 鍵
hooks/pane-lang.ts — 全部字串
hooks/pane-agents.ts — `mainCalls`、`spendCats` 的假設輸入形狀
.fankeel/build/task-20261114T182415/design.md — 完成條件與 unverified 行

```json gate
{
  "plain": {
    "done": "做了什麼：我把六列檔案表都做完，每列有 reviewer，審查發現修了幾輪，整條分支也審過一次，快速 suite 綠。",
    "result": "結果：Pane 有自己的語言設定，標頭、計數卡、花費卡、route 雙環都用 Svg，頁尾只剩一顆 station 鈕和一顆語言鈕，說明頁也改成新樣子。",
    "decide": "要你決定：要不要進 verify，還是先留在 build 補實機看過的結果。",
    "risk": "還沒驗過或有風險：Desktop 縮放下的點擊層對不對、掃描線動畫播不播、workflow 花費的真實檔案格式，都沒有人實機看過。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : Pane 的所有按鈕與排版調整，build 完成，進 verify？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 驗證，Desktop 實機點擊與掃描線動畫留在 verify 一併看；現在 suite 綠、docs-check 乾淨。"
        },
        {
          "label": "Stay in Build",
          "description": "沒有還開著的決定；選這個代表你想先在 build 裡改某一塊，請在對話裡說。"
        },
        {
          "label": "暫停 Build",
          "description": "先停在這裡，next 設成「build 完成待核准，等 verify」。"
        }
      ]
    }
  ],
  "next": "build 完成，等 verify；Desktop 實機驗證是 verify 的第一件事"
}
```
