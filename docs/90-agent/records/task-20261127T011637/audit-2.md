# Audit — Station v3（task-20261127T011637）

docs-check: no new errors on the pages this task touched. Older hits remain (subagents.md:809 past-end, pipeline.md test-line moves).
residue: 26 untracked (mostly old todo-patrol plans), 1 merged worktree `.fankeel/worktrees/fa24b020`, 11 spent worktree-agent-* branches, 1653 empty dirs (cdp-prof in agent-ab1f7f8 scratch).
knip / deptry: not run.
docs-audit: 47 drifted reference pages; findings recorded with --found: known 0, resolved 0, new 12.
memory-check: clean, 5 stale citations. input-check: MEMORY.md 22 of 20 entries.
survey-miss: 2 — lib/situation.js, docs/02-architecture/pipeline.md

## Findings, worst first

- scripts/station.js:748 — an open /v3 tab never reloads after a station restart → TODO station-118 (not fixed here)
- render never reshot after build round 3 — the :28888 station is stale, restarting it is denied under handover → 收工清單
- docs/02-architecture/pipeline.md:815 — front-end edit guard not described → fixed
- agents/fankeel-implementer.md:36 — implementer not told a front-end edit can be refused → fixed
- docs/90-agent/reference/enforcement.md:38 — design.0 row read as if design.mockup off disabled the guard → fixed
- skills/fankeel-design/mockup.md:148 — guard scope narrower than the code → fixed
- docs/02-architecture/users.md:33 × docs/01-guide/what-runs.md:50 — both put the donut on the overview; pane-svg.ts:1215 takes the v3 draw, todoSumSvg at :1278 → both fixed
- docs/90-agent/reference/station.md:51, :1057 — GET /v3 missing; reload claim wrong for v3 → fixed
- docs/02-architecture/layout.md:108 — assets/station-v3/ missing → fixed
- docs/90-agent/reference/subagents.md:81, collisions.md:204 — guard.js cites moved → fixed
- hooks/guard.js:515 comment, tests/design-skill-inject.test.js:56 message → fixed

adversary: defeated the first pipeline.md wording (fix-line clause) → reworded
routed: station-118 — state ready; await-30 — state ready
clean: lib/situation.js against pipeline.md and mockup.md; blocks.js against fankeel-verify SKILL.md

```json gate
{
  "plain": {
    "done": "我讀過這次改到的文件和程式，找到 11 處文件跟程式對不上，都已改好，另開一條 TODO 記 v3 分頁重啟後不重載。",
    "result": "11 份文件、guard.js 一行註解、一則測試訊息改好了，還沒 commit；相關的 194 個測試都過。",
    "decide": "你要決定收下這些修正進 land，還是留在 audit 再看。",
    "risk": "v3 頁面在第三輪後沒重拍，因為舊 station 交棒時不能重啟；開著的 v3 分頁重啟後不會重載。"
  },
  "questions": [
    {
      "header": "Audit→Land",
      "question": "Audit -> Land | fankeel : Station v3，收下 audit 的修正？",
      "short": "收下修正進 land",
      "multiSelect": false,
      "options": [
        { "label": "Go to Land (Recommended)", "description": "commit 11 份文件、guard.js 註解、測試訊息和 station-118 TODO，跑全套測試，升 minor 版，land.js merge 不 push。" },
        { "label": "Stay in Audit", "description": "沒有待決的事；留下只為了再讀一輪 47 頁 drift。" },
        { "label": "暫停 Audit", "description": "先停在 audit，next 設為「看完 audit.md 再進 land」。" }
      ]
    }
  ],
  "next": "看完 audit.md 再進 land"
}
```
