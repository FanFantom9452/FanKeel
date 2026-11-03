# TODO 全表盤點 — build

- docs/90-agent/todo/spend-6.md +4/-0 — 補 11-03 重量（1h cache write 佔比 28% → 15%）與結論，完成標準兩半都已成立
- docs/90-agent/todo/{station-70,audit-1,build-1,docs-1,foreign-1,model-4,security-1}.md 各 +1/-1 — Blocked 條目的 stamp 改為 2026-11-03

done: 4 of 4 — ledger（四個 task 全完成，分三個 commit 加 spend-6 一個）
docs-check: 0 fixed and 5 left — 都是本次未動的頁面（subagents.md、model-3.md、judge-6.md、notify-2.md），早於這次 build，未處理。
todo-check：31 條，所有連結皆通；version 0.154.0 一致。

說明：四個 task 都只改 `.md`，沒有派 reviewer，由我逐一讀過 diff（已記為 Ruling）；沒有改 code，故未跑 `suite.js --fast`。spend-6 已寫好結論但尚未 `todo.js done`，結案留給 land。

hands: none

reads:
- docs/90-agent/todo/spend-6.md — land 要用 `todo.js done` 結案的條目，先確認結論段落
- .fankeel/build/task-20261103T101926/build-g1.md — 四個 task 的完成紀錄與 Ruling

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : TODO 全表盤點","options":[{"label":"Go to Verify (Recommended)","description":"4 個 task 全部完成：「主對話 1h cache write 佔 29%」補上 11-03 重量與結論，七條 Blocked 蓋上今天的章，共四個 commit；只改文件，未跑 suite，docs-check 剩 5 條舊的未處理。"},{"label":"Stay in Build","description":"想改該條結論的寫法，或要動 docs-check 剩下那 5 條舊的 finding 時留在這裡。"},{"label":"暫停","description":"先停在 build；next 會設成「進 verify 檢查 1h cache write 結論與七條 stamp 的 commit」。"}],"multiSelect":false}],"next":"進 verify 檢查 1h cache write 結論與七條 Blocked stamp 的四個 commit"}
```
