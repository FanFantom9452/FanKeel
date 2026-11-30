# 任務卡：修 fankeel 分支管理缺陷：land 說實話與離 main 距離、起跑看分支、未推送提醒、agent 分支清理、主題線宣告與快照 tag、profile show 讀錯根

狀態：已收尾

總耗時：5h33m　拆出任務：11 個

## 要求

從 Trovara 的分支現況找出 fankeel skill 的分支管理缺陷，全部修好

## 做到了沒

這個任務沒有列出承諾

## 還欠

沒有還欠

## 決定

- survey：Survey -> Design | fankeel : 修 fankeel 分支管理缺陷：land 說實話與離 main 距離、起跑看分支、未推送提醒、agent 分支清理、主題線宣告與快照 tag、profile show 讀錯根，進 design？ → Go to Design (Recommended)
- plan：Plan -> Build | fankeel : 修 fankeel 分支管理缺陷，照五組計畫進 build？ → Go to Build — 交棒，之後全部走 Recommended (Recommended)
- build：Build -> Verify | fankeel : 修分支管理缺陷，build 做完了，進 Verify 嗎？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : 邊界測試與引用行號已補修，進 verify 重驗嗎？ → Go to Verify (Recommended)
- verify：Verify -> Build | fankeel : 分支管理驗證完，邊界測試與引用行號要退回 build 修嗎？ → Back to Build (Recommended)
- verify：Verify -> Land | fankeel : 邊界測試與引用行號已重驗站得住，進 land 嗎？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-16 | 9m | $4.23 | [survey-2.md](survey-2.md) |
| design | 2026-11-16 | 4m | $0.85 | [design-2.md](design-2.md) |
| plan | 2026-11-16 | 36m | $7.15 | [plan-2.md](plan-2.md) |
| build | 2026-11-16 | 2h41m | $7.93 | [build-2.md](build-2.md) |
| verify | 2026-11-16 | 12m | $2.28 | [verify-2.md](verify-2.md) |
| build | 2026-11-16 | 8m | — | [build-3.md](build-3.md) |
| verify | 2026-11-16 | 8m | — | [verify-3.md](verify-3.md) |
| land | 2026-11-16 | 1h35m | $7.26 | [land-2.md](land-2.md) |

設計重來：0 次（退回）

## 攔截

- 共 60 次
- budget other：18 次
- guard merge：9 次
- guard one-await：9 次
- gate preanswer：6 次
- guard read-only-agent：5 次
- guard controlled-stage：2 次
- guard delete：2 次
- stop idle-stage：2 次
- gate plain-shape：1 次
- guard brain-git：1 次
- guard launch：1 次
- guard push：1 次
- guard rules：1 次
- wrap-up away-wrap-up：1 次
- wrap-up other：1 次

## Commit

- `972266fb6` docs: branch-gap design — land tells the truth about distance from main
- `2630e3253` docs: branch-gap plan — five groups, branchgap and profile keys first
- `c617003e6` feat: lib/branchgap.js measures a branch's distance from its base
- `830145d86` feat: branch.limit and branch.theme keys; landClause asks off the base branch
- `0c6e14c46` fix: detached HEAD with no base prints the arrow form; only land gets the larger injection cap
- `892423c35` feat: land.js gains a --branch join, and clean sweeps the project repo
- `f93c03fd0` fix: land.js --branch conflict path checks the way back before claiming it
- `d1fff14a3` feat: land.js tag cuts an annotated snapshot tag on the base branch
- `545fe8a91` fix: land-tag test reaches the --name without a value refusal
- `585ddd106` docs: judgement 96 index row and page (Trovara branch skill gaps)
- `bfbdf5b6b` docs: snapshot tag decision; worktree habit allows tags from the base branch
- `612338353` docs: snapshot-tag decision's third section is named 放棄了什麼
- `652bce1c7` feat: task.js land tells the truth about the branch (stay, --from, distance line)
- `97f49d064` feat: task.js start records the branch, profile show reads the cwd repo
- `a53aadc0c` feat: commit.js removes a landed agent worktree's branch too
- `8eb9725e8` fix: task.js land merge refuses an empty --from
- `7b0e44e66` feat: init asks the working line; survey copies the start branch line
- `8f8c8d651` feat: task card prints how far the task ended from the base
- `a42cb16ee` docs: land and fankeel skills ask by the distance
- `9ce32ebf8` fix: survey skill shows the branch line, land stage fits its budget
- `bee96013d` fix: close-out of the branch-gap build — land rule wording restored, citations moved, design frontmatter
- `bf3b3984e` docs: documents.md cites settingsuggest.js:92 for trackedFiles
- `d252ecd9c` test: branchgap over() boundary at exactly the limit
- `260663308` docs: repoint citations this branch moved in profile.js, stages.js, task.js
- `c8072083d` docs: repoint model-3 citation of the stages.js dispatch line (804 -> 852)

## 檔案

- docs/
  - 01-guide/
    - `profile.md`
  - 02-architecture/
    - `pipeline.md`
  - 03-decisions/
    - `2026-10-02-worktree-habit.md`
    - `2026-11-16-snapshot-tag.md`
  - 90-agent/
    - judgements/
      - `2026-11-15-trovara-branch-skill-gaps.html`
      - `2026-11-15-trovara-branch-skill-gaps.md`
    - plans/
      - `2026-11-16-branch-gap-a-gap.md`
      - `2026-11-16-branch-gap-b-landjs.md`
      - `2026-11-16-branch-gap-c-taskjs.md`
      - `2026-11-16-branch-gap-d-commit.md`
      - `2026-11-16-branch-gap-design.md`
      - `2026-11-16-branch-gap-e-skills.md`
      - `2026-11-16-branch-gap-index.md`
    - reference/
      - `documents.md`
      - `registry.md`
      - `subagents.md`
    - todo/
      - `model-3.md`
  - `README.md`
- lib/
  - `branchgap.js`
  - `profile.js`
  - `settingsuggest.js`
  - `stages.js`
  - `taskcard.js`
- scripts/
  - `commit.js`
  - `land.js`
  - `task.js`
- skills/
  - fankeel/
    - `SKILL.md`
  - fankeel-build/
    - `SKILL.md`
  - fankeel-design/
    - `SKILL.md`
  - fankeel-land/
    - `SKILL.md`
  - fankeel-plan/
    - `SKILL.md`
  - fankeel-survey/
    - `SKILL.md`
  - fankeel-verify/
    - `SKILL.md`
  - `registry.json`
- tests/
  - `branchgap.test.js`
  - `commit-agent-branch.test.js`
  - `inject.test.js`
  - `land-branch.test.js`
  - `land-tag.test.js`
  - `profile-branch.test.js`
  - `profile-show-root.test.js`
  - `profile.test.js`
  - `render.test.js`
  - `skill-branch.test.js`
  - `skill-size.test.js`
  - `stages-branch.test.js`
  - `task-control.test.js`
  - `task-land-stay.test.js`
  - `task-start-branch.test.js`
  - `taskcard-gap.test.js`
