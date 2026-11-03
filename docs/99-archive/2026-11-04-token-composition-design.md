---
status: current
last_verified: 2026-11-04
---

# Station：token 組成（token 數 vs USD）與每輪成本 — design

**Mockup:** `.fankeel/build/2026-11-04-token-composition/mockup.html`（未提交；`build.js` 把 `src/blocks.css`、`src/blocks.js` 拼進真實 DOM）
**Why:** [judgements/2026-11-03-cache-read-quota.md](../judgements/2026-11-03-cache-read-quota.md) — 同一份用量按 token 數與按 USD 的佔比差 15–30 倍，差的是單價倍數；長 context 讓每輪變貴、壓縮後掉下來。站上目前兩件事都看不到。

Scale: refine — 兩個既有畫面內各加一個區塊，不動 shell 與導覽。Role: guest（docs/02-architecture/users.md），這是次要分析畫面，不碰 gate 流程。

## 1. 花費頁：`token-vs-usd`

- 傳達一句話：同一份用量，按 token 數看 cache read 佔九成五，按錢看只佔三成多；output 從不到 1% 變兩成——差的是單價倍數。
- 掛在 `#/days` 總覽分頁，圖與前 5 名之下；跟著頁面選的區間。
- 三列：主 session／子 agent／合計；每列兩條 100% 橫向堆疊條（token、USD），同一成分同色、上下對齊。
- 五種成分沿用 `KIND_KEYS`、`KIND_COLOR`（assets/station/station.js:224-227）與 `.xc-stack`／`.xc-key` 標記（assets/station/dash.js:113-115）；段內放「名稱 + 佔比」標籤（顏色對比不足的補償）。
- 圖例列每種成分的單價倍數（相對 cache read，由 `prices` 算，不寫死）與 token%→USD% 。
- 頭條句由資料算：USD 最大的成分（cache write 1h+5m 合計為一類）及其佔比。
- 資料源用每個 session 的 `days[]` 列（lib/detail.js:646-667，`who` 分 main/agent/workflow；workflow 併入子 agent），與頁首總額同源，靜態檔也能畫；不用 `/station/spend` 的 `rep`（該報表按 session 開始日選範圍，與頁首差 $7,443 vs $8,497）。
- 空狀態：區間零用量整塊顯示空狀態；沒有子 agent 時該列寫「沒有子 agent 用量」；0.00% 成分仍在圖例出現；10 位數 token 用 tabular figures。

## 2. Session 頁：`turn-cost`

- 傳達一句話：context 越長，每一輪越貴；壓縮那一刻單輪成本掉下來。
- 掛在 session 頁「經過」分頁，經過卡之下（`session-page.js` `runCard` 已不畫 context 曲線，所以本區塊自帶 context 面板）。
- 上下兩個面板共用時間軸：上 context（tokens），下每輪 USD（淡色原始線 + 15 輪中位數線）。
- 每次壓縮一條垂直標記，標 `pre→post` tokens；壓縮在最後一行時標在最後一輪。
- 統計列：壓縮 N 次 · 壓縮後單輪成本平均降 X% · 最貴一輪 $Y（回合 n）· 輪數；降幅＝壓縮前 10 輪 vs 壓縮後第 2–11 輪的單輪中位數（第 1 輪重建 cache 不算），方法寫在表的摘要列。
- 超過 240 點降取樣保留峰值（同 detail-html.js:151 作法）；超過 30 分鐘沒有回合時線斷開。
- 0 次壓縮：無標記、統計寫「沒有壓縮」；1 輪 session 正常顯示。

## 3. 資料

- `lib/conversation.js` `spendOf` 的 compact mark 加 `pre`、`post`（compactMetadata.preTokens/postTokens，:193）。
- `lib/detail.js` `contextPoints`（:235-243）每點加 `usd`（`prices.costOf` 於該 request 的 `tokens`）；`extract` 回傳新增 `compacts:[{n,t,pre,post,trigger}]`（:944 旁）。
- 只算主 session（不帶 sidechain），去重沿用 `requestId`（lib/usage.js:120）。

## 4. 驗收

- 新測試：給一組 `days[]` fixture，`token-vs-usd` 各列 token% 與 USD% 各自加總 = 100（±0.1），USD% = cost[k]/Σcost；合計列總 USD 等於頁首同區間總額（同一來源兩個數字必須一致）。
- 新測試：含 `compact_boundary` 的 transcript fixture，`detail.extract` 回傳 `compacts[0].pre/post` 與 `points[].usd`；Σ`points[].usd` 等於該 session 主 session 的 USD（±$0.01）。
- 既有 station-spend-page、station-days-tabs、station-pages 等測試全綠。

## 5. 成分顏色（全站，使用者 11-04 決定）

- `assets/station/station.css:17`（淺色）、`:47`（深色，跟系統）、`:66`（深色，主題切換）的五個成分變數換成新色；`station.js:227` 只對應變數，不改。
- 淺色：input `#116bb5` · output `#cf6139` · cacheRead `#118e7d` · cacheWrite1h `#66339c` · cacheWrite5m `#b570af`。
- 深色：input `#4495ea` · output `#dd6d45` · cacheRead `#1ea381` · cacheWrite1h `#6e53c5` · cacheWrite5m `#b576c3`。
- dataviz 檢查相鄰兩兩比較兩套主題全 PASS；全兩兩比較時 CVD 落在 6–8 警告帶（input↔5m），靠圖例與段內標籤補足。

## 6. Session 頁頂：派工改為一條長條（tune r-0076）

- `session-head` 的 67 個派工點換成與「時間」「花費」並列的第三條長條：依模型分段（如 sonnet 63／opus 9／fable 2），標「派工 N」，每段有 tooltip；逐一清單仍在派工分頁。
- 頂部改為換行而非溢出；手機寬度三條長條直向堆疊。

## 7. 花費總覽：日長條 hover 與帳號改名（tune r-0076）

- 滑鼠移到或聚焦某一天：用 station 既有 tooltip 樣式列出每個帳號的金額與佔比、再列合計；空白日顯示「這天沒有花費」；左右方向鍵切換日期。
- 每個帳號名稱旁有改名按鈕（unknown 沒有）：Enter 存、Esc 取消、清空回復預設；狀態列附「復原」；新名稱同時替換帳號篩選按鈕的標籤；預設標籤改中文「12:00 帳號」。
- 名稱存在機器層 profile（`POST /profile scope=machine`），以帳號的重設 key（如 `4 12:00`）為鍵。

## 8. 不做

- 不改 `/station/spend` 報表的範圍規則。
