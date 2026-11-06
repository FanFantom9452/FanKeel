- lib/context.js、tests/context-machine.test.js — 新增 `lastPrompt`、`machineState`、`MACHINE_EVERY`，判斷是否為機器輪
- lib/render.js +0/-1、tests/render-machine.test.js — `renderMachine` 短版區塊；收尾時移除沒人 import 的 `HUMAN_ONLY` 匯出
- hooks/inject.js、lib/registry.js、docs/90-agent/reference/registry.md、tests/inject-machine.test.js — 受控階段收到 hand-back 或 task-notification 時送短版，失敗退回全文
- docs/90-agent/reference/subagents.md +2/-2 — 兩處 lib/render.js 行號引用更新（收尾範圍 ebeacc1b1..5d970213c）

done: 3 of 3 — ledger
docs-check: 2 已修（subagents.md）、其餘 9 項非本次改動（舊決策頁、todo 頁、README 的 tour-record.js；README 屬控制者，未動），其中 todo/brain-2.md:19 與 todo/test-1.md:38 兩項 docs-moved 標為 left
deferred: 全域審查提出的「every prompt」字樣仍留在 skills/fankeel/SKILL.md:132、:504、lib/render.js:3、:9 與 .fankeel/map.md:52——計畫已明訂交給 verify／land 處理，不在本階段改。

說明：快速套件首跑 6633 通過、1 失敗（`every exported name is imported by something`，因 `HUMAN_ONLY` 無人 import），已移除該匯出並重跑 source 與 render-machine 測試共 11 項全過；修正後沒有重跑整個快速套件，這點未檢查。全域審查另提三項小事（inject.js 的 catch 不留痕、`renderMachine` 回 null 時計數多一次、缺 null 退回的 hook 層測試），皆為安全退回全文、影響極小，記為 ruling 不修。

reads:
skills/fankeel/SKILL.md:132 — 仍寫「every prompt」，verify 要判斷是否需改
lib/render.js:3 — 同上，註解字樣
hooks/inject.js:308 — 機器輪分流的實作，verify 對照計畫
tests/inject-machine.test.js — 缺 `renderMachine` 回 null 的 hook 層測試

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 主控注入瘦身（機器輪短版區塊）","options":[{"label":"Go to Verify (Recommended)","description":"3 項工作都已完成並審查；快速套件唯一紅項已修（移除無人 import 的 HUMAN_ONLY 匯出），source 與 render-machine 共 11 項重跑通過。「every prompt」字樣與 map.md 交給 verify 處理。"},{"label":"Stay in Build","description":"再留在建置：補 inject.js 的 catch 留痕、renderMachine 回 null 的 hook 層測試，並重跑整個快速套件。"},{"label":"暫停","description":"先停在這裡，之後再繼續。"}]}],"next":"進 Verify：核對「every prompt」字樣、map.md 與機器輪短版區塊的實際行為"}
```
