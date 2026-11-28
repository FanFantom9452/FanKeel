> fankeel map — 3858 markdown files, 51 planned, not built, 987 retired, 1320 undeclared（snapshot of HEAD a9b32af4c）

> fankeel survey — 4771 files, matching: chartroom, board, coverage, ledger, evidence, requirement, trace, station, gate-page
> source: git
> skipped: 3 over the size cap, 1697 with no pattern for their extension
> excluded: 986 archive, 73 plan, 138 decision, 1652 report files

結論：一條需求線需要的五段零件都已經有了，但每段之間沒有共用的編號。所以 design 要先決定「需求編號」，再決定畫面。我派了 5 個 fankeel-reader（opus）分頭讀，下面每一條我都打開對過行號。

- skills/fankeel-plan/SKILL.md:433 — plan 的 `## Coverage` 表只有 `| promise | task |` 兩欄，用引用的條目原文對上任務，沒有編號。
- skills/fankeel-design/SKILL.md:135 — design 的承諾寫成編號章節下的條目；沒有 R1、user story 或驗收條件的編號。
- lib/ledger.js:115 — 帳本（ledger，記每個任務做完沒有）寫 `Task <n>: complete [<base>..<head>]`，commit 範圍可省略。
- scripts/commit.js:334 — commit 尾註只帶 `Fankeel-Task: task-<stamp>`，不帶計畫裡的任務號 n。
- skills/fankeel-verify/SKILL.md:69 — 證據表 `| 上游 path:行 | 證據 |` 引用判決或使用者原話，不引用任務或需求。
- lib/chartroom/README.md:18 — `.board` 圖是 JSON Lines，每個節點有唯一 id，但節點欄位裡沒有需求、任務或檔案。
- lib/station.js:460 — 每個專案有一張 `.fankeel/architecture.board` 架構圖，station 唯讀顯示。
- lib/gatereport.js:465 — gate 頁只讀目前這一站的報告，一次一份。
- station-ui/src/v3/task/Tabs.tsx:8 — v3 任務頁分頁是 trail、files、diff、chat、dispatch、spend；沒有 Gate 分頁，也不顯示報告本文。
- station-ui/src/components/GatePage.tsx:168 — v2 gate 頁把報告全文放在 `<pre>` 裡；鄰居任務要把這裡換成共用渲染器。
- lib/judgepage.js:66 — `mdToHtml` 就是鄰居任務要抽成共用的 md→HTML 渲染器；新模組的檔名它還沒定。
- F:/ymlab/fankeel/.fankeel/build/task-20261127T211413/design.md:49 — 鄰居任務選了 D「維持現狀」，gate 頁版面明確交給本任務。
- F:/ymlab/fankeel/.fankeel/build/2026-11-28-gate-report/mockup.html:172 — 擱置的 C 版三欄是「做完」「有風險」「沒驗過」，只能參考。
- docs/02-architecture/users.md:49 — 使用者地圖只有一個角色 `guest`；沒有 PM 這個角色。

- modules: hooks/gate-write.js — not checked
- modules: lib/mobile.js — not checked
- modules: lib/station.js — touched — exports: architecture board path, session card boards
- modules: scripts/station.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/shots.js — not touched — render.json 讀取，只在加角色時才動
- modules: lib/suite.js — not touched — 測試套件，與畫面無關
- modules: scripts/ledger.js — not checked
- modules: scripts/suite.js — not touched — 測試套件，與畫面無關
- modules: scripts/survey.js — not touched — 掃描工具
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-plan/SKILL.md — touched — Coverage 表的格式在這裡定
- modules: lib/board-edit.js — not checked
- modules: lib/erd.js — not checked
- modules: lib/judgepage.js — not touched — 由鄰居任務抽出渲染器
- modules: lib/weekly-render.js — not checked
- modules: scripts/board.js — not checked
- modules: agents/fankeel-planner.md — not checked
- modules: agents/fankeel-mockup.md — not checked
- modules: skills/fankeel-design/mockup.md — not checked
- modules: scripts/land.js — not checked
- modules: agents/fankeel-brain.md — not checked
- modules: agents/fankeel-mover.md — not checked
- modules: docs/01-guide/design.md — not checked
- modules: docs/01-guide/profile.md — not checked
- modules: skills/fankeel/SKILL.md — not checked
- modules: bench/station-gather.js — not checked
- modules: hooks/inject.js — not checked
- modules: hooks/leave.js — not checked
- modules: lib/docsearch.js — not checked
- modules: lib/serve.js — not checked
- modules: lib/station-v3-card.js — touched — exports: cardOf, tabOf, gateFrom
- modules: lib/station-v3-spend.js — not checked
- modules: lib/station-v3.js — not checked
- modules: scripts/spend.js — not checked
- modules: scripts/task.js — not checked
- modules: scripts/weekly.js — not checked
- modules: docs/01-guide/station.md — touched — 只寫 v2，沒提 /v3
- modules: scripts/judge.js — not checked
- modules: agents/fankeel-judge.md — not checked
- modules: skills/fankeel-ask/SKILL.md — not checked
- modules: agents/fankeel-render-reviewer.md — not checked
- modules: skills/fankeel-design/design-guide.md — not checked
- modules: skills/fankeel-design/direction.md — not checked
- modules: skills/fankeel-design/scenes/README.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not checked

