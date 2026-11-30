# 任務卡：design 畫面入口關卡：照三份 11-19 判決改 design 流程（關卡 A 三題、四張草圖、關卡 B 挑方向、手機一律問）

狀態：停在 design
停下原因：沒寫原因
最後一題：Design→Plan→未回

總耗時：248h17m　拆出任務：12 個

## 要求

design 畫面入口關卡：照三份 11-19 判決改 design 流程（關卡 A 三題、四張草圖、關卡 B 挑方向、手機一律問）

## 做到了沒

這個任務沒有列出承諾

## 還欠

- 你｜停在 design：沒寫原因｜[關卡](#/work/69d3790a/gate)

## 決定

- survey：Survey -> Design | fankeel : design 畫面入口關卡，目標那一句和 architectural 分類對嗎？ → Go to Design (Recommended)
- build：Build -> Verify | fankeel : design 畫面入口關卡，帶著 pipeline.md 未驗證的一項進 verify 嗎？ → Go to Verify (Recommended)
- verify：Verify -> Audit | fankeel : design 畫面入口關卡，帶著圖未畫出與流程未實走兩項進 audit 嗎？ → Go to Audit (Recommended)
- design：這次的情境是：你在任何專案叫 fankeel 做一件會動到畫面的工作，design 站在畫圖前要先問你三題（草圖、手機、粗細），草圖畫好再問你挑哪一張。這樣對嗎？ → 對，照這樣 (Recommended)
- design：關卡 B 挑方向那一題，四張草圖已經佔滿四個選項。「都不對，重談」和「想再加畫」要放哪裡？ → 寫在 Other 自由答案 (Recommended)
- design：Design -> Plan | fankeel : design 畫面入口關卡，照這份 spec 拆任務嗎？ → 未回

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-19 | 12m | $26.78 | [survey.md](survey.md) |
| design | 2026-11-19 | 248h5m | $0.90 | [design.md](design.md) |

設計重來：0 次（停留）

## 攔截

- 共 59 次
- guard read-only-agent：18 次
- budget other：14 次
- guard delete：8 次
- stop idle-stage：4 次
- gate preanswer：3 次
- guard launch：3 次
- guard merge：3 次
- guard other：2 次
- guard controlled-stage：1 次
- stop judgement-reply：1 次
- wake-gate other：1 次
- wrap-up away-wrap-up：1 次

## Commit

- `e2d4bfa37` docs: design entry gate spec and its three judgements
- `050c77aae` docs: design entry gate plan — index and six group plans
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
- `91c099786` docs: audit fixes for the design entry gate
- `92b6e86d7` docs: archive the design entry gate plans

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
    - judgements/
      - `2026-11-19-design-diverge-first.html`
      - `2026-11-19-design-diverge-first.md`
      - `2026-11-19-design-entry-gate.html`
      - `2026-11-19-design-entry-gate.md`
      - `2026-11-19-design-gate-wording.html`
      - `2026-11-19-design-gate-wording.md`
    - plans/
      - `2026-11-19-design-entry-gate-a-guard.md`
      - `2026-11-19-design-entry-gate-b-phone-notes.md`
      - `2026-11-19-design-entry-gate-b-phone.md`
      - `2026-11-19-design-entry-gate-c-profile-notes.md`
      - `2026-11-19-design-entry-gate-c-profile.md`
      - `2026-11-19-design-entry-gate-d-skill.md`
      - `2026-11-19-design-entry-gate-design.md`
      - `2026-11-19-design-entry-gate-e-agent-notes.md`
      - `2026-11-19-design-entry-gate-e-agent.md`
      - `2026-11-19-design-entry-gate-f-docs-notes.md`
      - `2026-11-19-design-entry-gate-f-docs.md`
      - `2026-11-19-design-entry-gate-index.md`
    - reference/
      - `enforcement.md`
      - `profile-keys.md`
      - `station.md`
      - `subagents.md`
    - todo/
      - `station-ui-13.md`
  - 99-archive/
    - `2026-11-19-design-entry-gate-a-guard.md`
    - `2026-11-19-design-entry-gate-b-phone-notes.md`
    - `2026-11-19-design-entry-gate-b-phone.md`
    - `2026-11-19-design-entry-gate-c-profile-notes.md`
    - `2026-11-19-design-entry-gate-c-profile.md`
    - `2026-11-19-design-entry-gate-d-skill.md`
    - `2026-11-19-design-entry-gate-design.md`
    - `2026-11-19-design-entry-gate-e-agent-notes.md`
    - `2026-11-19-design-entry-gate-e-agent.md`
    - `2026-11-19-design-entry-gate-f-docs-notes.md`
    - `2026-11-19-design-entry-gate-f-docs.md`
    - `2026-11-19-design-entry-gate-index.md`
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
      - `motion.md`
      - `screen-jobs.md`
      - `universal.md`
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
