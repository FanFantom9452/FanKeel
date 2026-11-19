# A pane — notes

- 使用者要「被拒時 chip 顯示原因」。要把原因畫在 chip 上，得改 `hooks/pane-svg.ts` 的 `askSvg`（`AskIn.remote` 加一態，例如 `'refused'`，`paneParts` 的 `remoteOpening` 旁再傳一個旗標）並在 `hooks/pane-lang.ts` 加字（`Word` 是 `ZH` 的鍵，`say` 只收它）。兩檔都不在 A 組的 owns，`## 共用介面` 也沒有它們。
- 所以 Task 2 改用 `$.ui.toast`（`openStation` 已用，`hooks/pane.ts:719`），原因的字表放在 `hooks/pane.ts`（`REMOTE_BUSY`、`REMOTE_NONE`，各有 zh/en/both）。每按一次被拒就跳一次 toast，debug log 照舊只記一次。
- 若 index 想讓原因真的畫在 chip 上：把 `hooks/pane-svg.ts`、`hooks/pane-lang.ts` 加進 A 組的 owns，Task 2 改成 chip 畫一個被拒的狀態、字搬進 pane-lang，再重寫 Task 2。
- Task 3 的紀錄檔 `.fankeel/build/task-20261119T011018/pane-desktop.md` 是 build 產物，不在任何組的 owns；lint 沒報。pane-30／pane-21 的關檔或改寫由 land 做（這兩個 TODO 檔不在任何組的 owns）。
