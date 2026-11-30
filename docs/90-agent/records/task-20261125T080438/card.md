# 任務卡：流程表入口綁 render.json 頁名（plan lint）＋ Pane 顯示 survey 讀檔、結論、下一站 — 判決 2026-11-25-flow-entry-route-pane-survey 的兩個第一刀

狀態：已收尾

總耗時：3h23m　拆出任務：無

## 要求

plan lint 要求流程表入口寫 render.json 頁名，並讓 Pane 顯示 survey 這次挑了哪些任務

## 做到了沒

這個任務沒有列出承諾

## 還欠

沒有還欠

## 決定

- survey：Survey -> Design | fankeel : 流程表入口綁 render.json 頁名＋Pane 顯示 survey，接受 bounded 並進 design 嗎？ → Go to Design (Recommended)
- build：Build -> Verify | fankeel : Pane TODO 分頁與入口 lint 做完了，進 verify 嗎？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : Pane TODO 分頁與入口 lint 驗完了，進 land 嗎？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-25 | 3m | $48.69 | [survey-2.md](survey-2.md) |
| design | 2026-11-25 | 1h37m | $19.47 | [design-2.md](design-2.md) |
| plan | 2026-11-25 | 33m | $8.24 | [plan-2.md](plan-2.md) |
| build | 2026-11-25 | 48m | $7.17 | [build-2.md](build-2.md) |
| verify | 2026-11-25 | 9m | $0.92 | [verify-2.md](verify-2.md) |
| land | 2026-11-25 | 13m | $2.33 | [land-2.md](land-2.md) |

收尾距離：領先 0、落後 0、沒推 3169

設計重來：0 次（退回）

## 攔截

- 共 53 次
- budget other：27 次
- guard read-only-agent：9 次
- guard other：7 次
- guard delete：4 次
- gate preanswer：3 次
- guard rules：1 次
- stop judgement-reply：1 次
- wake-gate other：1 次

## Commit

- `53a1dab75` feat: pane-survey reads survey reports
- `bd8ed1feb` feat: plan lint checks the flow entry screen against render.json
- `99d7974d4` feat: pane-survey reads a TODO entry file
- `b9a0c48ab` fix: plan skill fits its cap, profile-keys cites the design skill line
- `0257b9ef0` test: design skill cap raised for the entry-screen sentence
- `4660a009d` feat: pane TODO tab rows and words
- `8714ca945` feat: pane TODO tab drawing on Desktop
- `b5bed7e7e` fix: reword the TODO tab comment
- `2785738b5` feat: pane reads the survey report and the TODO file
- `0abbf6d30` fix: TODO tab runtime path tested, logged once, reset on task change, press cue drawn
- `ff8041764` fix: TODO file log resets after an absent file, page fits 320 wide and shows the open fold
- `58c950ffb` fix: design skill line citations follow the entry-screen sentence
- `bbb89336f` docs: the Pane's notes tab is now the TODO tab
- `d2553a77b` docs: TODO entries for the pane-todo states left over and the design-2 tab wording

## 檔案

- .fankeel/
  - `render.json`
- docs/
  - 01-guide/
    - `what-runs.md`
  - 02-architecture/
    - `layout.md`
  - 90-agent/
    - reference/
      - `profile-keys.md`
    - todo/
      - `design-20.md`
      - `pane-33.md`
- hooks/
  - `pane-lang.ts`
  - `pane-status.ts`
  - `pane-survey.ts`
  - `pane-svg.ts`
  - `pane.ts`
- lib/
  - `plantasks.js`
- skills/
  - fankeel-design/
    - `SKILL.md`
  - fankeel-plan/
    - `SKILL.md`
- tests/
  - `design-skill-inject.test.js`
  - `pane-lang.test.js`
  - `pane-status.test.js`
  - `pane-survey.test.js`
  - `pane-svg.test.js`
  - `pane-todo-press.test.js`
  - `pane-todo-svg.test.js`
  - `pane-todo.test.js`
  - `plantasks-flow-budget.test.js`
  - `skill-size.test.js`
