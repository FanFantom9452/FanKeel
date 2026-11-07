地圖：1829 份 markdown，16 份 planned not built，466 份 retired，329 份 undeclared。
掃描：`survey.js 花費測試` 無任何命中；改查 `spend cost budget` 有命中（3810 個檔案，skipped 1 個超過大小上限、1623 個無對應副檔名樣式）。

- assets/station/spend-panel.js、spend-kinds.js、spend-range.js、spend-talk.js — 站上花費頁的前端
- lib/spend.js、lib/spendrange.js、lib/session-cost.js、scripts/spend.js — 花費計算與腳本
- tests/spend.test.js、station-spend-page.test.js、station-spend-route.test.js、conversation-spend.test.js — 既有花費測試
- docs/90-agent/todo/spend-1.md 至 spend-6.md — 花費相關待辦（額度換算、新模型不計價、探針花費等）

planned, not built: 16 份 design-intent 頁，皆與「花費測試」無直接關係
not found: 花費測試（字面無命中，也無任何名為 E 的項目）
unknown: 「E 花費測試」到底要測什麼——是為花費頁加測試、驗證花費數字，還是試跑一次看花費
skipped: 1623 個無副檔名樣式的檔案幾乎都是 .fankeel/cards 的 json 與 tmp，與本題無關，不開；1 個超大檔不開
users: none — 本次只問測試，未動前端畫面
considerations: stops=none; away=n; neighbours=none
class: spike — 目前路線只有 survey,build，目標不明且只求一個答案；若要改花費頁行為應升級為 bounded
route: unchanged

reads:
lib/spend.js — 花費計算本體
tests/spend.test.js — 既有花費測試的寫法
docs/90-agent/todo/spend-3.md — 新模型未計價的已知缺口

```json gate
{"questions":[{"header":"Survey→Build","question":"Survey -> Build | fankeel : E 花費測試。「花費測試」字面沒有命中，是否照 spike 進入 build？","options":[{"label":"Go to Build (Recommended)","description":"照 spike 路線進 build：build 會先對 lib/spend.js 與既有 spend 測試補或跑花費測試，只產出答案，不改花費頁行為。若你要的其實是別的東西，請改選下一項。"},{"label":"Stay in Survey","description":"先由你說明「花費測試」要測什麼（補測試、驗證數字、還是試跑看花費），我再縮小範圍重做 survey。"},{"label":"暫停","description":"先不往下走，任務留在 survey，之後再接。"}]}],"next":"確認「花費測試」的意思後進 build，以 spike 補或跑 lib/spend.js 的測試。"}
```
