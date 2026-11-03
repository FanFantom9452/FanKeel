---
status: decision
last_verified: 2026-11-03
---

# 前端設計先畫使用者地圖，依角色排流程再畫畫面（11-03）

一句話：有前端的專案，survey 寫一頁使用者地圖讓使用者在 gate 確認；design 依地圖先排每個角色的流程、聲明重構規模再畫畫面；mockup 標 `data-roles`、`data-action` 並畫極端資料；`render.js --layout` 量溢出、裁切與重疊，render-reviewer 拿地圖對照。

依據三份判決：[saas-design-workflow](../90-agent/judgements/2026-11-03-saas-design-workflow.md)、[saas-design-review](../90-agent/judgements/2026-11-03-saas-design-review.md)、[mockup-framework-lockin](../90-agent/judgements/2026-11-03-mockup-framework-lockin.md)。規格與計畫已封存在 `docs/99-archive/2026-11-03-saas-user-map-design.md` 與 `2026-11-03-saas-user-map.md`。

## 決定

- survey 對有前端的專案寫使用者地圖（例：[users.md](../02-architecture/users.md)），含 Frame 一節：用的框架、元件庫和 app shell。地圖由使用者在 survey gate 確認，選項一的說明會列出每個角色。
- design 先排每個角色的流程表，再畫畫面。流程表多一欄，記錄畫面是新增、合併還是刪除。設計書要寫明這次的重構規模，由使用者在 design gate 選：微調、重組畫面、或換掉 shell 和導覽。
- 設計指南加入 Operate 小節。原本不另畫導覽的規則加了例外：設計書寫明要重做 shell 時可以重做。mockup 在設計書畫的 shell 裡作畫，被重設計的部分可以是整頁。
- mockup 的區塊標 `data-roles`，主要操作標 `data-action`，用 `?state=extreme` 畫最長、最多的資料。
- `render.js --layout` 量出每頁的 `overflow`、`clipped`、`overlap`、`largest` 和 `firstScreen`。頁面沒載入的格子記為 ok:false。
- render-reviewer 拿地圖對照截圖，判斷哪些區塊某個角色不該看到。

## 為什麼

原本畫前端只看專案的 stylesheet 和渲染後的 DOM，沒有先問有哪些角色、每個角色一進來要看到什麼，所以畫出來是一排通用工具。角色只出現在驗證端，設計端接不上。地圖放進 survey，design、mockup、render-reviewer 就都讀同一份。

重構規模交給使用者選，是因為使用者要的是大規模重構、把流程磨順。原本有兩句規則把 mockup 綁在既有的 shell 裡，第三份判決指出就是這兩句擋住了重構；但不是每個任務都要換 shell，所以讓使用者依這次的規模決定。

資料長度是使用者特別要求的：只用短的假資料畫，看不出溢出和裁切，所以 mockup 要畫極端資料，render.js 要能量出來。

## 放棄了什麼

- 另寫一份 operate 專用的設計指南（判決的 C）：會重複大部分中性規則，兩份會越改越不一樣。
- 把 landing 取向的規則標成 `[persuade]`、operate 模式跳過：使用者沒要求，先延後。
- 用真專案的 seed 塞最長值再跑 render.js：要有 seed 才能做，這次只驗 mockup 的極端頁。
- 還沒在有兩個以上角色的真專案上，從 survey 一路跑到 design。
