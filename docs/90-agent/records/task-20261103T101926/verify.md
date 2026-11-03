# TODO 全表盤點 — verify（第二輪）

結論：七條 stamp 的改動沒問題，但 1h cache write 那一條的結案結論站不住，應回 build 改寫，而且不要在 land 結案。使用者上一輪選了留在 verify，我依此派了 adversary，再派 opus 的 reviewer 確認，兩條都被確認。

```
$ node scripts/suite.js --session 20dc4607-3ea2-4f69-9b53-5e0ab789b3cd --fast
suite: 6234 pass, 0 fail @ cfcffe6d

$ node scripts/usage-compare.js --before 2026-10-13..2026-10-19 --after 2026-10-27..2026-11-02
1h cache write share of usd  28%   15%
sessions                     4307   89

$ git diff c9414b46~1 d05f9033 --stat
7 files changed, 7 insertions(+), 7 deletions(-)
```

- 七條 Blocked 條目的 stamp 只從 2026-11-01 改成 2026-11-03，沒有夾帶別的 — held（adversary 用 `git diff -U0` 獨立確認）
- 「主對話 1h cache write 佔 29%」的結論：完成標準兩半都已成立 — did not hold。結論說「三次量測都在降 28% → 18% → 15%」，但同一條目自己寫了 session 數 4307 → 475 → 89、總花費 $2705 → $2739 → $921，「分母又變了，不歸因」。28% 只有一個基準，18% 與 15% 各自對它量，兩個後段週也互相不可比，所以這不是趨勢，也無法證明 10-20 的措施有效。docs/90-agent/todo/spend-6.md:25 → build
- verify 上一輪的「逐字相同 — held」只確認條目抄對了工具輸出，沒有檢查輸出是否支持結論 — did not hold，已在本輪更正
- docs: none。docs-check 仍列 5 條早於本次的舊問題（reference/subagents.md 行號移動、model-3.md:12、judge-6.md:18 與 notify-2.md:18 的 bare-code）
- fixed here: none
- adversary: 派了 1 個 sonnet（reviewer）與 1 個 opus 確認；結論行「完成標準已成立」被擊破 → build。未檢查：adversary 沒重跑 suite 與 usage-compare，也沒開 subagent transcripts；89 個 session 是真實用量還是缺 log，無人查證。

reads:
- docs/90-agent/todo/spend-6.md — 改寫 2026-11-03 結論（約 :25），或決定不結案
- .fankeel/build/task-20261103T101926/verify.md — 本份驗證紀錄

```json gate
{"questions":[{"header":"Verify→Build","question":"Verify -> Build | fankeel : TODO 全表盤點","options":[{"label":"Back to Build (Recommended)","description":"把「主對話 1h cache write 佔 29%」的結論改成只記三次佔比、註明分母不同無法歸因，並保持 blocked 不結案；其餘七條 stamp 已通過。"},{"label":"Stay in Verify","description":"不同意被擊破的那一行，想自己再看證據；若要照現有結論直接進 land 結案，請在這裡說明。"},{"label":"暫停","description":"先停在 verify；next 會設成「回 build 改寫 1h cache write 那一條的結論」。"}],"multiSelect":false}],"next":"回 build 改寫 1h cache write 那一條的結論，保持 blocked 不結案"}
```
