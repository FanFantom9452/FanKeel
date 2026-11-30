---
label: retro
title: slimmer、retro｜被拒會重提
description: 現在：audit 已把使用者拒絕的提議記在 audit 的 rejected 紀錄，下次不再提；slimmer 與 retro 沒有這種紀錄。 缺什麼：slimmer 的 merge、刪除提議與 retro 的 skill 修改 diff 在 gate 被拒後沒有寫下來，下一次派出時不知道。 不補會怎樣：同一條被拒的刪減或修改可能每次都再提一次；目前沒有重複發生的證據，優先序低。
state: done
done:
  at: 2026-11-15
  sha: b4369e68c
  disposition: done
  session: f0fcb7d0-cee6-4084-8d3c-593439307a36
---

來源：docs/99-archive/2026-11-14-land-log-design.md 第 3 節最後一條。audit 被拒紀錄這輪只做 audit（scripts/docs-audit.js 的 --reject 與 `.fankeel/audit.json` 的 rejected），slimmer 與 retro 有同樣的缺口，設計時決定另開這條。`agents/fankeel-slimmer.md` 的 Refuse 段要使用者核准才刪記憶檔或合併，但被拒的 merge 與刪除沒有地方記；`agents/fankeel-retro.md` 的 diff 在下一個 gate 被拒後同樣沒有紀錄，下一次 retro 讀到同樣的對話又會提同一塊。要變成：兩個 agent 被拒的提議寫進一份紀錄（可沿用 audit 的 rejected 欄位與 --reject，或各自一份），session 派出它們時把紀錄放進 brief，不再提同一條。優先序低，目前沒有重複發生的證據。
完成條件：slimmer 與 retro 被拒的提議各自寫進一份紀錄，下次派出時 brief 帶著它，有測試或檢查釘住同一條不再出現。

2026-11-15 task-20261115T061851：新增 `scripts/rejected.js`（`add`／`filter`／`list --agent retro|slimmer`），被拒的 diff hunk 與 `needs approval:` 行記在 `.fankeel/rejected.json`，鍵照 `scripts/docs-audit.js` 的 `rejectKey`。派 retro 的兩條路都接上：`skills/fankeel-land/SKILL.md` 匯出後那段與 `skills/fankeel-retro-all/SKILL.md` 第 2 步，prompt 都帶 `rejected.js list --agent retro` 印的區塊；land 在 `改進建議` 前、retro-all 在彙整報告歸檔與問之前先 `filter`，被拒的 hunk 交 `add`。`skills/fankeel-init/SKILL.md` 第 7 步派 slimmer 時同樣三步；兩個 agent 檔寫明 brief 的 `rejected earlier` 區塊。`tests/rejected.test.js` 釘住被拒的同一條不再出現在下一次回傳，也釘住三個 skill 裡三步的順序。完成條件由此滿足，關條目留給 land。

## 驗收證據

2026-11-30 實跑輸出（retro-2.txt，83 行，末 40 行）：

```text
  ...
# Subtest: the slimmer's needs approval: lines are the shape rejected.js records
ok 8 - the slimmer's needs approval: lines are the shape rejected.js records
  ---
  duration_ms: 0.3481
  type: 'test'
  ...
# Subtest: init step 7 sends the slimmer with the list, filters before the gate and adds what was turned down
ok 9 - init step 7 sends the slimmer with the list, filters before the gate and adds what was turned down
  ---
  duration_ms: 0.755
  type: 'test'
  ...
# Subtest: the retro reads the rejected earlier block and names the filter and add steps
ok 10 - the retro reads the rejected earlier block and names the filter and add steps
  ---
  duration_ms: 0.6116
  type: 'test'
  ...
# Subtest: land sends the retro with the list, filters before 改進建議 and adds what was turned down
ok 11 - land sends the retro with the list, filters before 改進建議 and adds what was turned down
  ---
  duration_ms: 0.616
  type: 'test'
  ...
# Subtest: retro-all sends each retro with the list, filters the report before the gate and adds what was turned down
ok 12 - retro-all sends each retro with the list, filters the report before the gate and adds what was turned down
  ---
  duration_ms: 0.6478
  type: 'test'
  ...
1..12
# tests 12
# suites 0
# pass 12
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 240.1604
```

## 完成紀錄

被拒的 retro hunk 與 slimmer 提議記在 .fankeel/rejected.json，land、retro-all 與 init 派出時 brief 帶著它，不再提同一條。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-15-f0fcb7d0)

- commit 1648d2213
- commit ca8cbaf52
- commit b4369e68c
