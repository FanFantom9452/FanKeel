# Design：TODO 全表盤點 — station 整套搬到 React、Pane 吸收 Band

做法一句話：station-ui 的 React 殼重新設計 11 頁並取代舊 vanilla 頁（全部搬完後 React 改到 `/`，舊頁退場），Pane 吸收 Band 的資訊、Band 拿掉，Remote Control 時由手機頁 `/m` 顯示同一份概覽；其餘 15 條小修在 plan 排。

規模：replace the shell or navigation（station 換殼與導覽；Pane 換分工）。
frontend: yes — station 每頁與 Pane 都是有人看的畫面。
widths: render.json 宣告了手機，所以 `/m` 畫手機框；其餘頁 desktop。

## Use

- When 某個 session 停在 gate，guest wants to 打開那個 session 看它在問什麼並回答，so that 那個 session 繼續跑。（session 詳情）
- When 想知道現在有誰在跑，guest wants to 看進行中的 session 與它們的 stage，so that 知道哪個快要找我。（live）
- When 回頭看最近做了什麼，guest wants to 列出最近的 session 並挑兩個比較，so that 看出哪次花得多、卡在哪。（sessions）
- When 清單太長，guest wants to 清掉已停的舊 session，so that 首頁只剩有用的。（list）
- When 月底或額度緊，guest wants to 看 30 天花費與各類別，so that 知道錢花在哪。（spend）
- When 要決定下一件事，guest wants to 看某個專案的 TODO 並打開一條，so that 挑出下一個任務。（projects）
- When 找某個規則寫在哪，guest wants to 搜尋文件並讀它，so that 不用開編輯器。（docs）
- When 要交週報，guest wants to 看本週週報並回覆，so that 教授收到。（weekly）
- When 換手機或改習慣，guest wants to 改 profile、配對手機，so that 之後的 session 照新設定跑。（settings）
- When 人在外面開著 Remote Control，guest wants to 在手機上看概覽並回 gate，so that 不用回電腦。（/m）
- When gate 帶著圖，guest wants to 在 gate 整頁看圖、改 board 再回答，so that 答案根據正確的圖。（gate 整頁）
- When 在 Desktop 工作，guest wants to 在 Pane 一眼看到 stage、gate、away、額度與任務，so that 不用再看 Band。（Pane 概覽）

## Flows

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |
|---|---|---|---|---|---|---|---|
| F1 | guest | 回答 gate | 3 | home | session 詳情 (new React)；舊 `#/s/<id>` (removed) | 關卡卡片 | 卡片顯示「已送出」，`data-action="answer"` |
| F2 | guest | 看進行中 | 1 | nav → live | live (new) | session 列表 | 每列顯示 stage 與經過時間 |
| F3 | guest | 比較兩個 session | 3 | nav → sessions | sessions + 比較托盤 (new) | 比較表 | 托盤並排兩欄，`data-action="compare"` |
| F4 | guest | 清掉舊 session | 2 | nav → list | list (new) | 全清單 | 被清的列消失，`data-action="clear"` |
| F5 | guest | 看花費 | 1 | nav → spend | spend (new) | 30 天圖 | 圖與 KPI 合計一致 |
| F6 | guest | 開一條 TODO | 3 | nav → projects | projects、project 頁、TODO 面板 (new) | TODO 面板 | 面板顯示該條全文，`data-action="open-todo"` |
| F7 | guest | 搜尋文件 | 2 | nav → docs 或 ⌘K | docs (new；⌘K merged) | 結果清單 | 文件內容顯示，`data-action="open-doc"` |
| F8 | guest | 回週報 | 2 | nav → weekly | weekly (new) | 週報內容 | 回覆送出，`data-action="reply"` |
| F9 | guest | 配對手機 | 3 | nav → settings | settings (new) | 配對 QR | 顯示「已配對」，`data-action="pair"` |
| F10 | guest | 手機回 gate | 2 | /m 首頁 | /m (new React，phone) | gate 卡 | sheet 送出後卡片標「已送出」，`data-action="open-gate"` |
| F11 | guest | 改 board 再回答 | 3 | session 詳情 → 關卡 | gate 整頁 (merged into React) | board 圖 | 圖更新且答案送出 |
| F12 | guest | Desktop 看狀態 | 0 | Pane | Pane 概覽 (merged：Band 資訊)；Band (removed) | 概覽區 | 概覽含 stage、gate 秒數、away、ctx/5h/7d，Band 不再畫 |

## Data — session 詳情（F1，其餘頁由 mockup agent 依同一格式從 fixtures 取）

| field | typical | extreme | 0 / 1 / many rows |
|---|---|---|---|
| task | TODO 全表盤點 | 120 字的任務列 | — |
| stage / route | design 2/6 | 7 站全開 | — |
| gate question | Survey -> Design \| fankeel : …？ | 4 題、每題 4 選項、描述 100 字 | 0 / 1 / 4 |
| timeline | 6 個 stage 事件 | 300 個事件 | 0 / 1 / 300 |
| cost | $4.21 | $312.80 | — |
| agents | 3 | 38 | 0 / 1 / 38 |

