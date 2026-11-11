# Audit 報告

結論：本任務（Pane 與 title 改讀 transcript）沒有引入新的文件缺陷；掃描器列出的 18 條失效引用與殘留物都來自本任務之外的檔案。我只讀了本任務碰過的部分，並沒有派 adversary 或程式碼三視角 reviewer。

```
node F:/ymlab/fankeel-dist/scripts/docs-check.js
18 references that no longer resolve:
  past-end: docs/90-agent/reference/registry.md:642  lib/station.js:1398 but the file ends at 1397
  moved: docs/01-guide/profile.md:76  lib/profile.js:665 does not hold `PRESETS`
  moved: collisions.md:182/200/203, documents.md:464/468/473/482, improvement-brief.md:1053,
         registry.md:34, station.md:238/1120/1289, subagents.md:78/88/602
  moved: docs/90-agent/todo/model-3.md:12  lib/stages.js:772 does not hold `model`  [todo]
  （另有 53 條 carries no quote 只是提示）
```

```
node F:/ymlab/fankeel-dist/scripts/residue.js
未追蹤：.claude/、.fankeel/fix-title-tmp.js、兩份 2026-11-11-pane-agent-model-unknown 判斷頁（md 與 html）
scratch 根目錄：.fankeel/build/ 1065 項、task-*/scratch/ 4 項、.fankeel/build/ask/ 47 項、.fankeel/tmp/ 104 項
1448 個空目錄（多在 .claude/worktrees 與 .fankeel/build 下）
```

knip --dependencies · deptry：兩者都沒安裝（command not found），未檢查。

```
node F:/ymlab/fankeel-dist/scripts/docs-audit.js
3 份參考頁落後於程式碼；127 對頁面描述同一段程式碼（含 subagents.md × docs/README.md，共用 lib/title.js）；
56 條 source_of_truth 對不到檔案；.fankeel、bench 無參考頁；1 個 markdown 在所有 bucket 之外。
```

發現（最糟在前）：
- docs/90-agent/reference/registry.md:642 — 引用 lib/station.js:1398，但檔案只有 1397 行（非本任務檔案）。
- docs/90-agent/todo/model-3.md:12 — lib/stages.js:772 已不含 `model`（verify 已記錄，非本任務造成）。
- 其餘 moved 項目都指向 guard.js、docs.js、station.js、profile.js 的行號漂移，與本任務無關。
- .fankeel/fix-title-tmp.js 與兩份 pane-agent-model-unknown 判斷頁仍未追蹤：前者像是本任務的暫存檔，需要使用者決定刪除或忽略；後者需要決定是否提交。
- docs/90-agent/reference/subagents.md:118 仍寫 `agent-*.prefix.json` carried `effortValue`，但它是歷史觀察，不是規則；同檔 :320 已寫明 title hook 不讀 prefix.json，與 lib/title.js:11 一致。無矛盾。

adversary: 未派（audit 階段只重讀掃描結果；本任務的 adversary 已在 verify 跑過，沒有打下任何一列）
prompt lens: none
routed: Needs a decision — 失效引用共 18 條與 model-3 條目屬於其他工作，留在原 TODO，不在此修；未追蹤的 fix-title-tmp.js 與判斷頁等使用者決定
clean: 讀過 subagents.md 的 title 段落（:315-332）與 lib/title.js:11、hooks/pane-agents.ts:6 的註解，兩者一致；docs/README.md 的未提交改動只多一行，不是本任務造成。

未能檢查：knip、deptry 未安裝；沒有跑 memory-check、input-check 與 verify-map；沒有派程式碼三視角 reviewer 與 pair 讀者，所以 127 對頁面只列出、沒有逐對比對。

reads:
.fankeel/fix-title-tmp.js — 未追蹤暫存檔，land 前要決定刪除或忽略
docs/90-agent/judgements/2026-11-11-pane-agent-model-unknown.md — 未追蹤判斷頁，決定是否提交
hooks/pane-agents.ts — agentRan 的實作

```json gate
{
  "plain": {
    "done": "我跑了 docs-check、residue、docs-audit，並對照本任務碰過的文件與程式碼註解。",
    "result": "本任務沒有新增文件缺陷；掃描列出的 18 條失效引用來自其他檔案，另有 .fankeel/fix-title-tmp.js 與兩份判斷頁尚未追蹤。",
    "decide": "是否進入 land，以及 fix-title-tmp.js 與判斷頁要刪除、忽略還是提交。",
    "risk": "knip 與 deptry 未安裝，沒有派 adversary 與程式碼 reviewer，127 對頁面沒有逐對比對；套件仍有鄰近工作階段造成的 1 項紅。"
  },
  "questions": [
    {
      "header": "Audit→Land",
      "question": "Audit -> Land | fankeel : Pane 與 title 讀 transcript，audit 完成，進入 land 嗎？",
      "options": [
        {"label": "Go to Land (Recommended)", "description": "本任務沒有新的文件缺陷；land 時再處理未追蹤的 fix-title-tmp.js 與兩份判斷頁，其他 18 條失效引用留在原 TODO。"},
        {"label": "Stay in Audit", "description": "留在 audit，補派 adversary、程式碼三視角 reviewer 或逐對比對頁面，之後再決定。"},
        {"label": "暫停", "description": "停在這裡，稍後再回來。"}
      ]
    }
  ],
  "next": "audit 完成，等你決定進入 land 或暫停。"
}
```
