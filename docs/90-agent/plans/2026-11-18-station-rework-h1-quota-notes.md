# H1 quota — notes for the index holder

1. ~~`forecast5h(rows, steps)` 需要帳號的 `rows`；建議 `quotaOf` 多帶 `forecast5`。~~ 已解：`## 共用介面` 定為 H2 直接呼叫 `quota.forecast5h(rows, quota.stepsOf(rows, 'five', nowMs))`，`quotaOf` 不另帶欄位。
2. 共用介面沒寫「沒有 5h 讀數」時回什麼。H1 回 `{ last: 0, out: null }`（不像 7d `forecast` 回 `null`），所以 `forecast5h(...).out` 永遠可讀。
