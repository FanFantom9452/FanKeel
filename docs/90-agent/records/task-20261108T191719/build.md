# build close

- lib/taskcard.js、.fankeel/.gitignore +4/-0 — `persist` 宣告 `cards/` 忽略（tests/taskcard-ignore.test.js 新增）
- scripts/commit.js、tests/commit-trailer.test.js — active 條目的 commit 帶 `Fankeel-Task: task-<started>` 與 `Fankeel-Session`
- scripts/land.js、lib/taskcard.js、skills/fankeel-land/SKILL.md — merge 與任務卡改用 `task-<started>`，`mergeOf` 只看 merge、新舊鍵都查
- lib/render.js、tests/brief*.test.js — `TASK_FLOOR` 400→300，brief 上限一律以 `sizeAtReference` 量
- tests/mobile-dom.js、tests/fixtures/mobile-station.js、tests/station-mobile-gate-detail.test.js (new) — 手機細節按鈕的 tap 測試
- lib/probes/a11y.js、tests/render-a11y.test.js — 使用者在 build 中加入範圍：probe 開焦點模擬並先送 Shift 鍵，`focus-visible` 才量得到
- docs/90-agent/reports/2026-11-08-hook-usage-payload.md、reference/sources.md — 任務 6（hands，已與使用者做完，dbd1e2768）：`current_usage` 是每次 API 呼叫的快照
- 收尾修正：documents.md 的 lifetime 表補 `cards/`、sources.md 補 Cited by、fankeel-land SKILL.md 縮 14 bytes、`withTrailers` 不再匯出

done: 6 of 6 — ledger（任務 6 記為 hands 任務完成）
docs-check: clean
suite（`--fast`，@ 7ee1010a）：7159 pass、11 fail。11 個都不是這次的：失敗在 `scripts/quota.js` 的「calibration is gone」和 `#/live`、stale row 這幾條，對應別人未追蹤的 `scripts/quota.js`、`tests/station-live-*.test.js`、`tests/station-waiting.test.js`。本次造成的 4 個失敗（documents.md、byte cap、`withTrailers` 匯出、Cited by）已修並重跑。
verify 要點名：任務 4 的長路徑副本測試（plan 步驟 5）沒人跑成功；任務 5 移除 `dt` 分支的突變沒跑；probe 的第二條測試（Shift 鍵）沒看過修正前變紅；`lib/probes/a11y.js` 是使用者在 build 中加入範圍的；`docs/README.md` 的 4 列與未追蹤檔不屬本任務。ruling：`commit.js` 逗號後少空格不修；worktree-habit 決策頁與 `commit-6` 條目不動（land 會關）。送出列在 680 高度蓋住下一個選項早於本次，未處理。

reads:
docs/90-agent/plans/2026-11-09-todo-patrol.md — 任務與 Coverage 表
.fankeel/build/task-20261108T191719/build-g1.md — 各任務範圍與未驗證項
lib/probes/a11y.js — 加進範圍的 probe 修改
tests/render-a11y.test.js — probe 兩條新測試
lib/render.js — `TASK_FLOOR`
scripts/commit.js — `taskTrailers`

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : TODO 盤點第二輪，五個任務與使用者做的一個都完成，要進 verify 嗎？","options":[{"label":"Go to Verify (Recommended)","description":"進 verify 補跑任務 4 的長路徑測試、任務 5 的 dt 突變，並檢查 probe 第二條測試；任務 1 到 6 都已提交並通過 review。"},{"label":"Stay in Build","description":"先處理套件剩的 11 個失敗；它們屬別人未追蹤的檔案，不是這次造成的。"},{"label":"暫停","description":"停在這裡，之後再從 verify 開始；已提交的內容不受影響。"}]}],"next":"build 完成，等你決定是否進 verify"}
```
