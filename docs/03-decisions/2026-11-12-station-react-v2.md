---
status: decision
last_verified: 2026-11-12
---

# station 改用 React + Vite，v2 先在 /v2（11-12）

一句話：station 的前端改由 `station-ui/` 的 React 19 + Vite 8 + Tailwind v4 + shadcn/ui（Radix）寫，
`vite build` 打成一支 classic script 放進 `assets/station-v2/` 並 commit，由 `scripts/station.js` 在
`/v2` 服務；舊的 vanilla 頁留在 `/`，直到各頁一段一段追上。取代
[2026-10-24-station-vanilla-modules.md](2026-10-24-station-vanilla-modules.md)。

設計在 [../90-agent/plans/2026-11-12-station-v2-design.md](../90-agent/plans/2026-11-12-station-v2-design.md)，
計畫在 [../90-agent/plans/2026-11-12-station-v2.md](../90-agent/plans/2026-11-12-station-v2.md)。

## 決定

- 新前端在 `station-ui/`，自己的 `package.json` 只有 `devDependencies`；根目錄 `package.json` 仍然沒有
  `dependencies`，使用者端不跑 build。
- 產物是 `build.lib.formats: ['iife']` 的 `index.html`、`app.js`、`app.css` 三個檔，不用 `import()` 也不用
  `import.meta`，所以同一個 `index.html` 從 `file://` 打開也跑得起來（`tests/station-v2-bundle.test.js`）。
- 資料仍是 `/station/station-data.js`，回答仍是 `POST /answer`；伺服器只多了 `/v2` 與 `/station-v2/*`。
- 第一段只有外殼、⌘K、首頁與閘門抽屜；其餘頁連回舊頁，各自之後一輪。

## 為什麼

10-24 決定所依的 10-23 判斷（[2026-10-23-station-skeleton-stack.md](../90-agent/judgements/2026-10-23-station-skeleton-stack.md)）寫明：頁面需要逐鍵響應式更新時，框架就值得。2026-11-12 使用者把現況評為「勉強及格」，
四個弱點裡的「每 3 秒整頁重畫，畫面閃、捲動位置跳回頂端」正是那個需求；React 只重畫變了的節點。
其餘三個弱點（看起來陽春、資訊難找、互動手感差）各由 shadcn/ui、cmdk、Sonner、Vaul、NumberFlow 解，
而它們只在 React 裡能用。

10-24 要保住的兩件事都還在：使用者端沒有 build（產物 commit 進 `assets/`），`file://` 由舊頁繼續提供，
直到 v2 也寫得出單檔頁。

## 放棄了什麼

- 零依賴的前端原始碼：`station-ui/` 有自己的 `node_modules`，但只在開發機上，release clone 不簽出它（`README.md`）。
- 舊頁的 vm 測試涵蓋 v2：v2 的邏輯在 `station-ui/src/lib/*.js`，由 `node --test` 直接 import；元件由 vitest 在 jsdom 測。
- Bun、Motion 與 Magic UI 之類的動畫元件庫：第一段沒有來源證實 Bun 在 Windows 上可用，動畫庫要 Motion 或授權不明。
