node scripts/docs-check.js
> 10 references that no longer resolve, all older than this task: docs/README.md:403 tour-record.js, rationale.md:29/31, collisions.md:182/200/203 guard.js, improvement-brief.md:1053, todo model-3.md:12, judge-6.md:18 and notify-2.md:18 (bare code)

node scripts/residue.js
> 5 undecided paths: .claude/, .fankeel/tmp/, .playwright-mcp/, and the PACE judgement md and html (another session's). No worktrees left behind; 0 agent branches.

knip --dependencies · deptry
> neither is installed

node scripts/docs-audit.js
> 28 reference pages stale. The ones tied to this range are design, plan and verify SKILL plus build and plan rationale, each flagged against lib/stages.js. The adversary read them and found every quote still true; the flag is only a date.

- docs/README.md:33 — users.md was missing from the index table → row added (working tree; committed at land with this task's hunks only)
- docs/90-agent/plans/2026-11-03-saas-user-map.md:569,724 — said layout.js exports collect and SLACK → fixed to { classify, EXPRESSION }
- docs/90-agent/plans/2026-11-03-saas-user-map.md:451,846 — layout.json fields were missing largest and firstScreen → added
- docs/90-agent/plans/2026-11-03-saas-user-map-design.md:106 — 完成標準 named index.json for a single-page run → changed to <stem>.layout.json
- docs/90-agent/plans/2026-11-03-saas-user-map-design.md:74 — §6 read overflow at the top level of a cell → changed to layout.overflow / layout.overlap
- docs/90-agent/plans/2026-11-03-saas-user-map-design.md:81 — §7 said ellipsis excuses either axis → x only; y is excused only by line-clamp
- docs/90-agent/plans/2026-11-03-saas-user-map-design.md:65 — cited fankeel-mockup.md:53 → :55-56
- agents/fankeel-render-reviewer.md:35 — "each a list of block names" → lists the entry shapes: page, '<block> x/y', '<a>|<b>'
- cut, not applied: lib/layout.js:14 `vh` is never read by classify (a code change, left for later)

The fixes were made by 2 sonnet fixers plus one edit at plan :451 by the controller, and committed in 9ba97cd0 (3 files). After the edits: 13 tests in render-reviewer-layout, mockup-roles and design-user-map pass, 0 fail, and docs-check shows no new dead references.

adversary: opus reviewer. It found 6 false sentences and 1 cut; all 6 sentences are fixed.
prompt lens: none
clean: render.js flags and header, the lib/stages.js citations, pipeline.md vs the survey and design SKILLs, users.md format, the shell/navigation wording across the design guide, mockup agent and design SKILL, and the data-roles/data-action/?state=extreme/--layout wording across the four files
未驗: the full suite was not rerun after the agent file changed; land runs it.

```json gate
{"questions":[{"header":"Audit→Land","question":"Audit -> Land | fankeel : 前端設計：角色分畫面少點擊","options":[{"label":"Go to Land (Recommended)","description":"6 條寫錯的文件已修正並 commit（9ba97cd0），README 的 users.md 列留給 land 只收本任務的部分；land 會跑全套測試、發 0.155.0、封存 plan。"},{"label":"Stay in Audit","description":"沒有待決的事；若想順手刪掉 lib/layout.js 沒人讀的 vh 欄位，可留在 audit 處理。"},{"label":"暫停","description":"先停在這裡，next 設為：進 land，README 只 commit 本任務的列。"}],"multiSelect":false}]}
```
