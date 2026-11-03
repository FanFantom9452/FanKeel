花費頁總覽加「按 token 數 vs 按 USD」並排堆疊條、session 頁加「每輪成本」雙面板；全站成分色換成通過 dataviz 檢查的新色；並照 tune r-0076 把 session 頁頂的派工點改成長條、花費日長條加 hover 明細與帳號改名。

| file | change | dispatch |
|---|---|---|
| lib/conversation.js | compact mark 加 `pre`/`post` | implementer, sonnet |
| lib/detail.js | `contextPoints` 加 `usd`；`extract` 回傳 `compacts` | implementer, sonnet |
| assets/station/token-usd.js（新）+ days-page.js + days-page.css | `token-vs-usd`，資料取 `days[]` | implementer, sonnet |
| assets/station/turn-cost.js（新）+ session-page.js + session-page.css | `turn-cost` | implementer, sonnet |
| assets/station/station.css :17 :47 :66 | 五個成分色換新值 | implementer, sonnet |
| session-page.js / session-page.css（session-head） | 派工點 → 依模型分段長條，頂部換行 | implementer, sonnet |
| days-page.js / days-page.css、profile 寫入路徑 | 日長條 hover 明細、帳號改名存機器層 profile | implementer, sonnet |
| tests（新）、docs/90-agent/reference/station.md | 驗收測試、文件 | implementer, sonnet |

proves it done: 合計列總 USD 等於頁首同區間總額、各列佔比加總 100；含 compact fixture 回傳 `compacts[].pre/post`，Σ`points[].usd` 等於主 session USD；改名後重載頁面標籤仍是新名；三條現在都失敗。
against the map: 無衝突；users.md Frame（無框架、無圖表庫）照守。
unverified: 900+ 輪 session 加 `usd` 後 detail 檔大小與載入時間沒量過。
spec: docs/90-agent/plans/2026-11-04-token-composition-design.md ・ mockup .fankeel/build/2026-11-04-token-composition/mockup.html

```json gate
{"questions":[{"header":"Design→Plan","question":"Design -> Plan | fankeel : station token 組成圖與每輪成本","options":[{"label":"Go to Plan (Recommended)","description":"核准 mockup 與 spec docs/90-agent/plans/2026-11-04-token-composition-design.md：兩張新圖、全站新成分色（station.css 三處）、r-0076 的派工長條與日長條 hover／帳號改名；依據判決 judgements/2026-11-03-cache-read-quota.md。"},{"label":"Stay in Design","description":"沒有待決事項；選這個代表還要在 mockup 上再調，送出修改後在對話說一聲。"},{"label":"暫停","description":"next 設為：design gate 待核准 mockup 2026-11-04-token-composition（含新色與 r-0076）。"}],"multiSelect":false}]}
```
