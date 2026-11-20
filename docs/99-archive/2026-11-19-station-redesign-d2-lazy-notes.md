# D2 lazy — notes for the plan-stage session

- C 組：`loadLazy` 會一併請求 `/station-v2/editor.css`、`/station-v2/review.css`（沒有就移除 `<link>`）。`## 共用介面` 的 `/station-v2/editor.js`、`/station-v2/review.js` 那列只寫了兩個 .js；`scripts/station.js` 的 `STATIC_V2` 也要放行這兩個 .css（policy 同為 device），否則有 CSS 的 bundle 在 serve 下拿不到樣式。
- 載入位址：`lazy.ts` 用 `document.currentScript`（app.js）所在的資料夾當基準，serve 下是 `/station-v2/`，file:// 下是 index.html 旁邊；`## 共用介面` 寫的 `/station-v2/<name>.js` 是 serve 下的實際值。
- `vite.config.ts` 另匯出 `LAZY`、`lazyEntries(src?)`、`lazyConfig(name, outDir?)`；L 只需要讀輸出檔名（最多七個：`index.html`、`app.js`、`app.css`、`editor.js`、`review.js`，加有 CSS 時的 `editor.css`、`review.css`）。
- 延後 bundle 的 CSS 不走 Tailwind 外掛（避免 review.css 重複一份 Tailwind）；G、H 的入口 import 的 CSS 須是純 CSS，不用 `@apply`。
