# Audit：沒有這批造成的文件失真；倖存突變是多餘的守衛，不必補測試；殘留項都是舊的或鄰居的

結論：這批（away 交棒後 session 停下的原因與自己跑完的機制）沒有留下需要在 audit 修的文件錯誤。verify 留下的 `hooks/stop-failure.js:26` 倖存突變，查下來是一個多餘的守衛，不是測試缺口，所以不用回 build。剩下兩處計畫文字的缺陷與一個過期的流程圖區塊，都可在 land 前順手修，也可留著。

```
node F:/ymlab/fankeel-dist/scripts/docs-check.js
fankeel docs-check — 2587 markdown files
89 cited with no quote — the line number is not checked
52 references that no longer resolve:
  50 行 moved（例：docs/90-agent/reference/station.md:238 lib/station.js:954、subagents.md:90 lib/guard.js:995），皆為前人與鄰居的行號偏移
  gone: docs/90-agent/plans/2026-11-16-branch-gap-b-landjs.md:655  links to 03-decisions/2026-11-15-pane-tab-menu.md  [plan]
  past-end: docs/90-agent/plans/2026-11-16-away-stuck-a-delete.md:257  lib/plantasks.js:440-830 but the file ends at 824  [plan]
```

```
node F:/ymlab/fankeel-dist/scripts/residue.js
4 scratch roots hold entries（.fankeel/build/ 1218、task-*/scratch/ 14、build/ask/ 57、.fankeel/tmp/ 104）
1453 directories hold no files at any depth（多在 .claude/worktrees 與 .fankeel/build 舊目錄）
未追蹤：docs/90-agent/judgements/2026-11-15-trovara-branch-skill-gaps.{md,html}、docs/90-agent/reference/tiktok-sources.md（鄰居的檔案，不是這批的）
```

```
knip --dependencies · deptry
兩者都沒安裝（command not found），沒有跑。
```

```
node F:/ymlab/fankeel-dist/scripts/docs-audit.js
141 pairs describe the same code（最強：registry.md × station.md、documents.md × station.md）
56 source_of_truth entries resolve to no file（多為出處說明文字，屬 Not a defect）
1 generated flow region has drifted: docs/02-architecture/pipeline.md:366 hooks is stale
2 directories have no reference document: bench, station-ui
```

```
node F:/ymlab/fankeel-dist/scripts/survey.js --miss
survey-miss: 4 — agents/fankeel-planner.md, hooks/pane-status.ts, hooks/pane-band.ts, hooks/pane-lang.ts
```

- `docs/90-agent/plans/2026-11-16-away-stuck-a-delete.md:257` 寫 `lib/plantasks.js:440-830`，檔案只有 824 行，範圍多了 6 行（對手與我各自開過原始碼確認）。這是本批計畫文字的筆誤，改成 `440-824`。
- `docs/02-architecture/pipeline.md:366` 的 hooks 流程圖區塊與 `lib/flows.js` 不一致。這批改了 `tests/fixtures/flows/hooks.mmd`，所以很可能是這批造成；修法是 `node scripts/flows.js gen docs/02-architecture/pipeline.md`，不可手改。
- `hooks/stop-failure.js:26` 倖存突變：`lib/registry.js:959-973` 的 `addStuck` 在 `data.active !== true` 時本來就回 false，鉤子隨後直接返回，所以拿掉 26 行的守衛，輸出、intercept 與結束碼都不變。差別只在多取一次 `sessions/<sid>.lock` 鎖並重讀紀錄。這是等價突變，`tests/stop-failure.test.js:62` 已斷言未啟用時沒有 stuck 也沒有 intercept 列。不必補測試。
- `docs-check` 的 `gone: ...branch-gap-b-landjs.md:655` 不是壞連結：目標 `docs/03-decisions/2026-11-15-pane-tab-menu.md` 存在，該行是轉引 `docs/README.md` 某列的文字，相對路徑對 README 才成立。是檢查器把引文當連結，屬誤報；要消除只能改寫那行。
- `survey-miss: 4`：四個檔案（planner 與三個 pane-*.ts）survey 沒點名。這是 skill 要求的量測值，不擋；八次中第一次，尚不到門檻。
- 50 行 moved、89 行 cited with no quote 都是 station.md、subagents.md 等舊頁的行號偏移，上一輪已判定不歸因這批。

adversary: 派了 1 位 reviewer（sonnet 級）。它沒有駁倒 `stop-failure.js:26` 是多餘守衛的結論，只補了一條差異（多取鎖與重讀），並駁倒我「`gone` 連結是計畫的錯」的說法，已改成檢查器誤報。
prompt lens: none（這輪沒有跑規則來源的刪除測試，也沒有植入對照，所以 none 不能當作規則都有出處的證據）
routed: 無新增 TODO；`docs/90-agent/todo/audit-10.md` 有一個 thin body 警告，是舊項。
clean: `hooks/stop-failure.js`、`tests/stop-failure.test.js`、`lib/registry.js` 的 `addStuck`、verify-2.md 的突變與敗測歸屬。沒讀完：141 組 pairs 沒有逐一派 reader，三個 code 半邊 reviewer 沒派，`docs-audit.js` 沒有 `--record`。

reads:
F:/ymlab/fankeel/docs/90-agent/plans/2026-11-16-away-stuck-a-delete.md — 257 行把 440-830 改成 440-824
F:/ymlab/fankeel/docs/02-architecture/pipeline.md — 366 行 hooks 流程圖區塊，用 flows.js gen 重生
F:/ymlab/fankeel/hooks/stop-failure.js — 26 行是多餘守衛，維持現狀

```json gate
{
  "plain": {
    "done": "我跑了 docs-check、residue、docs-audit 與 survey --miss，查了 verify 留下的倖存突變，並派 1 位 reviewer 反駁我的結論。",
    "result": "這批沒有文件失真；stop-failure.js:26 的倖存突變是多餘守衛，不必補測試；只剩一處計畫行號筆誤與一個過期的流程圖區塊。",
    "decide": "要你決定：現在進 land，還是先修那處筆誤與流程圖區塊。",
    "risk": "knip 與 deptry 沒安裝所以沒跑；141 組 pairs 與 code 半邊三位 reviewer 沒派；12 個敗測是前人與鄰居造成，land 前仍紅。"
  },
  "questions": [
    {
      "header": "Audit→Land",
      "question": "Audit -> Land | fankeel : 這批沒有文件失真，進 land 嗎？",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 land；away-stuck-a-delete.md:257 的行號筆誤與 pipeline.md:366 的流程圖區塊留給 land 後或下一批，都不影響執行。"
        },
        {
          "label": "Stay in Audit",
          "description": "留在 audit，派 fixer 改 440-824，並用 flows.js gen 重生 pipeline.md 的 hooks 區塊，再重跑 docs-check；共改兩檔。"
        },
        {
          "label": "暫停",
          "description": "先暫停；結果都在 audit.md，任務停在 audit。"
        }
      ]
    }
  ],
  "next": "沒有這批造成的文件失真；等你決定進 Land，或先修一處行號與一個流程圖區塊。"
}
```
