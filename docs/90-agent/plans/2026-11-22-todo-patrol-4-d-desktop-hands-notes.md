# D desktop-hands — notes for the plan session

1. station-redesign 的 index 與 design：`docs/90-agent/plans/2026-11-19-station-redesign-index.md`、`docs/90-agent/plans/2026-11-19-station-redesign-design.md`。fd11d9dcc 的 commit 訊息寫著「k 與 l 的計畫、索引和 design 留在 plans，等兩個 Task 3 做完一起歸檔」。這輪封存 k-ready 與 l-bundle 之後，plans 裡只剩這兩頁。它們不在任何一組的 owns 裡，所以本計畫沒有封存它們。要收的話，請把它們加進 D 列 owns。三個 task 的 `Modify:` 都已經是 3 個，到了 `FILE_CAP`，所以這兩頁要等 Task 1 與 Task 3 都過了以後另外收，例如放進收工清單。
2. 十步清單的第 10 步原文說「改回 build 修 hooks/pane.ts」。`hooks/pane.ts` 不在任何一組的 owns 裡，所以這一輪改成開 TODO（Task 2 第 3 步）。如果使用者當場想修，就要另開一組，或改 index。
3. 為了塞進 `FILE_CAP` 3，這一版把三個 task 照使用者手上的結果重新切開。Task 1 是第 1-7 步，管 pane-21 與 l-bundle 和它的 notes。Task 2 是第 8、9 步，管 users.md、pane-30 和 `desktop-hands.md`。Task 3 管 k-ready 和它的 notes，以及 station-ui-21。三個都是 `Dispatch: user`：Task 3 要等使用者在 Task 2 的結果，排成 user 才不會被 `ledger.js ready` 提早列出（`skills/fankeel-plan/SKILL.md:333-338`）。
