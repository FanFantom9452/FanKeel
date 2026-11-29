# group E entries — notes

## 1–3. 已解決

`共用介面` 的 `todo.js rewrite` 現在收 `[--from <judgement>]... [--state ready|decision|watch|blocked]`，所以原本的 §1（rewrite 要收 `--from`）和 §2（ready 改 decision）都由 `rewrite` 處理：條目還沒有 `accept:`，不能先 `amend`，改用 `rewrite --state decision`。§3（writer 權限）照 reviewer 的意見改了：派 `fankeel:fankeel-implementer` 批次做（agents/fankeel-implementer.md:4 有 Write、Bash），不再派 `fankeel-todo-writer`。

## 4. 兩條 lint 我修不掉：`Modify:` 是一個目錄

這兩條是 Task 1 和 Task 2 的「`Modify:` names a directory, `docs/90-agent/todo/`」。這一組要改 72 個檔。`FILE_CAP` 是每個 task 3 個檔、`TASK_CAP` 是 3 個 task，加起來最多 9 個檔。逐檔列出來，每個 task 都會變成 FILE_CAP 違規；改寫成 glob 只是繞過 lint 的文字遊戲，而這次任務要擋的正是這種事。所以我照 owns 欄留下目錄，讓這兩條 finding 保持看得見。另一條路是拆成 24 組，每組 3 個 task、每個 task 3 個檔，但那樣要多出 24 個 plan，換到的只是 lint 變乾淨。這由 session 決定。

## 5. 已結條目不動

已結的 770 條沒有三段。`lint --all` 和 `todo-check` 要只算未結條目，E 的收尾才會印 `72 entries`。這是 C 的實作，可是 `共用介面` 那一行沒有寫明 `<n>` 只算未結條目，要請 C 確認。

## 6. 單一 plan lint 的 promise with no task

對 E 單獨跑 `ledger.js --plan … lint`，會把設計裡 A–D 的 35 條 promise 都報成 promise with no task。這些屬於其他組，index lint 是乾淨的。

## 7. Delete 的路徑在主 checkout

Task 1 的三條 `Delete:` 是主 checkout 的絕對路徑 `F:/ymlab/fankeel/docs/90-agent/todo/inject-{8,9,10}.md`，不在 worktree 的 owns 欄（`docs/90-agent/todo/`）底下。這是照 reviewer 第 2 點寫的，交給 land 處理（`**Blocked:** delete — land`）。
