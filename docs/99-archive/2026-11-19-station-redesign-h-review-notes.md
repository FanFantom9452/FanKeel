# H review — notes for the plan session

1. **D 組：舊網址。** `Weekly.tsx` 的連結是 `#/docs?tab=weekly&until=…`，要靠 D 的 `parseRoute` 轉到 `review` 頁的 `tab: 'weekly'`，並把 `until` 留在 query 裡。H 從 `route.query.get('until')` 讀它。
2. **D 組：Docs 的 route。** 文件健康分頁掛舊的 `Docs` 頁，它讀 `route.parts[0]` 和 `route.query.get('health')`。H 傳的 route 會補 `parts: []`、`health=1`。如果 D 的新 `Route` 型別讓 `Docs.tsx` 本身編不過，那要 D 處理，H 管不到。
3. **子分頁數。** spec §5 說四個子分頁。H 照 missing-features 第 13、14 列，在後面多加了「週報」「文件健康」兩個，它們不吃共用篩選，所以總共六個 tab。如果要把這兩個收到別處（例如放進一個「更多」選單），只改 `TABS` 就好。
4. **資料缺口。** ReviewTask 沒有依模型拆的花費，mockup 的「花費 · 依模型」面板畫成了「未收集」的空格。「每次派工花多少」表也改成了「每種 agent 花多少」：次數是用到它的任務數，p50/p90 算的是每個任務在這種 agent 上的花費，因為 ReviewTask 沒有逐次派工的資料（逐次派工在 A 組的 `spend[stage].subagents.dispatches`，B 沒有帶進 ReviewTask）。
5. **I 組：探索的預設篩選。** 總覽「N 個任務沒有花費明細」那一句的證據連到探索分頁，但 `Explore` 的 props 只有 `{ data, range }`，H 沒辦法讓它一打開就只列沒量到花費的任務；人得在探索裡自己看值是空的那幾筆。要框到那幾筆，得在共用介面加一個選填的查詢參數（例如 `query?: Partial<Query>`），H 才能傳。
6. **期間的口徑。** I 的 `inRange` 依 `started` 篩期間，H 的圖以 `ended` 定位。期間內開始、期間後才落地的任務算本期，點夾在右緣、儀表板放進最後一天。若要改成依落地日算，得改 I 的 `inRange`（index 該列），H 不另寫一份。
