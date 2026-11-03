---
status: decision
last_verified: 2026-11-04
---

# Station 顯示 token 組成與每輪成本（11-04）

一句話：花費頁新增 `token-vs-usd`，把同一份用量並排畫成「按 token 數」和「按 USD」兩條 100% 堆疊條。session 頁「經過」分頁下新增 `turn-cost`，畫 context 與每輪 USD，並標出每次壓縮。五種 token 成分全站改用新配色。

起因是 [cache read 是否吃訂閱額度的判斷](../90-agent/judgements/2026-11-03-cache-read-quota.md)：同一份用量，按 token 數和按錢算，各成分的佔比可以差 15–30 倍。而且 context 越長每輪越貴、壓縮後又掉下來，這兩件事站上原本都看不到。設計與計畫見 [design](../99-archive/2026-11-04-token-composition-design.md)、[plan](../99-archive/2026-11-04-token-composition.md)。

## 決定

- `token-vs-usd` 掛在 `#/days` 總覽，分主 session、子 agent、合計三列。資料取自每個 session 的 `days[]`，workflow 併入子 agent，跟頁首總額同一來源。頭條句由資料算出：USD 佔比最大的成分是哪一個。
- `turn-cost` 掛在 session 頁「經過」分頁。上面板畫 context，下面板畫每輪 USD（原始值加 15 輪中位數），壓縮處畫垂直標記並標 `pre→post`。降幅的算法：壓縮前 10 輪的中位數，對比壓縮後第 2–11 輪的中位數。資料超過 240 點時降採樣。兩點相隔超過 30 分鐘時，線斷開。
- `lib/detail.js` 的 VERSION 從 11 升到 12：每個點帶 `usd`，另加 `compacts`。`lib/conversation.js` 的 compact mark 加上 `pre`、`post` 兩欄。
- 五種成分的新配色，在亮色與暗色主題下，相鄰兩色都通過 dataviz validator。
- session 頁首原本的溢出選單改成派工條。花費總覽的日柱加 hover 明細。帳號可以改名，名稱存在機器層 profile 的 `station.accounts`，以 reset key 為鍵。

## 為什麼

用 `days[]` 而不用 `/station/spend` 的 `rep`，是因為後者按 session 的開始日選範圍，跟頁首總額對不起來（mockup 時一邊 $7,443、一邊 $8,497）。兩個數字並排卻不一致，圖就沒法信。

降幅不算壓縮後的第 1 輪，因為那一輪要重建 cache，本來就貴，算進去會把降幅壓低。

## 放棄了什麼

- 沒有改 `/station/spend` 的範圍規則（設計第 8 節列為範圍外）。
- 沒有引入圖表庫，全部手畫 SVG 與 CSS，跟站上其他圖一致。
- turn-cost 的鍵盤操作只有單元測試，沒有實頁截圖：render.js 沒有按鍵步驟。
- 英文介面的三處文字瑕疵留待 TODO「station 英文文案三處瑕疵」處理。
