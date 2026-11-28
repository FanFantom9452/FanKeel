---
status: decision
last_verified: 2026-11-28
---

# gate 只印 station 連結＋共用報告渲染器；Pane SVG build 進度條（11-28）

一句話：每一站停在關卡時，主控在終端只印 `gate page:` 與 `phone:` 兩行連結（station 沒開時只印一行啟動提示），報告本文改在 gate 頁用共用的 md→HTML 渲染器排好版顯示；Pane 總覽與 tasks 分頁從計畫寫好就畫 SVG 進度列。

設計在 [../99-archive/2026-11-28-gate-report-design.md](../99-archive/2026-11-28-gate-report-design.md)，計畫索引在 [../99-archive/2026-11-28-gate-report-index.md](../99-archive/2026-11-28-gate-report-index.md)。判決在 [../90-agent/judgements/2026-11-27-gate-station-only.md](../90-agent/judgements/2026-11-27-gate-station-only.md) 與 [../90-agent/judgements/2026-11-27-pane-build-progress-2.md](../90-agent/judgements/2026-11-27-pane-build-progress-2.md)。

## 決定

- `lib/render.js` 的 `gateLinks` 組出兩行連結，每一站都注入；`scripts/await.js` 用同一個函式，所以 await 也印 `phone:`。`lib/stages.js` 的 `LINK_RULE`／`REPORT_RULE` 改成只印連結；`station.link` 預設七站全列。
- 新檔 `lib/mdhtml.js`：`mdToHtml`（judgement 頁照舊用）與 `reportHtml`（gate 頁用，給目錄、`path:line` 連到檔案分頁、超過 100 KB 截斷）。連結只收 http(s)、相對路徑與錨點，開頭帶控制字元的一律留成文字。
- gate 回應與 v3 `gateFrom` 多帶 `html`、`toc`；gate 頁把原稿 `<pre>` 換成排好版的本文，「跳到」目錄列尾加「看原稿」；舊 server 沒有 `html` 時退回原稿。
- `hooks/pane.ts` 的 `planOf` 不再要求 ledger；Pane 總覽在 build 站畫 16px 的 SVG 進度列，tasks 分頁的計畫步驟標題下也畫一列。
- 注入區塊帶 station 的 serve 紀錄時，每個受控站都在 2400 字以內（`tests/render.test.js` 釘住）。

## 為什麼

- 使用者：「我現在希望不要 OUTPUT MD FILE PATH 了 改成 都 OUTPUT STATION GATE 直接都在網頁上面看 因為 MD 也不好閱讀」。
- 使用者以「開 task 照判決做，進度條用 SVG」把兩份判決放進同一個 task；版面方向選了 D 維持現狀，「本 task 只做底層」，gate 頁版面交給 PM 系統 task。
- Pane 的 tasks 分頁在 survey 之後常空白，因為 `planOf` 要等 ledger 才列步驟；改成有 plan 就列。
- verify 第一輪打回 `\x02javascript:` 繞過連結檢查，以及帶 serve 時區塊 2422–2436 字超過上限；build 第三輪修好並把這兩種檢查加進 review。

## 放棄了什麼

- gate 頁版面重設（PM 視角的物件分頁）不在這裡做，交給 task-20261127T225042。
- 手機 `lib/mobile.js` 的 gate 報告仍讀 `text`，沒接 `html`。
- 主機名長達 60 字元又把 `station.link` 設成空時，build 區塊是 2403 字；不為它寫測試。
- `mdToHtml` 圖片 alt 可注入屬性的舊洞沒在這裡修，轉 TODO render-17。
