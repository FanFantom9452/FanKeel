# Build：design 畫面入口關卡

- lib/situation.js、hooks/guard.js — 新增 `entryLines`、`entryProblem`，guard 對 `mockup:`／`direction:` 兩行把關（四種拒絕，未確認的 Situation 也拒絕）
- skills/fankeel-design/direction.md (new)、SKILL.md、rules/screen-jobs.md — 關卡 A 三題、四張草圖、關卡 B、手機一律問
- lib/shots.js、lib/designtraits.js、scripts/design-traits.js — `mobileDeclared(root)` 回傳寬度或 null，`--phone` 成為載入 mobile-web 的唯一方式
- agents/fankeel-mockup.md、agents/fankeel-render-reviewer.md — 草圖分支；render reviewer 讀最後一個 `## Situation`
- lib/profile.js、docs/01-guide/profile.md、docs/90-agent/reference/profile-keys.md — `design.mockup` auto 也走關卡 A，`design.phone` 只決定建議項
- docs/03-decisions/2026-11-19-design-entry-gate.md (new)、docs/01-guide/design.md、docs/02-architecture/pipeline.md、seven-stages.html、docs/README.md — 文件
- skills/registry.json、各 reference 頁 — 重新產生與引用行號修正

done: 11 of 12 — A 守衛 2/2、D skill 2/2、B 手機 2/2、E agent 1/1、C profile 2/2、F 文件 2/3；F 的 pipeline.md 那項沒有 complete，因為 ledger 把它當畫面檔要求 render 驗證，而 render reviewer 畫不出 markdown 與 mermaid（disposition: recapture、stuck），沒有任何規則允許繞過。內容本身經兩輪審查，缺陷都修了。
docs-check: 本次改到的頁面沒有新發現；留下的是本來就有的 `gone` 與 pipeline.md:90、1282、1284 的 "carries no quote"；profile-keys.md:30 docs-check 誤報 :159，已記 ruling，維持 :175
task-check: none（專案沒有 task tier）
listed: none
suite: 7296 pass, 0 fail @ ad360a96（fast；FANKEEL_BROWSER 未設，警告而已）
deferred: station 精靈把 auto 寫成「不問就畫」的舊說法 — 既有 TODO station-ui-14

這次的過程：每個 task 各派一位 implementer 與一位 reviewer，全部在獨立 worktree。A 的兩項、C 的一項各經一輪修正；整支 branch 審查另找到草圖手機矛盾等六點，已修。B 組 task 2 因計畫沒寫 Consumes，我判斷先送 task 1 再送 task 2（ruling）。lib/profile.js 被另一個 session 認領，這裡只改計畫列的幾行。沒有實機走過一次新的 design 入口流程。

reads:
docs/90-agent/plans/2026-11-19-design-entry-gate-index.md — 共用介面表，verify 對照各組用
skills/fankeel-design/direction.md — 關卡 A、B 與草圖的全文
hooks/guard.js — 四種拒絕與 fail-open 路徑
lib/situation.js — `entryLines`、`entryProblem`
docs/03-decisions/2026-11-19-design-entry-gate.md — 決定紀錄，verify 的成功條件來源
.fankeel/build/task-20261119T094337/suite.json — fast suite 結果

```json gate
{
  "plain": {
    "done": "design 入口關卡的六組改動都做完了，12 項裡完成 11 項，fast suite 7296 過 0 敗。",
    "result": "design 現在畫之前固定問關卡 A 三題，選發散就畫四張草圖再問關卡 B，guard 擋掉沒問過的派工，手機一律問而不是看 render.json。",
    "decide": "是否帶著 pipeline.md 那一項沒有畫面驗證，就進入 verify。",
    "risk": "pipeline.md 的 mermaid 圖沒有人看過畫出來的樣子；新的 design 流程也沒有實機走過一次。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : design 畫面入口關卡，帶著 pipeline.md 未驗證的一項進 verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify：十一項已 complete，suite 全綠。pipeline.md 的圖要在 verify 實際看過，沒有的話它會擋住。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build：你先給一個能畫出 pipeline.md mermaid 圖的頁面路徑，我再請 render reviewer 驗證並 complete 最後一項。"
        },
        {
          "label": "暫停",
          "description": "先停在 build，之後再回來；ledger 與提交都已保存，不會遺失。"
        }
      ]
    }
  ],
  "next": "build 完成，進 verify；pipeline.md 圖未經畫面驗證"
}
```
