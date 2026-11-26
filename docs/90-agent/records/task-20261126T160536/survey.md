> fankeel map — 3625 markdown files, 52 planned, not built, 907 retired, 1217 undeclared（HEAD c5aadd9f5，worktree fk/960fee83）

> fankeel survey — 4615 files, matching: planpath, planfile, renderboard, plantasks, layoutlevels, groups, dependson
> source: git
> skipped: 3 over the size cap, 1682 with no pattern for their extension
> declarations: lib/board.js:98 renderBoard、lib/plantasks.js:278 groups、hooks/pane.ts:382 indexGroups、scripts/ledger.js:275 groupsReport（另 150 條未列）

結論：四個問題都在程式裡找到確切位置，而且四個都還沒有程式在處理。

**問題一：plan index 撞名**

- skills/fankeel-plan/SKILL.md:55 — index 檔名是 `<stem>-index.md`，stem 是 `<date>-<topic>`（lib/stages.js:295）。寫入前沒有任何撞名檢查。過去同一天的盤點是靠人手動加上 `-2`、`-3` 後綴（例如 2026-11-21-todo-patrol-2-index.md），沒有一處文字寫下這個規矩。
- docs/90-agent/plans/2026-11-26-todo-patrol-index.md:3 — frontmatter 寫 `task: task-20261126T144538`。task-20261126T085711 和 task-20261126T144538 兩份 records/plan.md 的第一行都指向這個檔。這個檔沒有進 git，所以 085711 的原版 11 組已經找不回來；之前幾次盤點的 index 都有 commit。
- hooks/pane.ts:371 — `indexCandidates` 和 `labelOf` 從檔名推出 index 與組名。改命名方式時，Pane 的分組會一起受影響。
- 讀這個路徑的程式有四處：scripts/ledger.js:1032（lint）、lib/stages.js:773（brief 帶入各組 plan）、hooks/pane.ts:382，以及 record 的 plan.md 第一行。record 只記路徑，不複製 index 的內容。

**問題二：組名與依賴沒有結構**

- lib/planindex.js:58 — `parseIndex` 只讀 `group`、`plan file`、`owns`、`est. lines` 四欄。它不讀 `depends on` 欄，也不讀 `build order:` 行，整個 repo 也沒有其他程式讀這兩者。history reader 查過：這兩者從 fe71a7fa2 起就沒被解析過，也沒有任何決定說要讓它們保持未解析。
- docs/90-agent/judgements/2026-11-26-gate-diagram-explain-rejudge.md:81 — 判決假設程式拿得到 Groups 表、`depends on` 和 `build order:`，現況拿不到。
- .fankeel/build/2026-11-26-gate-diagrams-real/make.js:12 — 實測時組名（gname）和兩條依賴箭頭都是手寫的，不是從紀錄讀出來的。

**問題三：上層的組不折行**

- lib/chartroom/geometry/layout.js:14 — 有連線的節點按最長路徑分層，每層沒有數量上限（:338-344）。沒連線的節點每列最多 `LOOSE_ROWS`=6 個（:363），所以那張 1266px 的圖是 6 個一列排出來的寬度。這個 6 是從 Chartroom 原樣抄來的，git 查不到為什麼選 6。
- lib/chartroom/geometry/route.js:248 — `ports()` 只要水平距離大於等於垂直距離，就從左右兩側接線，不看 view 是不是 TB。E1→E2 和 E1→G 因此都從內側水平進入，兩個箭頭頭對頭撞在一起。
- lib/chartroom/README.md:9 — 這份 Chartroom 是現行來源，可以直接改，測試放在 tests/chartroom-*.test.js。layout 只擺還沒有 x/y 的節點，不會移動已經擺好的節點（layout.js:1），所以也可以在 lib/board.js 這一層先排好位置再交給它。

**問題四：流程圖菱形放整句題目**

- lib/handoff.js:393 — `GATE19` 只檢查 `<This> -> <Next> | <project> : <task>` 這段開頭。後面的「，<決定>？」只寫在 stage 規則的文字裡，程式不檢查。gate json 沒有短句欄位：`header` 是移動方向（例如 `Verify→Land`），`plain.decide` 是一整句話。實測的 verify 題目裡有兩個「，」，所以用最後一個逗號切開只是剛好能用。
- assets/station/vendor/pele.js — pele 已經放進 repo（709 KB），但 Node 端目前沒有任何程式載入它。

**對照現有設計**

- docs/90-agent/plans/2026-11-25-board-mermaid-design.md:9 — 這份設計要求所有 view 都走 Mermaid＋pele。使用者已改選：流程圖用 pele，拆解樹和變更分區用 renderBoard。所以這份設計要改寫，或另寫一份新設計取代它。

