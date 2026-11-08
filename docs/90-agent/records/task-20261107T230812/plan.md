# plan — TODO 全表盤點 11-08 (2)

index: docs/90-agent/plans/2026-11-08-patrol2-index.md
spec: docs/90-agent/plans/2026-11-08-gate-board-design.md

| group | plan | tasks | lint |
|---|---|---|---|
| A gate | docs/90-agent/plans/2026-11-08-patrol2-a-gate.md | 6 | spec §4–§8 promises only（B、D 的） |
| B board | docs/90-agent/plans/2026-11-08-patrol2-b-board.md | 9 | 1 刻意保留：Task 8 讀 Task 6 寫的 lib/board.js，用來排順序 |
| C skill | docs/90-agent/plans/2026-11-08-patrol2-c-skill.md | 2 | clean |
| D docs 與 TODO | docs/90-agent/plans/2026-11-08-patrol2-d-docs.md | 5 | clean |
| E suite | docs/90-agent/plans/2026-11-08-patrol2-e-suite.md | 9 | clean |

合計 31 個 task。五組之間沒有共用的 Modify/Test 路徑。

build order: A、B、C、D 同時；E 等 A、B、C 落地後先量測再拆檔（>90 s 拆檔、單一 >90 s 測試移 nightly、ab-build-verify <60 s、drift 量測列在 Task 1）。

constraints: 每個 task 最多 3 個 Modify；只維持綠燈的套件不列入 Files；B 碰到 Files 外的測試就 BLOCKED；E 不拆 A、B、C 列出的測試檔。

build 時要注意：
- A 的 Task 2→3→4 都改 gate-frame.js 且依序接用前一個的函式，Task 5→6 同理（mobile.js / mobile.css）；ledger groups 把六個排成一組，build 照計畫順序逐一跑，不平行。
- A 的手機「細節」點擊分支（mobile.js:2170-2180）沒有點擊測試，留給 verify 實點。
- D 的 Task 5 是 user task：若 `claude -p` 的輸出沒有 context_window，需要你在互動 session 實測一次 statusLine。

review: 五份計畫各一個 reviewer，找到的缺口都已修回計畫。

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : TODO 全表盤點 11-08 (2)，照這五組計畫開工嗎？","multiSelect":false,"options":[{"label":"Go to Build (Recommended)","description":"核准 patrol2-index 與五組 31 個 task；A、B、C、D 同時做，E 最後量測拆檔。"},{"label":"Stay in Plan","description":"沒有待決的事：五份計畫都已審過並修好。"},{"label":"暫停","description":"next 設為「plan 已寫好，回來核准後進 build」。"}]}],"next":"plan 已寫好，回來核准後進 build"}
```
