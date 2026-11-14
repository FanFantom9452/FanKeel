# Survey：Pane 的所有按鈕與排版調整

> fankeel map：2470 個 markdown 檔，5 頁 planned, not built，588 頁 retired，697 頁 undeclared（HEAD 29512f562）。

> fankeel survey — 4192 files, matching: pane, tab
> source: git
> skipped: 1 over the size cap, 1576 with no pattern for their extension
> excluded: 588 archive files, 2 plan files, 121 decision files, 969 report files

結論先講：Pane 由 11 個 `hooks/pane*.ts` 檔組成（約 3100 行），可以按的東西有五種，排版是一條固定的區塊順序，再由六個 tab 篩選。下面先列按鈕，再列排版，最後列我看到的不一致，給你挑要改哪些。三位 sonnet reader 讀了程式，我逐一打開了下面引用的行號確認。

## 按鈕（五種）

- hooks/pane-svg.ts:412-420 — 六顆 tab 膠囊（總覽／Agents／任務／離開／筆記／TODO），用 Svg 畫，點擊由 hooks/pane-tabs.ts 的透明 `Client` 接住；只在 Desktop 出現，沒有快捷鍵。
- hooks/pane-status.ts:357 — 「開啟 station」原生 `Button`，快捷鍵 `s`，在每個 tab 的頁尾。
- hooks/pane-status.ts:358 — 「在 station 看本 session」原生 `Button`，緊貼在上一顆下面，內部借用 `press: 'todo'`。
- hooks/pane-status.ts:98 — 五個折疊標頭 `▾ route 2/6`、`▾ tasks 3/5`、`▾ TODO 30`、`▾ agents`、`▾ shells`，原生 `Button`，按了收合。
- hooks/pane-status.ts:365,381 — TODO 狀態按鈕 `Ready 3`、`Needs a decision 1`、`Blocked`、`Watch`，只畫有條目的狀態。

## 排版

- hooks/pane-status.ts:500-523 — 區塊順序固定：任務（含 route 與主 session 列）、撞檔、tasks、agents、shells、away、notes、TODO、計數列、頁尾；每塊之間空一列。
- hooks/pane-status.ts:527-531 — 各 tab 用 `VIEW` 篩選；任務、撞檔、away 在每個 tab 都顯示；總覽多一列灰色計數。
- hooks/pane.ts:1004-1007 — Desktop 頂端是 3 列高的 tab 列，其下 route 與撞檔畫成 Svg，其餘是文字列；終端機沒有 tab 列，照舊畫全部文字列。

## 不一致與問題

- hooks/pane-status.ts:98,199,336 — 標頭語言不一：折疊標頭與 TODO 狀態寫死英文小寫，tab 卻是中文，所以「任務」tab 底下出現「▾ tasks 2/5」。
- hooks/pane-lang.ts:54,58 — tab 名稱混用：Agents、TODO 是英文，其他四個是中文。
- hooks/pane-status.ts:98 — 標頭樣式三種：可折疊的灰色粗體 `Button`、notes 與 away 的 `title()` 文字（長得一樣但按不了）、撞檔的紅色 `⚑`。
- hooks/pane-svg.ts:418 — tab 膠囊圓角 16、顏色 `#d97757`／`#3a3a3a` 寫死，不在 hooks/pane-band.ts:40-57 的調色盤；其他 Svg 圓角都是 1 到 3。
- hooks/pane-svg.ts:18,409 — 每格 8px、每列 16px 寫死，Desktop 縮放不同時膠囊可能和點擊層對不齊（未實機驗證，見 pane-21 TODO）。
- hooks/pane-status.ts:357-359 — 頁尾兩顆按鈕都開 station，上下疊著幾乎一樣，下面再加一列網址。
- hooks/pane-status.ts:357 — 快捷鍵只有「開啟 station」有，其他按鈕都沒有。
- docs/01-guide/profile.md:79 — 文件說 TODO 塊「每列一條標題，最多六條」，程式 hooks/pane-status.ts:367-372 卻只畫狀態計數按鈕、不列標題，所以文件和程式不符。

- modules: docs/01-guide/profile.md — touched — 它描述 Pane 每一塊的長相，改排版要跟著改
- modules: docs/01-guide/what-runs.md — not touched — 只用一行概述 Pane 列出哪些東西
- modules: docs/01-guide/concepts.md — not touched — 只在指令表寫 `/fankeel-panel` 開關 Pane
- modules: docs/01-guide/station.md — not touched — 沒有提到 Pane，只連到 profile.md
- modules: docs/01-guide/tailscale-setup.md — not touched — 沒有提到 Pane
- modules: skills/fankeel-init/SKILL.md — not touched — 只連到 profile.md 講 compact window

planned, not built: none 與 Pane 有關
not found: none
unknown: 實機 Desktop 的縮放對齊與長清單捲動沒人驗過；淺色主題下 Svg 的深灰底色看起來如何也沒驗。
skipped: 1576 個無宣告樣式的檔與 1 個超大檔沒開；它們不是 `hooks/pane*.ts`，與本題無關。
users: docs/02-architecture/users.md — 那頁寫的是 station 網頁；Pane 由 Desktop 原生繪製，不在 render.json，所以這次不改那頁。
considerations: stops=none; away=n; neighbours=docs/01-guide/profile.md
class: bounded — Pane 的按鈕與排版都已在 repo 裡，這次是調整既有畫面，不新增子系統。
route: unchanged

reads:
hooks/pane-status.ts — 區塊順序、標頭、TODO 按鈕與頁尾都在這裡
hooks/pane-svg.ts — tab 膠囊與 route／撞檔的 Svg 尺寸和顏色
hooks/pane.ts — 985-1013 行把列轉成 Button 與 Svg
hooks/pane-lang.ts — 中英文標籤
hooks/pane-band.ts — 40-57 行的調色盤
docs/03-decisions/2026-11-15-pane-tab-menu.md — tab 為什麼用 Svg 加 Client
docs/90-agent/todo/pane-21.md — 四處小瑕疵與沒驗的實機行為
docs/01-guide/profile.md — 第 79 行描述 Pane 長相，要跟著改

```json gate
{
  "plain": {
    "done": "我派三位 reader 讀了 Pane 的 11 個程式檔，並列出它的五種按鈕、區塊順序和八個不一致的地方。",
    "result": "Pane 的標頭語言混用、標頭樣式有三種、tab 顏色寫死，頁尾還有兩顆幾乎一樣的按鈕，所以有不少地方可以統一。",
    "decide": "你要先決定改哪幾項，因為 design 要照你挑的項目畫 mockup。",
    "risk": "沒有人在真的 Desktop 上驗過縮放對齊和長清單捲動，所以 design 畫出來的尺寸仍要實機看過。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : Pane 的所有按鈕與排版調整，要先討論改哪些，還是直接進 design？",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded 分類並進 design：design 會把報告列的八個問題全部納入，畫一張 Pane 的 SVG mockup 給你看再改。"
        },
        {
          "label": "Stay in Survey",
          "description": "先留在 survey 討論：你在對話裡說要改、不改哪幾項（例如標頭全改中文、拿掉重複的頁尾按鈕），我再整理成清單。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，報告留著，之後回來從這份清單接著討論。"
        }
      ]
    }
  ],
  "next": "Pane survey 已完成，等使用者挑選要調整的按鈕與排版項目。"
}
```
