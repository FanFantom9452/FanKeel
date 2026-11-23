> fankeel map — 3249 markdown files, 35 planned, not built, 822 retired, 1062 undeclared（HEAD 45f501051）

> fankeel survey — 4301 files, matching: handoff, brief, judge, planner, verify, relay
> source: git
> skipped: 3 over the size cap, 1576 with no pattern for their extension
> excluded: 822 archive, 48 plan, 133 decision, 1353 report files

結論：從使用者原話到 verify 的十個換手點裡，只有兩點傳原文，沒有一點拿產出對回最上游的判決或原話。5 位 reader（sonnet，一支 workflow，11.7 萬 token、60 秒）查完各層，每個引用的行號我都開過；reader 給的行號有四處錯位，下面用的是改正後的行號。

換手點清單（傳什麼｜有沒有對回上游的檢查）：
- skills/fankeel-ask/SKILL.md:49 — 原話 → brief：主控 LLM 自己寫，是轉述｜沒有檢查。
- scripts/judge.js:6 — brief → 判官 → 判決檔：`record` 原樣存 brief 與回答，是原文｜只檢查回答格式。
- docs/90-agent/todo/ask-4.md:15 — 判決 → TODO：TODO 內容是轉述加 path:行號；原話是主控照慣例抄進來的，沒有規則要求｜scripts/todo.js:123 `checkFile` 只檢查引文是否還在那一行，不和判決比內容。
- scripts/task.js:677 — TODO → survey：只傳一行 task 標題和 TODO id，lib/render.js:651 第一站只給 map 與 task 行｜沒有檢查。
- lib/render.js:723 — survey → design → plan：各站只拿上一站報告的路徑與 `reads:` 清單｜沒有檢查。
- lib/plantasks.js:762 — design → plan：plan lint 只比文字，看 design 的每條 promise 有沒有出現在 plan｜有檢查，但只對 design，不對 TODO 或判決。
- scripts/ledger.js:811-817 — 群組計畫 → implementer brief：原文貼 plan 的 Goal、Spec 路徑和 task.body，不含 design 內文｜沒有檢查。
- skills/fankeel-build/SKILL.md:364 — 每題的 reviewer 只對 brief 與 Coverage 列｜有檢查，但只對 plan。
- skills/fankeel-verify/SKILL.md:60、agents/fankeel-verifier.md:12 — verify 逐條對 plan｜從不打開判決或原話。
- agents/fankeel-judge.md:121 — 現有唯一的冷讀只確認 `ask human:` 題意讀得懂，不拿產出比對原文。

建議放冷讀對照的三點（每點一輪，handoff-5.md:20 記的是約 4.5 萬 token、80 秒）：
1. 判決 → TODO。這次量到的 16 處漏寫就出在這裡，而且每條 TODO 只要做一次。
2. design 對 TODO 與判決。目前這一點完全沒有對回上游的檢查，plan lint 也只拿 design 當標準。
3. verify 改成對判決與原話，plan 只當參考。

ask-4 的漏寫分三類：「不要」類規定可以用 script 比對否定詞是否出現；改變行為的條件只有 reader 抓得到；被取代的句子要判決帶 supersedes 欄位才能交給 script 檢查。

