# Survey：Claude Code desktop mod、fankeel 右側 Pane 與網頁預覽

> map: 2459 markdown files, 5 planned, not built, 588 retired, 688 undeclared（HEAD 0abf7740f）

> fankeel survey — 4190 files, matching: pane, mod, panel, band
> source: git
> skipped: 1 over the size cap, 1576 with no pattern for their extension

你上一輪的回答是：點擊互動交給我處理，先決定 Pane 面板要寫什麼。所以這一版把「Pane 現在畫了什麼」攤開在第五節，gate 改成問內容的優先順序，不再問繪製技術。技術上沿用方向 C（整片畫成 `Svg`，點擊用 `Client`），因為它是唯一能在瀏覽器裡看到和 Desktop 一樣畫面的做法。

結論先說：fankeel 右手邊的 Pane 不是網頁。它是一個 Claude Code mod（改 Claude 自己介面的 plugin）用 TypeScript 寫成，回傳由 `Box`、`Text`、`Button` 組成的元件樹，再由 Desktop 原生繪製。所以沒有任何網址可以直接用瀏覽器打開它，現有的 station 頁面也只看得到它的純文字副本。

## 一、mod 現在能改什麼（研究員查網路，2026-11-15，最新版 v2.1.325）

mod 就是 plugin 裡 `hooks/hooks.json` 指向的一個 JS/TS 模組，免建置直接載入，用 `on(event)` 掛處理函式。Desktop 的 Code 分頁從 v2.1.286 起支援，WSL session 不支援。目前可改的面有這些：Pane（聊天旁的面板，`$.ui.open`）、band（輸入框上方那一列，v2.1.323 起每個 mod 各有一列）、toast、status line、log line、slash command（`$.command.register`）、各種 hook 事件，以及 theme（`$.theme.set({colors})` 從 v2.1.324 起，背景從 v2.1.319 起）。權限提示框不能改。

Pane 能用的元件是 `Box`、`Text`、`Button`、`Input`、`Select`、`Code`、`Markdown`、`Svg`、`Client`。Desktop 上 `Svg`（上限約 131k 字元）和 `Client`（自訂鍵盤與指標互動）都能用，`Raster`、`Image`、`Placed` 只有終端機能用。模組裡沒有 DOM 和 Node，只有 `$` 這個物件，資料靠 `$.fs`、`$.http`、`$.process`、`$.store` 取得，用 `$.clock.every` 加 `$.ui.invalidate` 重畫（每秒最多 10 次）。

開發流程上，`claude --plugin-dir <dir>` 存檔就熱重載，不用重開；`claude plugin test <dir>` 可以用 `$.ui.mount({surface:'desktop'})` 無頭繪製。官方沒有瀏覽器預覽。研究員的完整來源表在 `.fankeel/build/task-20261114T160107/scratch/research-mod-pane.md`。

## 二、fankeel 的 Pane 現況（已逐行開過）

- hooks/pane.ts:25 — `PANE = 'fankeel'`，切換指令 `fankeel-panel`；hooks/pane.ts:808 用 `$.ui.open` 打開。
- hooks/pane.ts:930 — `ui.render` 的 `Pane` 元件，取 `Box, Text, Button` 畫；Desktop 內容區是 41×32 字元格。
- hooks/pane.ts:27 — `POLL_MS = 250`，每 250 毫秒讀本機的 registry、gate、ledger 檔，有變才重畫。
- hooks/pane.ts:197 — 把 Pane 每一列的純文字寫到 `.fankeel/build/pane/<id>.json`；assets/station/session-page.js:607 讓 station 讀它。
- .claude-plugin/types/claude-code/index.d.ts:7398 — 引擎附的型別：`PaneOpenArgs`、`Pane`、`$.ui.mount`。
- station-ui/package.json:26 — station-ui 是 React 19 + Vite 8，和 Pane 無關。

- modules: docs/01-guide/profile.md — not touched — spike 不改程式
- modules: docs/01-guide/what-runs.md — not touched — spike 不改程式
- modules: scripts/station.js — not touched — 預覽頁若要掛在 station，下一個任務才會改

## 三、網頁預覽

