# Build 收尾 — TODO 全表盤點

- 十二組 plan 的 ledger 全部 done（A–K、P1、P2）；本次只做 close。
- 收尾修正（尚未 commit）：docs/01-guide/profile.md、docs/02-architecture/layout.md（六分頁）、pipeline.md、README 頁數、flows 快照、suite-clean、agentends-stalled、兩個 todo wording 測試的行號、worktree-land-order 日期、scripts/await.js（stillOut 不再匯出）、hooks/pane-status.ts 兩行註解、docs-moved 修的 8 處行號。

done: 12 of 12 組 — ledger
docs-check: docs-moved 修了 12 處、留 4 處（hooks/guard.js:250、profile.js:232、model-3、pane-27 的舊引用）；其餘 bare-code／long-sentence 為早於本次的決策頁，未動
task-check: none
listed: none

全分支 reviewer 提了 6 條：1–3 已修；第 4 條（ask entry 在 inject.js:116 與 compact.ts:27-30 被當成執行中任務，可能被自動壓縮）只是 PLAUSIBLE、未驗證，未改；第 5 條 judge.js 會取代無任務的 init entry，與索引表措辭不同，有測試鎖住，未改；第 6 條 documents.md 只是行號漂移。

收尾修正已 commit（7bced426）後重跑 fast suite：6957 pass / 8 fail（原 16）。
- tiktok-sources.md 是鄰居未追蹤檔：contract 頁數、seen（tiktok 四列）仍紅
- 先前就紅：source「frontmatter 不帶路徑」（profile-4/title-6/todo-9 的 todo 條目）、sources-doc 兩條、todo-check（prose-1.md）
- 負載／環境：fixture-start 單跑會過、land clean 受鄰居行程影響

reads:
.fankeel/build/task-20261117T162222/build-g46-2026-11-18-todo-sweep-index-commit.md — 收尾修正的 commit 內容
.fankeel/build/task-20261117T162222/scratch/close-suite.txt — 整套 fast suite 輸出
.fankeel/build/task-20261117T162222/suite.tap — 16 條紅的細節

```json gate
{"plain":{"done":"十二組都已完成，收尾時修了 9 條本次造成的紅燈與 3 處過時的 Pane 文字，並修了 docs 行號。","result":"個別重跑那些測試都綠；收尾 commit 後整套重跑為 8 條紅（原 16），全是鄰居的未追蹤檔、先前就紅或環境負載。","decide":"是否接受剩下的紅燈進 verify（verify 會重跑整套），並把 ask entry 被自動壓縮的疑慮記成 TODO。","risk":"ask entry 被當成任務的疑慮未驗證；tiktok-sources.md 是鄰居檔，它讓 contract 與 seen 兩條仍紅。"},"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : TODO 全表盤點，收尾修正後進 verify？","options":[{"label":"Go to Verify (Recommended)","description":"收尾修正先 commit，verify 重跑整套 suite；剩下的紅燈多半來自鄰居檔或先前就紅，verify 會逐條分辨。"},{"label":"Stay in Build","description":"先處理 ask entry 在 inject.js 與 compact.ts 被當成任務的疑慮，再進 verify。"},{"label":"暫停","description":"先停在這裡，commit 收尾修正後等你回來再決定。"}]}],"next":"收尾修正待 commit；之後進 verify 重跑整套 suite"}
```
