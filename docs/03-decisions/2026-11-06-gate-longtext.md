---
status: decision
last_verified: 2026-11-06
---

# 監控站 gate 頁的長內容：保留 pele，只改外框（11-06）

一句話：gate 頁的長報告、長標題和流程圖不再被截斷；流程圖仍由 pele 畫，改的只有外框，也就是展開、摺疊和全螢幕這三件事。開任務時，壓縮視窗設定只在缺少時補寫。

計畫見 [plan](../99-archive/2026-11-06-gate-longtext.md)。這次的比較和兩份判決（[自有圖引擎](../90-agent/judgements/2026-11-05-own-diagram-engine.md)、[自有圖語法](../90-agent/judgements/2026-11-05-own-diagram-syntax.md)）結論一致。

## 決定

- `報告其餘` 預設展開。
- `.gt-task` 先顯示三行，旁邊有「看完整標題」按鈕。
- 流程圖的框不再有 85vh 上限。圖太高時摺成 70svh 並加淡出，按一下展開；也可以開成全螢幕 `<dialog>`。
- 觸控裝置上的 `.btn:hover` 只在 `(hover:hover) and (pointer:fine)` 時才生效。
- `task.js start` 只在 `~/.claude/settings.json` 沒有 `CLAUDE_CODE_AUTO_COMPACT_WINDOW` 時寫入 350000，已有的值從不覆蓋。

## 為什麼

截斷來自框高上限加上 `max-height:100%`，跟渲染器無關。我們比較了三十多種流程圖渲染器，沒有一種能單靠自己解決固定框高；會自動換行的只有 pele、mermaid.js、vis-network 和 X6。這幾種當中，pele 已經在用，平移和縮放也都有了。

compact 方面，plugin 在安裝時沒辦法改 settings.json。所以要等第一次開任務才寫入，而且寫入後要重開 Claude Desktop 才會生效。

## 放棄了什麼

- 換成其他渲染器，或自己寫一個引擎。這兩條要另起一案；lib/diagram 的不重疊保證是另一個決定，見 [2026-11-06-diagram-guarantees](2026-11-06-diagram-guarantees.md)。
- 用 shell 環境變數設定壓縮視窗：這種設定不會被偵測到，同步只讀 settings.json。