真的 Pane 不能在瀏覽器打開，因為它沒有 HTML。改成 `Svg` 之後就可以：同一段 SVG 存成檔案，瀏覽器打開看到的就是 Desktop 會畫的樣子，`render.js` 也能截圖。build 的試作會用假資料各畫一張，讓你直接開檔比較。

## 四、繪製方向（已定）

沿用方向 C：主體畫成 `Svg`（repo 已有 hooks/pane-svg.ts 可接），點擊交給 `Client`，你已表示這部分交給我。

## 五、Pane 現在畫什麼（hooks/pane-status.ts:477）

Pane 由上到下依序畫這些區塊，沒任務時只畫一句「沒有任務」和 station 連結：

1. 任務列：任務名、目前階段與 route（走過哪些階段），加上主 session 的狀態。
2. clash：同一個 checkout 有別的 session 在動同樣的檔，紅色警示。
3. tasks：plan 的任務清單，每項派給哪個 model、跑完沒。
4. agents：正在跑的 subagent，含子 agent 的樹。
5. shells：背景指令。
6. away：你離開時自動放行的 gate 和被攔下的指令，警示色。
7. notes：最新三則註記。
8. todo：TODO 項目（station 開著才畫）。
9. foot：session id、fankeel 版本、station 連結。

空間不夠時，依 hooks/pane-status.ts:459 的順序收起：todo、notes、shells、agents、tasks；clash 和 away 永遠不收（hooks/pane-status.ts:461）。問題在於 41×32 格裡，「現在要我做什麼」（gate 在等你、away 攔了什麼）和「進度」擠在同一個長清單裡，沒有視覺上的主次。

planned, not built: none 與 Pane 相關
not found: plugin-authoring 的 SKILL.md 原文（壓縮在 Claude Code 2.1.325 執行檔內，未解出）
unknown: Desktop 能否熱重載 mod；Desktop 把 toast、status line 畫在哪
skipped: 1576 個無宣告樣式的檔多為 docs 下的 evidence 與 json，和 Pane 無關；1 個超大檔未開
users: none — 這是 spike，Pane 不是 render.json 的頁面
considerations: stops=none; away=n; neighbours=docs/01-guide/profile.md
class: spike — 產出是一份內容提案與 SVG 試作圖，丟棄式
route: unchanged

reads:
hooks/pane-status.ts — 現有區塊的順序與收起規則
hooks/pane-svg.ts — SVG 繪製的現有起點
hooks/pane.ts — Pane 的註冊、輪詢與繪製
.fankeel/build/task-20261114T160107/scratch/research-mod-pane.md — mod 與 Pane 能力的完整來源表
.claude-plugin/types/claude-code/index.d.ts — `Svg`、`Client` 元件型別

```json gate
{
  "plain": {
    "done": "我把 Pane 現在由上到下畫的九個區塊列了出來，也查清楚空間不夠時誰先收起。",
    "result": "Pane 會改畫成 SVG，所以瀏覽器打開的試作圖就和 Desktop 看到的一樣。",
    "decide": "你要決定 Pane 最上面放什麼：要你動手的事，還是任務進度。",
    "risk": "SVG 試作用的是假資料，所以真實任務很長時版面會不會擠爆還沒驗過。"
  },
  "questions": [
    {
      "header": "Survey→Build",
      "question": "Survey -> Build | fankeel : 右側 Pane 內容，最上面要放什麼？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build (Recommended)", "description": "最上面放要你做的事（等你的 gate、away 攔下的指令、clash），下面是進度與任務，其餘預設收起；build 用假資料畫 SVG 給你在瀏覽器看。" },
        { "label": "Stay in Survey", "description": "你先說想新增或拿掉哪些區塊（例如花費、剩餘額度、下一步提示），我把內容清單改好再進 build。" },
        { "label": "進度放最上面", "description": "最上面放階段進度條和任務完成數，警示改成一條細色帶；build 同樣畫一張 SVG 試作圖。" },
        { "label": "暫停", "description": "停在這裡，報告留著，之後回來再決定內容。" }
      ]
    }
  ],
  "next": "回來後決定 Pane 最上面放要你做的事還是進度，再進 build 畫 SVG 試作。"
}
```
