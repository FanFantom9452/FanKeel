# Survey — design-31：流程表 scenes 欄、封閉詞表、design-traits --scene 與 5 條 lint

> fankeel map — 3673 markdown files, 65 planned, not built, 907 retired, 1237 undeclared（worktree 的 HEAD bf7ab47fc）

> fankeel survey — 4634 files, matching: scenes, designtraits, design-traits, plantasks, ## use
> source: git
> skipped: 3 over the size cap, 1682 with no pattern for their extension
> 名稱相符：lib/designtraits.js、lib/plantasks.js、scripts/design-traits.js，另有 5 個 design-traits 測試和 10 個 plantasks 測試

結論：要改的地方都找到了，判決裡的設計可以照做。不過有三處和判決的假設不同，要在 design 階段定案。

- lib/plantasks.js:35 — 流程表的表頭比對只看前三欄。`flowRows` 讀每列的第 0、2、4 格（判決寫的是「第 2、4 格」）。所以在最後加一欄 scenes 不會弄壞解析。
- lib/plantasks.js:946-958 — 流程表的 lint 段落。第 1 條檢查放這裡。
- scripts/design-traits.js:15-24 — 目前只檢查 `--nature` 有沒有給值，還沒有 `--scene`。輸出格式是一行一個模組：名稱、路徑、原因。
- lib/designtraits.js:15 — `natures()` 會把未知詞靜默丟掉。修這一半是 design-22 的工作。
- skills/fankeel-design/SKILL.md:102 — 流程表的表頭寫在這裡。fankeel-design 底下沒有「步驟檔」，只有 SKILL.md、design-guide.md、direction.md、rules/ 和 catalog/。
- tests/skill-size.test.js:25 — SKILL.md 有 22104 位元組，上限是 22200，只剩 96 位元組。
- tests/render-walk.test.js:139 — 這條測試釘住 SKILL.md 裡完整的表頭字串，結尾是 `done when |`，外面還包著反引號。加一欄就會讓它失敗，要一起改。agents/fankeel-render-reviewer.md:41 也引用了同一個表頭。
- skills/fankeel-design/SKILL.md:115 — 畫面種類 `kind:` 有 7 種。判決推導用到的 onboarding、sign-in、sign-up、integrations、dashboard 都在其中。
- docs/90-agent/todo/design-24.md — `skills/fankeel-design/scenes/` 這個資料夾還不存在。前 4 張場景卡是 design-24 的工作。

- modules: docs/01-guide/design.md — not checked
- modules: skills/fankeel-design/direction.md — touched — 呼叫 design-traits.js 並把模組路徑放進 mockup 的 prompt（:137、:152），`--scene` 的路徑要放同一個位置
- modules: skills/fankeel-design/rules/app.md — not touched — 只寫了自己什麼時候被載入
- modules: skills/fankeel-design/rules/landing.md — not touched — 只寫了自己什麼時候被載入
- modules: skills/fankeel-design/rules/mobile-web.md — not touched — 只寫了自己什麼時候被載入
- modules: skills/fankeel-design/rules/motion.md — not touched — 只寫了自己什麼時候被載入
- modules: skills/fankeel-design/rules/operate.md — not touched — 只寫了自己什麼時候被載入
- modules: skills/fankeel-design/rules/saas.md — not touched — 只寫了自己什麼時候被載入
- modules: skills/fankeel-design/rules/screen-jobs.md — not touched — kind 的清單不變，只多一條單向推導
- modules: skills/fankeel-design/rules/universal.md — not touched — 只寫了自己什麼時候被載入
- modules: lib/detail.js — not checked
- modules: lib/planindex.js — not checked
- modules: lib/stages.js — not checked
- modules: scripts/ledger.js — not checked
- modules: scripts/suite.js — not checked
- modules: scripts/task.js — not checked
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: agents/fankeel-mockup.md — not checked

planned, not built: none（這個範圍裡沒有）
not found: `--scene`、`scenes/`，兩個都還不存在
unknown: 第一，scenes 欄的說明要放哪裡，因為 SKILL.md 只剩 96 位元組，也沒有步驟檔，direction.md 是候選；第二，第 5 條測試要釘住卡片清單，但現在一張卡都沒有，要等 design-24；第三，第 2 條提醒要比對哪些字，中文和英文都要嗎
skipped: 1682 個沒有宣告模式的檔案和 3 個過大的檔案沒打開。它們都是 json、html 和授權檔，不在這次的範圍裡
users: docs/02-architecture/users.md（nature: tool, app）。這次不改畫面
scale: none — no screen
considerations: stops=none; away=n; neighbours=none
branch: fk/49e73102（worktree F:/ymlab/fankeel/.fankeel/worktrees/49e73102）
class: bounded — 「場景卡有東西觸發它」。改的是既有的流程表和 lint 流程，判決已經定好設計
route: unchanged

reads:
docs/90-agent/judgements/2026-11-26-design-extract-census.md — 第四節的詞表、lint 和卡片規則
lib/plantasks.js — :35 的表頭、flowRows、:946-958 的流程 lint
scripts/design-traits.js — 全檔 25 行，`--scene` 加在這裡
lib/designtraits.js — 全檔，traits() 和靜默丟掉的寫法
skills/fankeel-design/SKILL.md — :95-116 的流程表和 kind 清單
tests/render-walk.test.js — :107-141 釘住表頭的兩條測試
skills/fankeel-design/direction.md — :128-155 把模組路徑放進 prompt 的位置

```json gate
{
  "plain": {
    "done": "我讀了判決、TODO 和流程表的解析與 lint 程式碼，也確認 design-traits.js 還沒有 --scene。",
    "result": "scenes 可以加在最後一欄，不會弄壞解析；不過有一條測試釘住表頭，要一起改。",
    "decide": "你要決定是否照 bounded 進入 design，在對話裡定下欄位說明的位置和第 5 條測試。",
    "risk": "SKILL.md 只剩 96 位元組，所以欄位說明放不進去；現在也沒有場景卡，所以第 5 條測試要等前 4 張場景卡寫好。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 流程表 scenes 欄，照 bounded 進 design 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 bounded：design 在對話裡進行，不寫計畫檔。要定三件事：欄位說明放哪、沒卡片時第 5 條測試釘什麼、第 2 條比對哪些字。"
        },
        {
          "label": "Stay in Survey",
          "description": "類別改成 architectural，多走一次 plan，並加讀 git 歷史。理由是流程表是 plantasks、render reviewer 和測試共用的格式。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，什麼都不改。之後從 design 接著做。"
        }
      ]
    }
  ],
  "next": "流程表 scenes 欄停在 survey：下一步在對話裡定 scenes 欄說明的位置和第 5 條測試，再進 build。"
}
```
