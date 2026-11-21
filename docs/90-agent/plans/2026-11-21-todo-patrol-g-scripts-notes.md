# G scripts — notes for the session holding the plan stage

1. **away-13 的拒絕那一半歸 J。** 查明的層：fankeel 自己的 guard。`.fankeel/build/intercepts/2026-11-19.jsonl` 17:59:30Z、17:59:36Z、20:01:21Z 與 `2026-11-20.jsonl` 03:34:24Z 四列都是 `"hook":"guard","rule":"delete","decision":"ask"`，agent 是 `fankeel:fankeel-implementer`。`hooks/guard.js:265` 的 `away = Boolean(stop) && (Number.isFinite(mine.leavingAt) || registry.handedOver(mine))` 當時為假，所以送出 `ask` 而不是 `deny`（使用者 11:50Z 說的 Away 沒有寫成 `leavingAt` / `handoverAt`；當時是哪條路設的 Away 沒查到）。G 的 Task 1 只做 await 點名那一半，away-13 不關；J 的 Task 改 `hooks/guard.js` 後關 away-13。

2. **build-20 的審查檔名靠 H。** 報告檔名已在 725644779、37579264f 落地（`lib/handoff.js:148-166`）；審查檔 `review-<plan stem>-<n>.txt` 的規則在 `agents/fankeel-brain.md:144`，H 組 owns。G Task 1 關 build-20 前會 grep 那句；H 沒寫就不關。

3. **`docs/90-agent/plans/2026-11-19-station-redesign-l-bundle-notes.md` 不在任何一組的 owns。** pane-21 的完成條件要 `archive.js` 同時搬計畫與 notes；G 現在只 owns 計畫本身，所以 Task 3 把 notes 列成 `Read:`，第 7 步的 `archive.js` 指令仍帶著它。請把這個路徑加進 G 的 owns，之後 Task 3 可把它改成 `Delete:` 行；不加的話，就是 G 在搬一個 index 沒分給它的檔。

4. **users.md 那一句是跨 owns 的寫入。** `docs/02-architecture/users.md` 是 H 的 owns，G 依 `## 共用介面` 的遠端 chip 句那一列在 `:36` 之後插一行，所以 Task 3 把 users.md 列成 `Read:`（而不是 `Modify:`），插入的字句放在 `text` fence 裡。兩組靠 build order 錯開（G 在 H 之後）。

5. **Task 3 的 `Modify:` 列了 TODO 檔。** `docs/90-agent/todo/pane-21.md`、`pane-30.md`、`station-103.md` 由 `todo.js done` 改寫，不在 G 的 owns；index 第 13 行讓每個 task 關自己的 TODO，所以照那條列出。station-ui-21 不在這裡關：由 H 的 Task 2 在讀到 Task 3 第 3 步的 chip 實按行之後關。

6. **index 的 `## 共用介面` 有四列多出格子。** 第 19、20、22、23 行尾端接了 `| | undefined, \`tests/...\`` 之類的殘格（例如第 23 行列了 `tests/agent-type.test.js`、`hooks/pane-status.ts` 和 `480`）。`parseIndex` 會把這些反引號裡的路徑也收進共用名字，index lint 因此可能看不到真的越界。index lint 現在是 clean，但這幾格看起來是貼錯的，請修掉。
