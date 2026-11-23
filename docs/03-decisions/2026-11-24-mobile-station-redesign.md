---
status: decision
last_verified: 2026-11-24
---

# 手機版 /m 重新設計：底部四格、就地回答、分頁的 session 頁（11-24）

一句話：手機 /m 改成底部四格 等你 · Sessions · TODO · 回顧，首頁就是等你的收件匣。只有一題的 gate 在列上直接答，其餘的在 session 頁的 gate 底板裡答。☰ 只放次要的東西。這取代 [2026-11-20-station-four-pages.md](2026-11-20-station-four-pages.md) 裡「現在、完成」兩個分頁和釘在頁上的閘門那一條。

設計在 [../99-archive/2026-11-23-mobile-station-design.md](../99-archive/2026-11-23-mobile-station-design.md)。各組計畫的索引在 [../99-archive/2026-11-23-mobile-station-index.md](../99-archive/2026-11-23-mobile-station-index.md)。使用者核准的原型是 `.fankeel/build/2026-11-22-mobile-station/prototype.html`。

## 決定

- 底部 4 格：等你 · Sessions · TODO · 回顧。首頁是等你收件匣。只有一題、單選的 gate 在列上點一下或左滑就答掉，五秒內可以復原。
- ☰ 在左上，只放次要的：範圍（機器 × 專案）、檔案、設定（配對、機器、JUSSAY、深淺色、從手機答）、關於。
- 範圍是一個 機器·專案 chip，開成 sheet。預設是全部機器、全部專案。每一列帶專案、機器標籤和在線燈；離線機器的列不給答題按鈕。
- session 頁推進去一層：`← 任務名 •••`。頁內分頁是 對話 · 進度 · Diff · 派工 · TODO，底部是回覆框，快捷列放 問判官 · 下一站 · 全部 skill。
- 長的 gate 報告先放 `plain` 區塊。超過 900 字、有 3 個以上段落時折成大綱，旁邊放「全部展開」。2–4 題的提問一題一頁，最後有一頁總覽，一次送出。
- 後端跟著改：`/phone/say` 沒 attach 時會先 attach。`gate.station` 加進 `remote.PHONE_KEYS`。`/station/mobile.json` 的列帶 `ask`，`/station/phone.json` 的 `gate` 帶 `report`。新增 `/station/todos.json`，也開放給 peer。

## 為什麼

- 使用者要的是「原本的功能要有，然後搭配我們的 skill 可以昇華」：Claude 手機版能做的（讀對話、回覆、回答提問）都要有，fankeel 的站點、TODO、skill 再疊上去。
- 比較過的同類 app（research-nav.md）都把常用的幾件事放在底部列，次要的才收進選單。手機最常做的是「誰在等我、答掉它」，所以首頁是收件匣，答題放在列上。
- 846 筆真實提問裡有長報告、寬表格、一次多題，所以加了折疊大綱、表格轉成兩行列、一題一頁。
- Android 的手勢導覽把邊緣滑動當成返回，所以沒有東西從螢幕邊緣滑出，返回用 history 一層一層關。

## 放棄了什麼

- ☰ 當主入口、左右兩個面板的三欄外殼（11-23 的第二版）。使用者看過研究後選了底部列加收件匣。
- 從螢幕邊緣滑出的面板。
- 讀 11 MB 的 `station-data.js`。/m 改讀 `/station/mobile.json` 列上帶的 `ask`。
- 這次不做：JUSSAY 語音輸入（`docs/90-agent/todo/station-ui-22.md`），以及從手機開新任務（按鈕只複製指令）。
