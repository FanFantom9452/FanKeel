# Station v2 build close

- station-ui/src/vitest-setup.ts (新，原 test-setup.ts) — Node 預設會把 `test-*.ts` 當測試收進快速 suite 而失敗，改名後不再被收
- tests/station-decision.test.js +1/-1 — front matter 允許 `superseded_by`，10-24 決定頁加註後原本會紅
- tests/station-v2-serve.test.js +30 — 補「缺 build 時 /v2 回 404 並說明要 build」的測試
- docs/README.md、reference/station.md、plans — 補 11-12 決定頁索引與取代註記、v2 目前只有繁中的說明、兩處搬動的行號引用
- docs/90-agent/todo/station-95.md (新) — /v2 補陳舊程式碼重啟偵測

done: 11 of 11 — ledger show
docs-check: 修了 2 處（station.md 行號），其餘 19 條 gone/moved 為本分支之前就存在的（collisions、subagents、todo 舊引用），未動
deferred: station v2 後續 — TODO station-95（/v2 的陳舊程式碼重啟偵測）

收尾做了什麼：整支分支 reviewer 一位（opus 高強度）回報 6 點，其中 5 點已修（決定頁 regex、README 索引、行號引用、404 測試、v2 只有繁中的文件說明），第 6 點記為 TODO。快速 suite 第一次 7833 過 2 敗（test-setup.ts 被收、決定頁測試），修後重跑 7835 過 0 敗；vitest 49 過。未能檢查：@slow 測試（land 會跑）。語言切換與 i18n 表接入依 plan 延後，已寫入 reference。

reads:
docs/90-agent/plans/2026-11-12-station-v2-design.md — 驗證每條承諾
.fankeel/build/task-20261112T034555/render-final.txt — render ship 證據
scripts/station.js — /v2 路由與 404
station-ui/src — React 原始碼
docs/90-agent/reference/station.md — /v2 段落

```json gate
{"plain":{"done":"11 個任務全部完成，整支分支審查後修了 5 點，快速 suite 重跑全綠。","result":"快速 suite 7835 過 0 敗，vitest 49 過，render 為 ship。","decide":"是否進入 Verify。","risk":"@slow 測試未跑；/v2 的陳舊程式碼偵測與語言切換尚未做（前者已記成 TODO「v2 補陳舊程式碼偵測」）。"},"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : Station 改版評估，build 完成，進 verify？","options":[{"label":"Go to Verify (Recommended)","description":"11 個任務完成、整支分支審查的問題已修，快速 suite 全綠，可進驗證。"},{"label":"Stay in Build","description":"還要在 build 再改東西，例如先做 /v2 陳舊程式碼偵測（TODO「v2 補陳舊程式碼偵測」）。"},{"label":"暫停","description":"先停在這裡，之後再回來。"}]}],"next":"build 完成，等你決定進 Verify 或暫停"}
```
