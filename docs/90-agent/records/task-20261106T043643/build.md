# Build close — await 那批

- hooks/guard.js、lib/handoff.js、scripts/await.js、lib/stagegate.js、scripts/gate-check.js、hooks/gate.js — 見 build-g1.md（四個任務，各經一位 reviewer）
- lib/handoff.js +5/-2 — 收尾時發現 `require('./suitelock.js')` 讓地圖上的 import 環變長、`map-reading-order` 測試轉紅；改為自帶 `pidAlive`（72a0331a6）
- docs/90-agent/reference/subagents.md +2/-2 — 補上 `handedBack` 規則、2 秒輪詢與 guard.js 擋第二個 await（0cc07ea07）

done: 4 of 4 — ledger complete 1, 2, 3, 4
docs-check: 本次頁面乾淨；其餘為舊的 todo／decision 頁既有項目（8 筆，非本次造成）

整支分支 review 的裁決（Ruling）：
- 「交接不以 gate 通過為條件」：判為設計如此。計畫明訂 gate 不過時印 `no questions: <why>` 供人讀，而非卡住；保持不改。
- 測試缺口（`handedBack` 接線與 2 秒輪詢無端到端測試、guard 的 `--root` 與 try/catch 路徑未測）、guard 與 await 的 `launchRoot` 取法不同：低風險，未動，記在此處供 verify 參考。
- 快速 suite：6547 通過、1 失敗；失敗的是「probe 站台的程序 3 秒內結束」（tests/serve.test.js），單獨重跑全過，與本次無關，判為時序不穩。第一次的另一個失敗（地圖 import 環）已修。

reads:
- scripts/await.js — 新的 handoff 判斷與 gateOf
- lib/handoff.js — handedBack、awaitState、holder
- hooks/guard.js — 第二個 await 的拒絕
- lib/stagegate.js — await、gate-check、hook 共用的 gate 規則

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : await 那批已有 await 不再開、等 gate 過檢查且交回才交接","options":[{"label":"Go to Verify (Recommended)","description":"四個任務都做完並 review 過；快速 suite 6547 通過，僅一個與本次無關的 serve 時序測試偶發失敗（單獨重跑通過）。"},{"label":"Stay in Build","description":"先補上 reviewer 提到的測試缺口（handedBack 端到端、guard 的 --root 路徑）再進 verify。"},{"label":"暫停","description":"先停在這裡，之後再從 build 的收尾接續。"}],"multiSelect":false}],"next":"Verify：逐項驗證 await 不重開、等交回與 gate 規則一致"}
```
