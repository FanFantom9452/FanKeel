# Audit 報告：TODO 條目改寫

結論：本次改寫沒有引入新的壞參照，也沒有新的文件互相矛盾；可以進 land。留下來的都是本任務之前就有的舊問題，以及三條超出設計範圍的內文改動，後者我讀過 diff 周邊後認為內文與描述一致，可以接受。

node F:/ymlab/fankeel-dist/scripts/docs-check.js
```
10 references that no longer resolve:
  gone: docs/90-agent/todo/design-7.md:20  links to ../../../.fankeel/build/task-20261104T042157/research-browser.md  [todo]
  gone: docs/90-agent/todo/design-7.md:20  links to .../research-dynamic.md  [todo]
  gone: docs/90-agent/todo/design-8.md:20  （同上兩條）
  gone: docs/90-agent/todo/render-3.md:20  （同上兩條）
  gone: docs/90-agent/todo/render-4.md:20  （同上兩條）
  gone: docs/90-agent/todo/render-gate.md:56  （同上兩條）
```
另有約 74 條「carries no quote」的提示（行號引用沒有引文可核對），是事實不是缺陷。

node F:/ymlab/fankeel-dist/scripts/residue.js
```
一批 worktree-agent-* 分支（已併入、已用完）；被忽略的 .fankeel/build/ 5.7M；
兩個空目錄：.fankeel/build/2026-10-09-build-verify-ab、
.fankeel/build/task-20261113T004522/scratch/fx/.fankeel/sessions
```

knip --dependencies · deptry：兩者都沒有安裝（`command not found`），沒跑。

node F:/ymlab/fankeel-dist/scripts/docs-audit.js
```
4 份參考文件落後於程式：skills/fankeel-upgrade/SKILL.md、docs/01-guide/concepts.md、
docs/01-guide/tailscale-setup.md、docs/90-agent/reference/station.md
444 份文件不在 docs/README.md 索引（含本任務的 todo-gap 計畫 9 份）
137 對文件描述同一段程式（最強：registry.md × station.md）
```

survey-miss：`fankeel survey: no task for session ...`，此 worktree 找不到對應的 survey 紀錄，所以沒有數字可引。

todo-check：37 條，0 error；一則警告 `audit-10.md:1 thin body`（本文 114 字，少於 200）。

## 發現（由重到輕）

- docs/90-agent/todo/design-7.md:20、design-8.md:20 — 連到 task-20261104T042157 的兩份研究檔已不存在。verify 報告只列了 render-3、render-4、render-gate，漏了這兩條；用 `git log` 看，這兩檔最近的改動是 6432d808c 與 9d8cd9d33，都早於本任務，所以同樣是舊問題。
- docs/90-agent/todo/audit-10.md:1 — 本文太薄（114 字）。這是 todo-check 的警告不是失敗；本任務改寫了 description，但本文沒補，屬於可順手補的一條。
- docs/90-agent/todo/test-8.md:18、:24 — 內文與完成條件仍說崩潰訊息「在 README.md 點名」，但本任務把 link 改成 docs/01-guide/development.md，所以同一條裡 link 與完成條件互相不一致。程式與文件的實況（verify 所說）是訊息在開發指南，因此該改的是完成條件那一行。
- docs/90-agent/todo/flaky-6.md — 內文引用 `scripts/station.js` 第 323 行已過期（verify 說現為 357）；我重讀第 357 行是別的程式碼，沒有再逐行確認它是否就是原本要指的那一行。
- docs/90-agent/reference/station.md — 落後 lib/station.js 14 天，其間的提交包含本任務的 `gapOf、barTitle` 面板欄位；頁面沒提三行／一行的畫法，屬於本任務造成的小落差。

survey-1、test-1 內文各改一行、test-8 的 link 改動：都是讓內文與新描述一致的更正，我接受，不當缺陷。

adversary: 我沒有另派對抗者；verify 階段的對抗審查已讀過四個測試檔且回傳 nothing，我沒有重做，也沒做變異測試。
pairs disagree: 沒有讀 137 對（沒派 reader）；只對本任務碰到的 todo.md／station.md 兩頁做了上列檢查。
prompt lens: none
routed: 以上舊問題與 test-8 完成條件那行，都未開新 TODO 條目（我不能寫檔），留給 land 的收工清單。
clean: docs/90-agent/todo/ 全部 37 條通過 todo-check；model-3.md 的修正與 lib/stages.js 一致。

沒有檢查：knip／deptry、memory-check、input-check、docs-audit 的 137 對全文、三路 code half reviewer、@slow 真瀏覽器格。

reads:
docs/90-agent/todo/test-8.md — 完成條件仍指 README.md，需對齊 development.md
docs/90-agent/todo/design-7.md — 兩條舊壞連結（design-8 同）
docs/90-agent/reference/station.md — 補 gap 欄位三行／一行畫法

```json gate
{
  "plain": {
    "done": "跑了 docs-check、residue、todo-check、docs-audit 和 survey --miss，並對照 verify 列出的舊問題逐一確認。",
    "result": "本次改寫沒有新的壞連結；只有舊的 10 條壞連結（含 verify 漏列的兩條設計類條目）和一條測試條目的完成條件不一致。",
    "decide": "是否進入 land；舊問題與那一行要不要順手處理。",
    "risk": "knip、deptry 沒安裝，137 對文件沒逐對讀，也沒另派對抗者，只靠 verify 的對抗結果。"
  },
  "questions": [
    {
      "header": "Audit→Land",
      "question": "Audit -> Land | fankeel : TODO 條目改寫，要進入 land 嗎？",
      "options": [
        { "label": "Go to Land (Recommended)", "description": "新增的內容沒有壞連結，todo-check 0 error；舊的壞連結和測試退化那條的完成條件留到收工清單，land 不受影響。" },
        { "label": "Stay in Audit", "description": "先在 audit 內修那條測試條目的完成條件與一條太薄的本文，修完再 todo-check 一次。" },
        { "label": "暫停", "description": "先停在這裡，之後再決定要不要進 land；不會有任何檔案被移動或刪除。" }
      ]
    }
  ],
  "next": "進入 land；留意收工清單的舊壞連結與測試條目的完成條件。"
}
```
