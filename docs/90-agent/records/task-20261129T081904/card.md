# 任務卡：第二批每輪注入縮減：刪改 reader 判為模糊原則的注入文字（站規則、ALWAYS、表頭），前後各跑 eval

總耗時：4h11m　拆出任務：無

## 要求

第二批每輪注入縮減：刪改 reader 判為模糊原則的注入文字（站規則、ALWAYS、表頭），前後各跑 eval

## 決定

- survey：Survey -> Design | fankeel : 第二批每輪注入縮減，照 bounded 進 design 嗎？ → Go to Design (Recommended)
- build：Build -> Verify | fankeel : 注入縮減已改完，先跑 after eval 再進 verify 嗎？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : 兩項新紅已修、security-lens 3/3，要進 Verify 嗎？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : 完整套件多兩項紅、eval 一題退步，要回 Build 修嗎？ → Back to Build (Recommended)
- verify：Verify -> Land | fankeel : 兩個新紅已修、eval 3/3，要進 Land 嗎？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-29 | 26m | 2k tok | [survey.md](survey.md) |
| design | 2026-11-29 | 1h45m | — | [design.md](design.md) |
| build | 2026-11-29 | 29m | 84k tok | [build.md](build.md) |
| verify | 2026-11-29 | 30m | 34k tok | [verify.md](verify.md) |
| build | 2026-11-29 | 19m | — | [build-2.md](build-2.md) |
| verify | 2026-11-29 | 11m | — | [verify-2.md](verify-2.md) |
| land | 2026-11-29 | 31m | 13k tok | land.md（還沒寫） |

收尾距離：領先 0、落後 0、沒推 3906

## 攔截

- 共 139 次
- guard read-only-agent：59 次
- budget other：55 次
- guard other：10 次
- gate preanswer：4 次
- guard controlled-stage：2 次
- stop idle-stage：2 次
- stop judgement-reply：2 次
- gate gate19-format：1 次
- guard brain-git：1 次
- guard delete：1 次
- guard merge：1 次
- wake-gate other：1 次

## Commit

- `733c1999f` fix: cut five vague injected sentences, add costliest line
- `55da3cc56` fix: shift four enforcement.md lib/stages.js cites after the cuts
- `6d5e969ac` docs: eval summaries before and after the second inject cut
- `c00da5bd8` fix: trim build skill under its cap, give the prompt.all test a stage that can go over
- `9b1b9e324` docs: TODO for survey doc-differs, karpathy flip note
- `cff803f16` docs: list this task's pages citing the segment report

## 檔案

- docs/
  - 02-architecture/
    - `pipeline.md`
  - 90-agent/
    - judgements/
      - `2026-10-26-karpathy-skills.md`
    - reference/
      - `claude-cookbook.md`
      - `enforcement.md`
      - `improvement-brief.md`
      - `sources.md`
    - reports/
      - `eval-after-cut-2.json`
      - `eval-before-cut-2.json`
      - `inject-segment-measure.md`
    - todo/
      - `inject-11.md`
- lib/
  - `gatereport.js`
  - `stages.js`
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
  - `gatereport.test.js`
  - `pipeline-doc.test.js`
  - `profile.test.js`
  - `stages-branch.test.js`
  - `stages.test.js`