- modules: scripts/ledger.js — touched — exports: CLI（lint 讀 index）
- modules: agents/fankeel-planner.md — touched — 寫 index 列的規則
- modules: skills/fankeel-plan/SKILL.md — touched — index 形狀與命名
- modules: lib/chartroom/geometry/scene.js — not touched — 只呼叫 layout
- modules: lib/board-edit.js — not touched — 編輯，不排版
- modules: lib/erd.js — not checked
- modules: lib/judgepage.js — not checked
- modules: lib/station.js — not checked
- modules: lib/weekly-render.js — not checked
- modules: scripts/board.js — not checked
- modules: scripts/station.js — not checked
- modules: hooks/brief.js — not checked
- modules: hooks/gate-write.js — not checked
- modules: hooks/gate.js — not checked
- modules: hooks/guard.js — not checked
- modules: hooks/inject.js — not checked
- modules: hooks/resume.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/flows.js — not checked
- modules: lib/profile.js — not checked
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: docs/01-guide/profile.md — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: lib/stages.js — touched — exports: plan 命名規則文字（:295）、index 帶入（:773）
- modules: skills/fankeel-design/SKILL.md — not checked
- modules: hooks/agent-end.js — not checked
- modules: hooks/budget.js — not checked
- modules: hooks/dispatch-gate.js — not checked
- modules: hooks/wake-gate.js — not checked
- modules: lib/gatereport.js — not checked
- modules: lib/guard.js — not checked
- modules: lib/landlog.js — not checked
- modules: lib/migrate-pack.js — not checked
- modules: lib/plain.js — not checked
- modules: lib/render.js — not checked
- modules: lib/scratch.js — not checked
- modules: lib/shelf.js — not checked
- modules: lib/stagegate.js — not checked
- modules: lib/suite.js — not checked
- modules: lib/taskcard.js — not checked
- modules: lib/todo.js — not checked
- modules: scripts/await.js — not checked
- modules: scripts/context.js — not checked
- modules: scripts/drive.js — not checked
- modules: scripts/fanout.js — not checked
- modules: scripts/land.js — not checked
- modules: scripts/migrate.js — not checked
- modules: scripts/record.js — not checked
- modules: scripts/survey.js — not checked
- modules: scripts/task.js — not checked
- modules: scripts/todo-check.js — not checked
- modules: agents/fankeel-brain.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not checked
- modules: skills/fankeel/SKILL.md — not checked

planned, not built: docs/90-agent/plans/2026-11-25-board-mermaid-design.md（它和使用者新的分工不一致）
not found: 沒有任何程式讀 `depends on` 或 `build order`；gate json 沒有短句欄位
unknown: LOOSE_ROWS 為什麼是 6；085711 原版 index 的內容（只剩 record 裡的 task 列）
skipped: 1682 個檔沒有宣告樣式（json、css、圖檔、vendor），這次問題用不到；另有 25 個以上的 neighbour 沒逐一查
users: docs/02-architecture/users.md
scale: none — users.md 的 Scale 表沒有 gate 頁這一列；實測資料是 11 組 26 個 task
considerations: stops=architectural; away=n; neighbours=none
branch: fk/960fee83（從 main c5aadd9f5 開出）
class: architectural — 要改 plan index 的格式（ledger、Pane、planner 都讀它）和共用的排版程式。改寫成結果：「plan 關卡的拆解圖能直接從紀錄畫對：組名與依賴程式讀得到、不撞名、不撐寬、菱形是短句」
route: unchanged（已是七站）

reads:
lib/planindex.js — parseIndex 要加讀 depends on 和 build order
lib/chartroom/geometry/layout.js — 分層與 LOOSE_ROWS 折行
lib/chartroom/geometry/route.js — ports 不看 TB 方向
lib/handoff.js — GATE19 與 gate 題目格式
hooks/pane.ts — indexCandidates、labelOf 依賴檔名
docs/90-agent/plans/2026-11-25-board-mermaid-design.md — 要改寫的舊設計
docs/90-agent/judgements/2026-11-26-gate-diagram-explain-rejudge.md — pick C 的來源
.fankeel/build/2026-11-26-gate-diagrams-real/make.js — 實測產圖腳本

```json gate
{
  "plain": {
    "done": "我查了四個問題在程式裡的現況，也派一個 sonnet reader 查 git 歷史。",
    "result": "四個問題都找到確切位置：index 檔名沒有撞名檢查，parseIndex 不讀依賴，排版每層沒有上限而且接線不看方向，gate 題目沒有短句欄位。",
    "decide": "你要決定是照 architectural 七站進 design，還是先補問。",
    "risk": "085711 原版 index 沒進 git 已經被覆蓋，只剩 record 的 task 列；有 25 個以上的 neighbour 我沒有逐一查。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : gate 圖真實測試四問題，照 architectural 進 design 嗎？",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "design 會決定四件事：index 怎麼不撞名、依賴改成程式讀得到、排版怎麼折行與接線、菱形用什麼短句；也改寫 11-25 的 board-mermaid 設計。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey 補查。目前沒有讀完卻還沒查的東西，只有 25 個以上沒逐一查的 neighbour。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，報告留在 survey.md，下次回來再從 design 接著做。"
        }
      ]
    }
  ],
  "next": "survey 完成，四問題現況在 survey.md，回來決定是否進 design"
}
```
