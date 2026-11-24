# C surface — notes for the plan session

## 新鍵 `worktree.limit` 會讓兩條既有測試紅，兩份文件不在 C 的 owns

1. `tests/profile-table.test.js:13` — `docs/01-guide/profile.md` 必須等於 `node scripts/profile-table.js` 重產的表。這份文件歸 group D（owns 已列），D 的計畫要有一步跑 `node scripts/profile-table.js` 重產，而不是手寫一列。
2. `tests/hook-reads-profile.test.js:43-62` — `docs/90-agent/reference/profile-keys.md` 每個 KEYS 鍵要有一列，讀者欄至少一個 `path:line`，被引的檔要含 `'worktree.limit'` 字面（`needle()`，`tests/hook-reads-profile.test.js:36`），裁定欄以 `一致` 開頭。**這份文件沒有任何組擁有。** 建議把它加進 group D 的 owns；D 在 C 之後，那一列引的行號（`scripts/orient.js` 的 `worktreeState`、`scripts/task.js` `cmdLand` 的 `worktreeLimit` 呼叫、`lib/profile.js` 的鍵）屆時已固定。列的樣子照 `docs/90-agent/reference/profile-keys.md:61` 的 `worktree` 列：`| \`worktree.limit\` | \`scripts/orient.js:<n>\`、\`scripts/task.js:<n>\` | 閒置 worktree 超過就在 orient 與 land 提醒 | 一致 |`。注意 `scripts/orient.js` 與 `scripts/task.js` 要含 `'worktree.limit'` 字面：C 的程式經 `profile.worktreeLimit(values)` 讀值，字面只在 `lib/profile.js`，所以引 `lib/profile.js:<n>`（`worktreeLimit` 那一行）最穩。

在 C 落地、D 還沒落地之間，全套會紅這兩條；C 的 implementer 只跑自己的測試檔，parent 在 C 組 commit 前跑 `suite.js --fast` 會看到它們。

## 依賴 group A 的部分

C 只用 `## 共用介面` 的 `sweep`、`worktreeLine`。測試裡 `residue.worktreeLine(...)` 算期望值而不寫死字串，A 的排字若微調，C 的測試不必跟著改；唯一寫死的是 `tests/worktree-limit.test.js` 的 regex `^worktrees: (\d+) 閒置 \((\d+) 可清 — residue\.js --sweep\)` 與 `— 超過 worktree\.limit 10$`，那是 index 定下的形狀。
