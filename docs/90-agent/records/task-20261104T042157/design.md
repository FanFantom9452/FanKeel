# Design — Open Design 比對：六條設計檢查怎麼設計進 FanKeel（第四版）

judged: docs/90-agent/judgements/2026-11-04-od-design-checks.md（fable；11px 下限、render 任務這一輪做 → 照 pick）
研究：`.fankeel/build/task-20261104T042157/research-browser.md`、`research-dynamic.md`（各一個 fankeel-researcher，sonnet）

使用者 11-04 改判（累計）：
- 品質審查由 `fankeel-render-reviewer` 看截圖，每個前端任務強制跑；mockup gate 前也審一次。
- seed 選擇性：render.json 沒宣告時 design 站建議一次，不擋 build。
- `Ruling: render skipped` 拿掉。

第四版新增（任務 2 的規格）：

**瀏覽器**：底層仍是 raw CDP（零依賴）。Playwright 不當必要依賴（playwright-core 約 14MB、瀏覽器約 280MB 綁版本；官方說系統 Chrome 搭它「風險自負」）。`findBrowser`（scripts/render.js:88）補 `CHROME_PATH`、`PUPPETEER_EXECUTABLE_PATH`、`LOCALAPPDATA` 下的 Chrome、`~/.cache/ms-playwright` 與 `~/.cache/puppeteer`（三個 OS）。全找不到：印一行 `npx playwright install chromium`，主控問使用者一次是否下載（11-04 使用者定：ask once），裝好後下次自動找到，不再問。

**載入失敗**：每格依序 —— 輪詢網址到 2xx/3xx/400–403（預設 60 秒）→ 等就緒（render.json 可宣告 `ready` selector，預設字型載完＋連兩幀相同；不用 networkidle）→ 收 console error、pageerror、HTTP≥400、crash 進 `index.json` 當證據 → 失敗重試一次，再失敗才算 recapture。空白頁、被導到登入頁一律判失敗。所有格子改走 CDP（headless `--screenshot --timeout` 是逾時就照，會拍到空白），順便解決登入角色 `layout: null`。

**哪些改動要審**：三態 —— 明確 UI（html/css/scss/less/jsx/tsx/vue/svelte/astro/模板/圖片字型）必審；宣告非 UI（docs、tests、CI、render.json 的 `untraced` glob）略過；曖昧 .js/.ts 找證據（被 HTML `<script>` 引用、用 `document`／`window`／`innerHTML`／`createElement`、import UI 框架），有證據就審，判不出就審（TurboSnap 與 Jest 的做法；11-04 使用者同意）。FanKeel 自己的 render.json 加 `untraced`：`scripts/`、`lib/`、`hooks/`。render.json 的 `src` 仍優先。

**動態內容穩定**：截圖前關 CSS 動畫與游標、`prefers-reduced-motion`、固定時鐘（goto 前注入），`data-render-mask` 的元素遮掉；隨機與即時資料靠專案 seed 或測試旗標（選擇性建議）。

兩個任務：

1. 規則類（bounded，本任務）：design-6 + station-73。
2. 渲染審查升級（architectural，另起，route design,plan,build,verify,land）：design-7、design-8、render-3、render-4 ＋ 上面四段 ＋ 拿掉逃生口。

| file | change | dispatch |
|---|---|---|
| `design-guide.md`、catalog、`design-lint.js`、`station.css`、新測試 | 任務 1 | implementer, sonnet |
| `docs/90-agent/todo/design-7.md`、`design-8.md`、`render-3.md`、`render-4.md` ＋ 新條目 `render-gate` | 寫成任務 2 的規格（本檔四段＋逃生口），連到兩份研究 | in-session，只改文字 |

proves it done: 任務 1：lint 對中文 `h1{line-height:1.1}` 樣本回 1 筆（現在 0）；站 CSS 下限測試現在 fail、改後過。
against the map: `docs/01-guide/design.md`；無衝突。
unverified: 曖昧 .js 的證據規則是研究者的推論，沒有來源記載；誤判率要在任務 2 用 FanKeel 自己的 scripts/ 實測。
spec: in chat

```json gate
{"questions":[{"header":"Design→Build","question":"Design -> Build | fankeel : Open Design 比對：六條設計檢查怎麼設計進 FanKeel","options":[{"label":"Go to Build (Recommended)","description":"本任務做規則類（CJK 三條＋lint 規則＋監控站 11px 下限與測試）；同時把第四版的瀏覽器、載入失敗、三態偵測、動態穩定與拿掉逃生口寫成「渲染審查升級」任務的 TODO 規格，之後另起。"},{"label":"Stay in Design","description":"還要談設計的其他部分；兩題已定：下載問一次、曖昧 .js 判不出就審。"},{"label":"暫停","description":"不改任何檔案；判決、兩份研究、六條 TODO 與第四版設計都已存檔。"}],"multiSelect":false}],"next":"確認後進 build：規則類，implementer sonnet；TODO 改寫成任務 2 規格"}
```
