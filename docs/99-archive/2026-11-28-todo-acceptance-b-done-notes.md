# group B done — notes for the index writer

1. `ledger.js --plan <index> lint` 印 `group B: lib/todolint.js from group A is not in 共用介面`：B 的兩個 task 在 `Read:` 列了 `lib/todolint.js`（取 `sections`、`runCheck`、`acceptHash`）。請在 `## 共用介面` 加一列 `lib/todolint.js | A | B, C | module.exports 含 sections、lint、runCheck、acceptHash`，或讓 lint 認名字列。B 這邊改不掉：沒有 Read 就是叫實作者在磁碟上找定義。

2. B 加了 `共用介面` 沒列、但 C 會用到的名字（都在 lib/todo.js，B 擁有）：
   - `add(root, { …, accept })`：寫 frontmatter `accept: <64 hex>`，不是 64 hex 就 throw。C 的 `new` 通過 lint 後應經這個寫入。
   - `parse(text).accept` 與 `serialize(e)` 會寫回 `accept:`：C 的 `amend`／`rewrite` 經 parse→serialize 不會把 `accept:` 弄丟；要換新值就設 `e.accept` 再 serialize。
   - done 區塊多了 `reason`、`measured` 兩鍵（`--reason` 由 C 的 CLI 傳進 `close`）。
   請把這三項補進 `## 共用介面`（產出 B，使用 C）。

3. 舊路：沒有 `accept:`、沒有 `## 驗收`、git 歷史裡也從沒出現過 `accept:` 的條目，`close` 照舊只驗 sha 格式——為了 tests/todo-close-late、record-todo-close、station-todo-files、phone-todos、todo-check-claims 等不屬於任何組的測試用假 sha 在非 git 目錄 close。這留一個洞：新條目若從沒 commit 過 `accept:` 就能走舊路。C 的 `todo-check.js` 應對每條未結條目「沒有 `accept:`」也判紅（不只是「不同」），E 重寫 72 條後全部有 `accept:`，洞就由 suite 補上。

4. `lib/todo.js` 的 `hasDoneLine`／`DONE_LINE`（完成條件行）B 沒動：scripts/todo.js 的 `new` 改用 lint 後若不再用，C 可以在 notes 請 B 之後拿掉；本計畫不刪，免得 C 建置前就斷。

5. `close` 只讀 `--session` 在 `<CLAUDE_CONFIG_DIR 或 ~/.claude>/projects/` 底下找到的 transcript。C 曾開 `--transcript`，verify（task-20261128T145612）發現 agent 能在 projects/ 底下自寫一份 jsonl 傳進來，所以 `--transcript` 與 `close` 的 `transcript` 選項都拿掉了。
