# C surface — notes for the plan session

## 新鍵 `worktree.limit` 的兩條既有測試：已在 C 內解決

index 把 `docs/01-guide/profile.md` 與 `docs/90-agent/reference/profile-keys.md` 加進 C 的 owns 之後，C 的 Task 1 自己處理這兩條，C 落地時全套不留紅：

1. `tests/profile-table.test.js:13` — Task 1 第 7 步跑 `node scripts/profile-table.js` 重產表，第 8 步在表後加一段 `worktree.limit` 說明並把 `last_verified` 改成 `2026-11-24`。
2. `tests/hook-reads-profile.test.js:43-62` — Task 1 第 9 步在 `worktree` 列下加一列，讀者欄引 `lib/profile.js:<n>`（`worktreeLimit` 讀 `values['worktree.limit']` 那一行，實際行號用 `grep -n` 讀）。只引 `lib/profile.js`，是因為 `scripts/orient.js` 與 `scripts/task.js` 經 `worktreeLimit(values)` 讀值，不含 `'worktree.limit'` 字面，`needle()` 會判它們不再讀這個鍵。

Task 1 第 10 步把這兩個測試檔與 `tests/worktree-limit.test.js` 一起跑到綠。group D 不必再碰這兩份文件。

## 依賴 group A 的部分

C 只用 `## 共用介面` 的 `sweep`、`worktreeLine`。測試裡 `residue.worktreeLine(...)` 算期望值而不寫死字串，A 的排字若微調，C 的測試不必跟著改；唯一寫死的是 `tests/worktree-limit.test.js` 的 regex `^worktrees: (\d+) 閒置 \((\d+) 可清 — residue\.js --sweep\)` 與 `— 超過 worktree\.limit 10$`，那是 index 定下的形狀。profile 指南說明段裡寫的 `residue.js --dry-run` 與 `--sweep` 也照 index 的 CLI 形狀。

## orient 的部分從 Task 1 移到 Task 3

兩份文件加進 Task 1 之後，Task 1 有 4 個 `Modify:` 檔、讀 1502 行，超過 FILE_CAP（3）與 READ_CAP（1500）。group 已是 3 個 task，不能開第四個，所以把 orient（`scripts/orient.js` 的 `worktreeState`、`row()` 欄位、`report` 那一行，以及三條 orient 測試）整段移到 Task 3，和 land 的同一行放在一起；Task 3 的 `hooks/gate.js` 同時收窄成 `hooks/gate.js:552-579`（`landGap`）。程式碼一字未改，只換了 task。現在 Task 1 是「鍵與它的兩份文件」，Task 3 是「orient 與 land 的 `worktrees:` 行、land gate 退回」。lint 乾淨。
