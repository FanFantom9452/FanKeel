# 任務卡：design 畫面入口關卡：照三份 11-19 判決改 design 流程（關卡 A 三題、四張草圖、關卡 B 挑方向、手機一律問）

總耗時：4h29m　拆出任務：12 個

## 要求

照三份 11-19 判決改 design 流程：畫之前固定問關卡 A 三題、選發散就畫四張草圖、再問關卡 B 挑方向、手機一律問。

## 決定

- survey：Survey -> Design | fankeel : design 畫面入口關卡，目標那一句和 architectural 分類對嗎？ → Go to Design (Recommended)
- build：Build -> Verify | fankeel : design 畫面入口關卡，帶著 pipeline.md 未驗證的一項進 verify 嗎？ → Go to Verify (Recommended)
- verify：Verify -> Audit | fankeel : design 畫面入口關卡，帶著圖未畫出與流程未實走兩項進 audit 嗎？ → Go to Audit (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-19 | 12m | — | [survey.md](survey.md) |
| design | 2026-11-19 | 3m | — | [design.md](design.md) |
| plan | 2026-11-19 | 19m | 84k tok | [plan.md](plan.md) |
| build | 2026-11-19 | 1h13m | 89k tok | [build.md](build.md) |
| verify | 2026-11-19 | 16m | 2k tok | [verify.md](verify.md) |
| audit | 2026-11-19 | 10m | 6k tok | [audit.md](audit.md) |
| land | 2026-11-19 | 2h16m | 51k tok | [land.md](land.md) |

收尾距離：領先 0、落後 0、沒推 2711

## 攔截

- 共 57 次
- guard read-only-agent：18 次
- budget other：14 次
- guard delete：8 次
- gate preanswer：3 次
- guard launch：3 次
- guard merge：3 次
- guard other：2 次
- stop idle-stage：2 次
- guard controlled-stage：1 次
- stop judgement-reply：1 次
- wake-gate other：1 次
- wrap-up away-wrap-up：1 次

## Commit

- `6b547f9a0` feat: situation.js reads entry lines
- `0f06e90d1` docs: design direction.md for entry gate
- `b6231dff7` fix: pin direction, SKETCH anchor, phone lookahead
- `bd84f745d` docs: design skill points at direction.md
- `67e091eea` feat: guard refuses mockup past the entry gate
- `3c01ab2e7` fix: pin the unconfirmed-situation refusal in guard tests
- `1fc3212aa` feat: mobileDeclared returns the narrowest phone width
- `316a6e516` feat: mockup agent draws direction sketches
- `604e6a741` docs: say full mockup where a sketch skips the guide and rules
- `c9d531a7b` feat: --phone is the only way design-traits lists mobile-web
- `05283830b` feat: design.mockup auto goes through gate A
- `30403539d` docs: design.phone only picks gate A's recommended phone option
- `05f3fbfe3` docs: station-ui-13 says design.phone only picks a recommended option
- `7a78b6d3b` docs: decision record for the design entry gate
- `eaf5555ac` docs: pipeline draws gate A, sketches and gate B
- `2bd1017ea` docs: design guide asks the entry gate before the mockup
- `f1c4d50bd` docs: whole-branch review wording fixes
- `b6ad81d47` fix: sketch leaves mobile-web out unless the task is a phone screen
- `9eb6db9a1` fix: stale phone-home test and mockup agent reads the last Situation
- `ad360a964` chore: regenerate the skill registry, move citations the gate edits shifted

## 檔案

- agents/
  - `fankeel-mockup.md`
  - `fankeel-render-reviewer.md`
- docs/
  - 01-guide/
    - `design.md`
    - `profile.md`
    - `seven-stages.html`
  - 02-architecture/
    - `pipeline.md`
  - 03-decisions/
    - `2026-11-19-design-entry-gate.md`
  - 90-agent/
    - reference/
      - `profile-keys.md`
      - `station.md`
      - `subagents.md`
    - todo/
      - `station-ui-13.md`
  - `README.md`
- hooks/
  - `guard.js`
- lib/
  - `designtraits.js`
  - `profile.js`
  - `shots.js`
  - `situation.js`
- scripts/
  - `design-traits.js`
- skills/
  - fankeel-design/
    - `SKILL.md`
    - `design-guide.md`
    - `direction.md`
    - rules/
      - `a11y.md`
      - `data-extremes.md`
      - `screen-jobs.md`
  - fankeel-verify/
    - `SKILL.md`
  - `registry.json`
- tests/
  - `design-direction.test.js`
  - `design-guide.test.js`
  - `design-screen-jobs-docs.test.js`
  - `design-traits-nature.test.js`
  - `design-traits-phone.test.js`
  - `design-traits.test.js`
  - `design-widths.test.js`
  - `guard-entry-lines.test.js`
  - `guard-situation.test.js`
  - `mockup-sketch.test.js`
  - `profile-design-phone.test.js`
  - `profile.test.js`
  - `shots-mobile.test.js`
  - `situation.test.js`
  - `skill-size.test.js`
