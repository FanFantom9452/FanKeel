# Audit：自有圖引擎 Phase 1

```
node F:/ymlab/fankeel-dist/scripts/docs-check.js
7 references that no longer resolve:
  gone: docs/README.md:415  names scripts/tour-record.js  [reference]
  past-end: docs/03-decisions/2026-09-04-stage-division-design.md:85  skills/fankeel/SKILL.md:906-913 but the file ends at 746  [decision]
  past-end: docs/03-decisions/2026-09-05-anchor-tiers-design.md:23  skills/fankeel/SKILL.md:916 but the file ends at 746  [decision]
  moved: docs/90-agent/todo/brain-2.md:19  lib/render.js:796 does not hold `BRIEF_MAX`  [todo]
  long-sentence: docs/03-decisions/2026-11-03-preanswered-gate.md:16  a sentence 185 columns wide, 160 at most: split it  [decision]
  bare-code: docs/90-agent/todo/judge-6.md:18  "30421c7e" stands where its name should be  [todo]
  bare-code: docs/90-agent/todo/notify-2.md:18  "a233443d" stands where its name should be  [todo]
（全為本次之前既有，沒有一項指向 lib/diagram 或本次文件）

node F:/ymlab/fankeel-dist/scripts/residue.js
  .claude/worktrees/…、.fankeel/build/2026-09-*/… … and 1397 more, not listed
（既有殘留，與本次無關）

knip --dependencies · deptry
knip not installed / deptry not installed

node F:/ymlab/fankeel-dist/scripts/docs-audit.js
39 reference documents have fallen behind …（皆為 lib/stages.js 等舊變更，不含本次頁面）
144 documents are missing from docs/README.md: docs/90-agent/plans/2026-11-06-diagram-guarantees.md …
130 pairs … （上次深掃 2026-11-01，未滿兩週，本輪不逐對讀）
```

本次範圍內的發現（worst first），全由對抗審查者讀程式找出、我核對 scripts/station.js:881 屬實：

- docs/03-decisions/2026-11-06-diagram-guarantees.md:27 — 說 `ok` 決定收不收編輯；實際 `ok` 只決定 gate 頁畫不畫圖（scripts/station.js:881），編輯由 `BatchError` 擋 — 已修，04fa1306
- lib/board.js:150 — 同一句錯誤理由的註解 — 已修，04fa1306
- docs/99-archive/2026-10-20-chartroom-board-design.md:29 — 畫圖流程已不是現行程式，取代註記補上 — 已修，04fa1306
- docs/90-agent/reference/station.md:726、:737 — 補上 lib/diagram 換行量字層與六個 `warn` 幾何代碼 — 已修，04fa1306（並把整檔誤轉的 CRLF 還原成 LF）
- docs/03-decisions/2026-11-06-diagram-guarantees.md:10 — 指向的兩份判官紀錄未追蹤，HEAD 裡連結是斷的 — land 一併 commit
- docs/README.md — 決定頁與判官兩列索引只在工作區，該檔另含鄰居未提交的變更 — land 處理
- docs/90-agent/plans/2026-11-06-diagram-guarantees.md — 未追蹤；所列檔案全在 HEAD，計畫已落地 — land 封存

adversary: 1 個 opus reviewer，推翻決定頁「ok 決定收不收編輯」的理由；其餘為不完整。
prompt lens: none
routed: ready — 圖字寬測試補 @ % emoji（docs/90-agent/todo/diagram-1.md，e317ef92、de156d38）
clean: docs/02-architecture/layout.md（lib/diagram 列）、agents/fankeel-render-reviewer.md:36、scripts/render.js:14-17、skills/fankeel-design/SKILL.md:235、決定頁 14-19 行字寬表對 measure.js:11-19
未檢查：`outside-bounds` 在 `fitBounds` 之後是否還能觸發；決定頁 :31「target of 4」是否在 scene.js 成立。diagram 測試 29 通過、0 失敗（修正後重跑）。

```json gate
{"questions":[{"header":"Audit→Land","question":"Audit -> Land | fankeel : 自有圖引擎 Phase 1（量測、換行、I1–I7）","options":[{"label":"Go to Land (Recommended)","description":"接受這份清單：四處文件錯誤已修（commit 04fa1306），@／% 字寬測試缺口開成待辦「圖字寬測試補 @ % emoji」；land 要 commit 兩份判官紀錄、封存計畫、處理 docs/README.md 索引兩行，並發 minor 版。"},{"label":"Stay in Audit","description":"沒有待決的問題；若要再查 outside-bounds 能否觸發或 target of 4，選這個說。"},{"label":"暫停","description":"next 設為：audit 已修四處文件並開待辦，等你決定進 land。"}],"multiSelect":false}],"next":"audit 已修四處文件並開待辦，等你決定進 land。"}
```
