# audit — TODO 全表盤點 11-08 (2)

node scripts/docs-check.js
這輪造成的失效引用：`improvement-brief.md:992`（`SKILL.md:343` 不再是 `## Task memory`），已修成 :290。其餘 12 條不是這輪要修的：三條 [decision] 的 SKILL.md 行號超出檔尾是歷史紀錄；三條 [plan] 在 land 封存的計畫裡；`docs/README.md:422` 講封存的舊工作；兩條 long-sentence、兩條 bare-code 是更早就有的。

node scripts/residue.js
13 條未決定路徑：這輪的 7 份計畫與判官紀錄 land 處理；`.claude/`、`.fankeel/cards/`、`.playwright-mcp/` 是這輪之前就有的；另兩份判官紀錄是別的 session 的。已合併的 worktree：2 個乾淨、2 個不乾淨，清理是刪除，land 另外問。

knip · deptry：沒跑。這輪沒有增減套件。
docs-audit：上次 2026-11-01，未滿 14 天，深度掃描沒跑。

- docs/90-agent/reference/station.md:716 — 寫 gate 分頁的問題在側欄；實際是單欄（gate-frame.css:5）。已修。
- skills/fankeel/SKILL.md:186-189 — gate 表沒有 `，<決定>？`，選項寫「one sentence」；驗證器要決定句與 100 字上限（lib/handoff.js:249, :322）。已修，主 skill 37970 bytes。
- skills/fankeel-design/SKILL.md:245 — board 分類少了 `fk:step`、`fk:gate`（lib/board-look.js:11）。已修，16893 bytes。

adversary：一個 reviewer，打掉上面三處，其餘（gate-layout.md、pipeline.md、Chartroom README、spec 的 lane 與 fork 檢查）成立；它沒有跑測試。
prompt lens：none，這次沒有讀注入規則的引用來源。
routed:
- Ready — 手機細節按鈕補 click 測試（新）
- Ready — brief 測試又綁回路徑長度（新）
- 整套變快那條 TODO 維持開著：4 分鐘內與連續三次全綠都沒達成。
- statusLine 用量那條 TODO 維持開著：探針還沒跑。
clean: memory-check 9 條索引一致；input-check 沒有新項目；todo-check 49 條全部解析；skill-size、skills 測試 124 過。

```json gate
{"questions":[{"header":"Audit→Land","question":"Audit -> Land | fankeel : TODO 全表盤點 11-08 (2)，這些發現與處理方式定案嗎？","multiSelect":false,"options":[{"label":"Go to Land (Recommended)","description":"三處不實文件已修並提交，兩個缺口已記 TODO；進 land 發版，合併與刪除仍會停下來問。"},{"label":"Stay in Audit","description":"沒有待決的事：這輪造成的發現都已修或已記 TODO。"},{"label":"暫停","description":"next 設為「audit 已完成，回來進 land，statusLine 實測待跑」。"}]}],"next":"audit 已完成，回來進 land，statusLine 實測待跑"}
```
