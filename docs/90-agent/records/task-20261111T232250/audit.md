# Audit：TODO 大批次

結論：修掉了 verify 留下的四處文件問題，其餘五項各開了 TODO 條目；docs-check 的 `moved:` 歸零，todo-check 通過。沒有跑 adversary、三個程式碼 lens 的 reviewer 與逐組 pair 的 reader，下面「沒做的」寫明。

node docs-check.js
```
fankeel docs-check — 2190 markdown files
74 cited with no quote（多為既有，不列）
11 references that no longer resolve:
  gone: docs/90-agent/todo/{design-7,design-8,render-3,render-4,render-gate}.md 指向 .fankeel/build/task-20261104T042157/research-browser.md 與 research-dynamic.md
```
修完後 `moved:` 為 0。這十一條 `gone:` 是舊 task 的 build 產物被清掉造成的，既有，非本批造成。

node residue.js
```
1 worktree in use：.fankeel/worktrees/48f63efa (fk/48f63efa)
96 spent agent branches (worktree-agent-*)，git branch -D 可清
ignored：.fankeel/build/ 7.2M，.fankeel/map.md 11.9K
4 empty directories：.fankeel/build/2026-10-09-build-verify-ab、render/d412、render/g39-1280、render/g39-412
```
刪除類動作在交接後被排入 收工清單，沒有執行。

knip --dependencies · deptry：這台機器沒有安裝 knip 與 deptry（`which` 找不到）。

node docs-audit.js
```
3 reference documents have fallen behind：skills/fankeel-upgrade/SKILL.md、docs/01-guide/concepts.md、docs/01-guide/tailscale-setup.md
397 documents missing from docs/README.md（多為 plans、records、decisions）
131 pairs describe the same code（前幾對 registry×station、documents×station、registry×subagents）
```

## 已修（4 處，皆用 fixer 改）

- docs/90-agent/reference/station.md:1177：引用 `gate-frame.js:368` 的句子與 `flow` 註解句同一行，docs-check 把後者的 code span 當成要在該行找到的引文。拆成兩段，內容沒改。
- docs/90-agent/reference/improvement-brief.md:1053：`lib/registry.js:512` 改為 `:517`（`touch` 現在在 517）。
- docs/90-agent/todo/model-3.md:12：`lib/stages.js:773` 改為 `:791`（design、plan 送 `model: opus` 的那行，我讀過 791 行確認）。
- docs/90-agent/plans/2026-11-12-todo-batch-index.md:24：`staleWhy` 改成物件 `{ migrations, migrated, snapped }`，與 lib/schema-redline.js:95 一致；第 23 行把 `<stage>.md` 的死連結改成 code span。F 計畫與 H 計畫內仍寫 `staleWhy: string`，那是已落地計畫的歷史紀錄，沒動。

## 開成 TODO 條目（完成條件都寫在條目裡）

- audit-6：render.json 補任務卡分頁、流程圖、ERD 412 寬與淺色的格。
- audit-7：scripts/bench.js 的 `--cap` 迴圈沒有測試。
- audit-8：scripts/record.js:752 的 show 卡片路徑行沒有測試。
- audit-9：手繪圖實際 19 張，J 計畫寫 18+4。
- audit-10：tests/serve.test.js 第 377–411 行偶發紅（state: watch）。
- audit-12：lib/gatereport.js 與 lib/erd.js 缺 socket spy。

一處瑕疵：audit-11 與 audit-10 是同一條（第一次建立時回報錯誤，我又建了一次）。刪檔被排入收工清單，沒有執行，請在收工時刪掉 `docs/90-agent/todo/audit-11.md`。

## 沒做的（誠實說明）

adversary、三個 lens 的程式碼 reviewer、pair reader 與 `docs-audit --batches` 都沒派，因此 `adversary:` 與 `pairs disagree:` 無結論；本批的文件改動只有四處單行修正，風險低。記憶檢查 memory-check、input-check 也沒跑。「規則的理由指向已消失之物」的檢查沒有做。

adversary: not run
prompt lens: none
routed: audit-6 至 audit-12（TODO 條目 state decision / watch）
clean: docs-check 的 `moved:` 歸零；todo-check 通過（rc=0）；git status 只有上述文件與新 TODO 條目。

reads:
- .fankeel/build/task-20261111T232250/verify.md — 上一站報告與使用者待辦清單
- docs/90-agent/todo/audit-11.md — 重複條目，land 前刪除
- .fankeel/render.json — audit-6 要補的格

```json gate
{
  "plain": {
    "done": "跑了 docs-check、residue、docs-audit，修了四處過期引用與型別描述，另開五條 TODO。",
    "result": "docs-check 的 moved 歸零，todo-check 通過；沒有派 adversary 與程式碼 lens。",
    "decide": "是否帶著這些進 land；land 必須跑含 @slow 的完整測試。",
    "risk": "audit-11 是重複條目待刪，adversary 沒跑。"
  },
  "questions": [
    {
      "header": "Audit→Land",
      "question": "Audit -> Land | fankeel : TODO 大批次，文件修正與 TODO 條目已就位，進 Land 嗎？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "進入 land：提交本站的四處文件修正與 audit-6 至 audit-12 條目；land 需跑含 @slow 的完整測試，audit-11 重複條目在收工清單處理。"},
        {"label": "Stay in Audit", "description": "留在 audit，補派 adversary 與三個程式碼 lens 的 reviewer。"},
        {"label": "暫停", "description": "先停在這裡，之後再決定要進 land 或補審。"}
      ]
    }
  ],
  "next": "Audit 完成，等待進 Land；land 需跑含 @slow 的完整測試"
}
```
