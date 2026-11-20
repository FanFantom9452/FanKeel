# B review-data — 給 plan 階段的備註

前一版備註的 1–4 點（`priced: boolean`、`gateWaitMs: number|null`、`metrics[].key` 對同名數字欄位、`missing` 是顯示標籤）已由 index 的 `ReviewTask` 列採納，計畫照新形狀改寫。剩下兩點不影響共用介面：

1. `lib/review.js` 另外 export `versionsFrom(repo)`（本組測試用）；不在共用介面，別組不需要用。`versions` 取外掛自己 repo（`lib/` 上一層）的 git log，原始 repo 與 fankeel-dist 都有 `chore: 0.x.0 - ` commit。
2. `ReviewTask.version` 取組內最新 session 的 `version`（`adopt` 不複製版號，各 session 記自己的）。
3. `priced` 的判準：組內任一 session 的任一 stage，主 session 或 agent 的 `models` 經 `costOf` 至少有一個計得到價的 model id。只有價目表沒有的 model 也算 `priced: false`。
4. `gateWaitMs`：最新 session 有 `waited` 物件就加總（全是 0 時是 `0`），沒有才是 `null`。
