# Build 收尾 — 11-08 TODO 盤點

- assets/station/mobile.js +1/-1 — 問題文字已連到 mockup 時不再重複畫 `.ghost` 按鈕（整枝審查發現）
- tests/station-mobile-gate-page.test.js +8 — 上述防重複的測試
- skills/registry.json +7/-7 — `lib/stages.js` 改動後重新產生
- docs/90-agent/reference/station.md +17/-17 — 腳本與手動把搬動的引用改到新行號
- docs/90-agent/todo/station-81.md (new) — 新路由與用量快照未文件化（尚未 commit，留給 land）

done: 25 of 34 — 九份分組計畫合計。其餘 9 個：A1、A2 已建好並 commit、兩次審查乾淨，但 render 判 `ship/polish`，ledger 只收 `quality: ship`，故未記錄，由 A3 結案；另 7 個是使用者手動任務，依 11-08 決定延到 land 發版、plugin 更新與重啟之後。

hands: 3, 7, 4, 5, 3, 2, 3（依序為 A3、B7、C4、D5、E3、I2、I3；I3 是 iPhone 掃 QR）。這些是留給 land 的手動項目，不是 build 失敗。

fast suite（ea469bc5）：7023 過、1 紅。紅的是「docs/README.md 索引頁數」，原因是 `docs/90-agent/plans/2026-11-08-skill-slim-detail-design.md` 的索引列尚未補，已知，留給 land。`skills/registry.json` 那條紅已修綠。

整枝審查（1 個 reviewer）5 項：重複連結已修並加測試（我沒有拿掉 guard 實測是否轉紅）；新路由與 `gate.page` 未文件化、`lib/hookusage.js:46-49` 把 `context_window.current_usage` 快照當花費加總（未確認 2.1.319 實際 payload），這兩項已合為一條 TODO `station-81`；`gate-frame.js` 只改空白、`scripts/station.js:859` 少一個空格，純外觀，未動。

docs-check：已修 19 條 station.md 引用；剩 `docs/README.md:422` 的 `scripts/tour-record.js`（base 上同樣出現兩次 tour-record，我沒逐行比對）、兩條決策頁的 `skills/fankeel/SKILL.md` past-end（寫後不改的歷史引用）。我沒有重跑 `tests/sources-doc.test.js`。

沒做的：G 的三次全套綠與 `NODE_DEBUG` ECONNRESET 檢查、F 的 test-19 全套 wall clock 量測（仍開著）；埠 28889 沒碰，也沒有測試回報需要它；`--wait` 以外沒跑 slow 測試。留給 land：docs/README.md 索引列、`.claude/worktrees` 下的暫存 worktree、`/tmp/fkproxy.mmYj`、station-81.md 的 commit。

reads:
docs/90-agent/plans/2026-11-08-patrol-index.md — 九組計畫與介面
.fankeel/build/task-20261107T175528/suite.tap — 最新 fast suite 結果
.fankeel/build/task-20261107T175528/build-g-g1.md — G 的驗證待辦
.fankeel/build/task-20261107T175528/build-f-g4.md — F test-19 未量測的原因
docs/90-agent/todo/station-81.md — 新增 TODO

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : TODO 全表盤點 11-08","options":[{"label":"Go to Verify (Recommended)","description":"25 of 34 已記錄；A1、A2 已建好待 A3 結案；7 個手動項目延到 land 之後。fast suite 只剩已知的 docs 索引一條紅。"},{"label":"Stay in Build","description":"留在 build 補跑 G 的三次全套與 ECONNRESET 檢查，或處理 gate-frame.js、station.js 的外觀小項。"},{"label":"暫停","description":"先停在 build 收尾，不進 verify；之後再回來。"}]}],"next":"build 收尾完成，25 of 34；其餘為 A1/A2 待 A3 與 7 個延後的手動項目。"}
```