## Files

| file | change | dispatch |
|---|---|---|
| `station-ui/src/components/<Page>.tsx` ×11（Session、Live、Sessions、List、Spend、Projects＋Project＋TodoPanel、Docs、Weekly、Settings、Mobile、GatePage） | 照各自 mockup 新寫一頁，各帶 vitest | implementer, sonnet，一頁一個 task，互不碰檔 |
| `station-ui/src/App.tsx`、`Shell.tsx` | hash 路由接上 11 頁；side-nav 照 mockup.html | implementer, sonnet，排在各頁前 |
| `assets/station-v2/*` | vite build 產物，每頁 task 末重建並 commit | 隨各 task |
| `scripts/station.js` | `/` 改服務 v2；`/clear-stale` 回 JSON；`/station/weekly/<until>.html` 給 iframe；舊 `STATIC` 退場 | implementer, sonnet，最後一段 |
| `assets/station/*`、`lib/station.js` `MODULES`、舊頁 vm 測試 | 全部搬完後刪除（git rm），測試改測 v2 | fankeel-mover＋implementer |
| `hooks/pane-status.ts`、`pane-svg.ts`、`pane.ts` | 總覽吸收 Band 的欄位（gate 秒數、撞檔、away、遠端、ctx/5h/7d） | implementer, opus（mod 介面、Svg 與文字雙寫） |
| `hooks/pane-band.ts`、`tests/pane-band.test.js`、`band-0108.test.js` | Band 不再畫；共用的 `WHERE`、`claimsOf`、`awaySince` 移進 pane-status | implementer, opus，同上一列 |
| `lib/overview-fields.json`（新） | 總覽欄位的唯一清單，Pane 與 /m 都讀它 | 隨 Pane task |
| `docs/03-decisions/*` | 新決策取代 11-12 react-v2 的「舊頁留在 /」與 10-12、10-15 的 Band 條 | in-session，land 時 |
| 15 條小修（survey 的 do-now） | 各自一個小 task | plan 排 |

proves it done:
- `tests/station-root.test.js`（新）：`GET /` 回 `assets/station-v2/index.html`，舊 `/station/sessions-page.js` 回 404。現在失敗，搬完後通過。
- 每頁 vitest 斷言 flow 表的 `data-action`（answer、compare、clear、open-todo、open-doc、reply、pair、open-gate）存在且按下後狀態變成 done when 那一格。現在 v2 沒有這些頁，會失敗。
- `tests/overview-parity.test.js`（新）：同一份 entry fixture，Pane `statusRows` 的總覽欄位與 /m 總覽欄位都等於 `overview-fields.json`；`bandRows` 不再匯出。

against the map: 取代 `2026-11-12-station-react-v2.md` 的「舊頁留在 `/` 直到追上」——追上了，`/` 換 React；取代 `2026-10-12-fankeel-panel.md` 的「輸入框上方兩行」與 `2026-10-15-pane-svg.md` 的 band 條（遠端狀態移進總覽）。`2026-11-15-pane-tab-menu.md` 的六分頁保留。`2026-10-13-pane-colour.md` 不衝突。

unverified: station-data.js 有沒有每個 session 的 ctx、5h、7d。Pane 從 mod 引擎拿這三項；/m 若拿不到，總覽在手機上少這三格，plan 要先查 `quota-share.js`。

spec: `docs/90-agent/plans/2026-11-17-station-react-design.md`（status: design-intent），mockup 在 `.fankeel/build/2026-11-17-station-v2/`（mockup.html、mockup-home.html、mockup-F2…F12.html）

quality: ship（12 頁都修過一輪，見 mockup-review.md）

```json gate
{
  "plain": {
    "done": "我畫了 12 頁 mockup（11 頁 station 加上 Pane 總覽），審了兩輪，每頁都送回原 agent 修過一次。",
    "result": "做法：11 頁照 mockup 用 React 重寫，全部搬完後 / 改成 React，舊頁刪掉；Band 拿掉，欄位都進 Pane 總覽，/m 顯示同一份。",
    "decide": "要不要照這 12 頁進 plan，另外有三件頁面上的歸屬要你定。",
    "risk": "station-data.js 有沒有每個 session 的 ctx、5h、7d 還沒查；mockup 只看截圖跟 layout，沒有用鍵盤實際操作；F11 的選單沒有在瀏覽器裡打開過。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : TODO 全表盤點，照這 12 頁 mockup 進 plan？",
      "multiSelect": false,
      "options": [
        {"label": "Go to Plan (Recommended)", "description": "核准 12 頁 mockup 與做法：一頁一個 task，最後 / 換 React、舊頁刪掉，Pane 吸收 Band；15 條小修一起排。"},
        {"label": "Stay in Design", "description": "還有某頁要改版面或範圍，留在 design 重畫那一頁。"},
        {"label": "暫停", "description": "mockup 與審查記錄都已存下，下次從 design gate 接著問。"}
      ]
    }
  ],
  "next": "進 plan：先查 station-data 有沒有 ctx/5h/7d，再把 11 頁、Pane 與 15 條小修拆成 task。"
}
```