planned, not built: docs/90-agent/plans/2026-11-25-board-mermaid-design.md 已被取代（superseded）；station v3 已上線並歸檔到 docs/99-archive/（main checkout 的 docs/90-agent/plans/ 還留著舊副本）
not found: `traceab`、R1 編號、user story、驗收條件；「需求線」「追溯」這兩個中文詞沒有用 `git log -S` 搜過
unknown: 鄰居渲染器回傳的是一整塊 HTML 還是分段（目錄和多欄版面需要分段）；/m 手機 gate 頁沒有讀
skipped: 1697 個無對應語法的檔（設定、JSON、HTML），只讀了 render.json 和 mockup.html；3 個過大檔沒開
users: docs/02-architecture/users.md
scale: | 工作 | 950 sessions, the same pack | about 4,700 | 11,503,049 B — the same pack |
considerations: stops=architectural; away=n; neighbours=F:/ymlab/fankeel/.fankeel/build/task-20261127T211413/design.md
branch: claude/laughing-moser-f0e594
class: architectural — 要新增一個跨 design、plan、ledger、commit、verify 的需求編號，還要改 station 的介面
route: unchanged

design 需要的：先寫使用者（PM 角色要加進 users.md 和 render.json）、user story 與驗收條件、規模；接著派 researcher 查 Linear、Jira、GitHub Projects 和需求追溯矩陣（RTM）；畫好方向圖再問版面。

reads:
docs/02-architecture/users.md — 角色只有 guest，PM 角色要從這裡加
skills/fankeel-plan/SKILL.md — Coverage 表，需求→任務的唯一對照
skills/fankeel-design/SKILL.md — 承諾條目的寫法，需求編號的源頭
lib/gatereport.js — gate 頁目前怎麼取報告
station-ui/src/v3/task/Tabs.tsx — v3 任務頁的分頁
lib/chartroom/README.md — .board 格式與節點 id
F:/ymlab/fankeel/.fankeel/build/task-20261127T211413/design.md — 鄰居任務的渲染器與分工
F:/ymlab/fankeel/.fankeel/build/2026-11-28-gate-report/mockup.html — 擱置的 C 版三欄參考

```json gate
{
  "plain": {
    "done": "我派 5 個 reader 讀了架構圖、計畫對照表、帳本、證據、station 畫面和鄰居任務，並逐行核對。",
    "result": "五段零件都在，但需求、任務、commit、證據之間沒有共用編號，所以 PM 現在無法沿一條線看下去。",
    "decide": "你要決定是否照 architectural 進 design，以及 PM 是不是 users.md 裡的新角色。",
    "risk": "鄰居任務的渲染器若只回傳一整塊 HTML，我們的分欄版面就要等它改；手機 gate 頁我沒有讀。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 從 PM 視角重設 station，照 architectural 進 design 嗎？",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "design 先寫使用者、user story、驗收條件和規模，再查同類工具、畫方向圖。同意也就確認 guest：哪個 session 在等我 / 等待中的 session / 回答 gate。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey 補讀：例如手機 gate 頁、鄰居渲染器的輸出形狀，或改分類。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，報告保留，之後從 survey 的 gate 接著走。"
        }
      ]
    },
    {
      "header": "PM 角色",
      "question": "PM 要在 users.md 裡當成新角色，還是 guest 的另一種用法？",
      "options": [
        {
          "label": "新增 PM 角色 (Recommended)",
          "description": "users.md 和 render.json 各加一個 PM 角色；design 就能分開寫 PM 要看的三件事和驗收條件。"
        },
        {
          "label": "併入 guest",
          "description": "不加角色，把需求線當成 guest 的另一個任務；角色表維持一列。"
        },
        {
          "label": "交給 design 決定",
          "description": "design 先訪談你的使用方式，再決定是否拆角色。"
        }
      ]
    }
  ],
  "next": "回來後從 survey 的 gate 接著走：決定是否進 design，以及 PM 角色怎麼放。"
}
```