- modules: lib/render.js — touched
- modules: scripts/todo.js — touched
- modules: skills/fankeel-verify/SKILL.md — touched
- modules: agents/fankeel-verifier.md — touched
- modules: hooks/agent-end.js — not checked
- modules: hooks/brief.js — not checked
- modules: hooks/budget.js — not touched — 只管 relay 上限
- modules: hooks/carry.js — not checked
- modules: hooks/inject.js — not checked
- modules: hooks/resume.js — not checked
- modules: lib/stage-registry.js — not checked
- modules: scripts/await.js — not touched — 只等 handoff 檔
- modules: scripts/drive.js — not checked
- modules: scripts/input-check.js — not touched — 量每輪讀入大小
- modules: scripts/task.js — not checked
- modules: agents/fankeel-brain.md — not checked
- modules: agents/fankeel-fixer.md — not touched — 不參與換手
- modules: agents/fankeel-judge.md — not checked
- modules: agents/fankeel-mover.md — not touched — 不參與換手
- modules: agents/fankeel-mutator.md — not touched — 不參與換手
- modules: agents/fankeel-reader.md — not checked
- modules: agents/fankeel-reviewer.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not checked
- modules: skills/fankeel/SKILL.md — not checked
- modules: scripts/record.js — not checked
- modules: agents/fankeel-render-reviewer.md — not checked
- modules: docs/01-guide/concepts.md — not checked
- modules: docs/01-guide/design.md — not checked
- modules: docs/01-guide/development.md — not checked
- modules: docs/01-guide/getting-started.md — not checked
- modules: docs/01-guide/profile.md — not checked
- modules: docs/01-guide/scanners.md — not checked
- modules: docs/01-guide/station.md — not checked
- modules: docs/01-guide/tailscale-setup.md — not checked
- modules: docs/01-guide/troubleshooting.md — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: skills/fankeel-design/direction.md — not checked
- modules: skills/fankeel-init/SKILL.md — not checked
- modules: skills/fankeel-land/SKILL.md — not checked
- modules: lib/detail.js — not checked
- modules: lib/planindex.js — not checked
- modules: lib/stages.js — not checked
- modules: scripts/suite.js — not checked
- modules: agents/fankeel-todo-writer.md — touched
- modules: skills/fankeel-design/SKILL.md — touched
- modules: skills/fankeel-plan/SKILL.md — touched
- modules: agents/fankeel-implementer.md — touched
- modules: agents/fankeel-planner.md — touched

planned, not built: 35 頁，沒有一頁講換手或冷讀
not found: 沒找到 ask-4 第一版草稿和 16／7 處的逐條清單，repo、git 和 .fankeel/build/ask/ 都查過；重跑要另建 fixture
unknown: Claude Code transcript（C:/Users/user/.claude/projects）沒查，草稿可能在那裡；reader 沒打開 lib/refs.js 的 checkFile 本體；design skill 的規則細節沒讀
skipped: 1576 個沒有宣告樣式的檔案（多半是 json、html 證據檔）與 3 個超過大小上限的檔案沒有打開；這個問題靠讀 skill／agent／script，這些檔案不影響結論
users: none — 這次改的是外掛流程，不碰前端
considerations: stops=architectural; away=n; neighbours=見上方 modules
branch: fk/3afce359（worktree F:/ymlab/fankeel/.fankeel/worktrees/3afce359）
class: architectural — 要在 TODO、design、verify 三站加對回上游原文的檢查，會改到其他站依賴的 brief 與 verify 介面；history lens 沒有另外派 reader，改跑 why.js 冷讀，查到的判決都只記到「冷讀只檢查題意」這一層
route: unchanged

reads:
docs/90-agent/todo/handoff-5.md — 範圍與完成條件
.fankeel/build/task-20261123T160542/context.md — 本站記下的 11 筆換手事實
docs/90-agent/todo/ask-4.md — 範例產出，第 15 行有使用者原話
docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md — 判決 108，範例上游
docs/90-agent/judgements/2026-11-23-ask-image-retention.md — 判決 107，被 108 部分取代
skills/fankeel-verify/SKILL.md — 第 60 行的 verify 需求來源
lib/render.js — 第 651、723 行的站 brief 組法
agents/fankeel-judge.md — 第 121 行現有的冷讀寫法

```json gate
{
  "plain": {
    "done": "五位 reader 查完從使用者原話到 verify 的十個換手點，我逐一開過他們引用的行。",
    "result": "只有判官存檔與 implementer brief 兩點傳原文；沒有一點拿產出對回判決或使用者原話，verify 也只對 plan。",
    "decide": "要不要照 architectural 進 design，在那裡挑出要補冷讀的換手點。",
    "risk": "TODO「ask 截圖｜事後查不回」的第一版草稿沒有存下來，所以重跑前要先重建漏寫案例；Claude Code transcript 還沒查。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 換手點清單與冷讀對照檢查（TODO 換手｜細節一層層流失），照 architectural 進 design 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 architectural 七站路線。design 會排出要補冷讀的換手點，建議判決→TODO、design 對上游、verify 對判決三點，由你在 design 的 gate 選定。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey 改分類，或改換手點清單裡你認為寫錯的一點；design 要等清單改完才開始。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，報告與 context.md 都已經寫好，之後回來可以直接從 design 接著做。"
        }
      ]
    }
  ],
  "next": "回來後選 Go to Design，從換手點清單挑出要補冷讀的點。"
}
```
