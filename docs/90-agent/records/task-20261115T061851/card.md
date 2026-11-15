# 任務卡：TODO 全表盤點：Ready 五項

總耗時：3h21m　拆出任務：10 個

## 要求

TODO 全表盤點 Ready 五項，另加 Pane 圓盤、Spend 改名、按鈕四種狀態與 design 模型比較

## 決定

- survey：Survey -> Design | fankeel : TODO 全表盤點：Ready 五項，要照這份清單進 design 嗎？ → Go to Design (Recommended)
- survey：Open station 慢在 9.6 MB 的資料每次請求都重算（1 到 1.8 秒），要怎麼處理？ → 開一個 TODO 我要全部移植 所有 STATION 功能 不可以做簡單遷移 我要全套
- plan：Plan -> Build | fankeel : TODO 全表盤點：Ready 五項，照四組十個 task 開始 build 嗎？ → Go to Build — 交棒，之後全部走 Recommended (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點 Ready 五項，四組都建好了，進 verify 嗎？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點 Ready 五項，兩個已確認缺口補完，怎麼走？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點 Ready 五項，對手找到兩個已確認缺口，怎麼走？ → Back to Build (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點 Ready 五項，兩個缺口已補並驗過，怎麼走？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-15 | 21m | 59k tok | [survey.md](survey.md) |
| design | 2026-11-15 | 47m | 73k tok | [design.md](design.md) |
| plan | 2026-11-15 | 34m | 16k tok | [plan.md](plan.md) |
| build | 2026-11-15 | 34m | — | [build.md](build.md) |
| verify | 2026-11-15 | 10m | 44k tok | [verify.md](verify.md) |
| build | 2026-11-15 | 9m | — | [build-2.md](build-2.md) |
| verify | 2026-11-15 | 11m | — | [verify-2.md](verify-2.md) |
| land | 2026-11-15 | 35m | 61k tok | [land.md](land.md) |

## 攔截

- 共 39 次
- guard read-only-agent：14 次
- guard one-await：7 次
- guard delete：6 次
- budget other：5 次
- gate preanswer：4 次
- gate unchanged：1 次
- stop idle-stage：1 次
- wrap-up other：1 次

## Commit

- `fabf86ff3` docs: todo station-101 — port every station page to v2 at full parity
- `ec16b5112` docs: todo tune-10 — draggable tune tray, @-mention on element click
- `85e9b6a23` docs: task-20261115T061851 plan — TODO sweep in four groups (Pane draw, Pane input, suite and rejects, reports)
- `0ff1a957a` feat: Pane 叫法統一為主對話／前景 agent／Workflow，加開啟中與空 tab 文字 (pane-23)
- `1648d2213` feat: rejected.js keeps turned-down slimmer and retro proposals
- `ca8cbaf52` feat: land and retro-all keep turned-down retro hunks
- `e2c4696e0` feat: suite.js marks a red run that is mostly ETIMEDOUT
- `65e8890fd` fix: Pane view 區塊補灰色 rail，說明頁換新叫法 (pane-23)
- `08a381b55` fix: Pane 路線圓盤在主對話列之上也畫出 (pane-22)
- `c4a37e886` feat: Pane 可按目標畫出平常、滑過、按下、按完四種狀態 (pane-24)
- `40a43f28d` docs: foreign-2 — Trovara branches report
- `4731a258d` docs: design-16 — design model blind test, keep Opus 5.5 medium
- `88759b267` docs: close foreign-2 and design-16
- `476c28107` fix: Pane 花費標頭總額與卡片同一種四捨五入，補圓盤退路測試 (pane-24)
- `a714d9f1c` docs: todo pane-22 pane-23 pane-24 done
- `b360b55c8` fix(pane): hit layers post hover, left press and release; Pane keeps them as the Mark
- `ec28231a5` feat(pane): Open station says 開啟中… on Desktop and the terminal until the browser answers or 5 s
- `1fe2ac5e7` docs: pane-tabs.ts hit layer now posts hover, press and release
- `b4369e68c` fix: rejected.js exports only what is imported, sources.md row for the Trovara branches report
- `1d2f1eea6` docs: Trovara report explains 99 vs 87 (git branch -a = 87 local + 12 remote-tracking)
- `71dde9ce6` fix: todo count Buttons go through pressStation; test the suite stall line
- `88b0c22a3` docs: TODO sweep 11-15 report and its index rows
- `f7c35c141` chore: 0.227.0 - Pane 圓盤、四種狀態與開啟中；suite 標出機器卡住（新功能，minor）
- `4108f226e` docs: sweep land fixes — Trovara cited-by, two TODO entries
- `127b69e71` docs: TODO-SWEEP-261115 cited by docs/README.md
- `6270bf715` docs: close the 11-15 sweep — record, three TODOs, plans archived

## 檔案

- .claude-plugin/
  - `plugin.json`
- agents/
  - `fankeel-retro.md`
  - `fankeel-slimmer.md`
- docs/
  - 01-guide/
    - `profile.md`
    - `what-runs.md`
  - 02-architecture/
    - `layout.md`
  - 90-agent/
    - judgements/
      - `2026-11-12-design-ux-thinking-weak.html`
      - `2026-11-12-design-ux-thinking-weak.md`
    - plans/
      - `2026-11-15-todo-sweep-a-pane-draw.md`
      - `2026-11-15-todo-sweep-b-pane-input.md`
      - `2026-11-15-todo-sweep-c-suite-reject.md`
      - `2026-11-15-todo-sweep-d-reports.md`
      - `2026-11-15-todo-sweep-index.md`
    - records/
      - `2026-11.md`
    - reference/
      - `sources.md`
    - reports/
      - `2026-11-15-todo-sweep.md`
      - `2026-11-15-trovara-branches.md`
    - todo/
      - `await-25.md`
      - `design-16.md`
      - `flaky-8.md`
      - `foreign-2.md`
      - `land-18.md`
      - `pane-21.md`
      - `pane-22.md`
      - `pane-23.md`
      - `pane-24.md`
      - `retro-2.md`
      - `station-101.md`
      - `station-96.md`
      - `tune-10.md`
  - 99-archive/
    - `2026-11-15-todo-sweep-a-pane-draw.md`
    - `2026-11-15-todo-sweep-b-pane-input.md`
    - `2026-11-15-todo-sweep-c-suite-reject.md`
    - `2026-11-15-todo-sweep-d-reports.md`
    - `2026-11-15-todo-sweep-index.md`
  - `README.md`
- hooks/
  - `pane-lang.ts`
  - `pane-status.ts`
  - `pane-svg.ts`
  - `pane-tabs.ts`
  - `pane.ts`
- `package.json`
- scripts/
  - `rejected.js`
  - `suite.js`
- skills/
  - fankeel/
    - `SKILL.md`
  - fankeel-ask/
    - `SKILL.md`
  - fankeel-audit/
    - `SKILL.md`
  - fankeel-build/
    - `SKILL.md`
  - fankeel-design/
    - `SKILL.md`
  - fankeel-explain/
    - `SKILL.md`
  - fankeel-init/
    - `SKILL.md`
  - fankeel-land/
    - `SKILL.md`
  - fankeel-phone/
    - `SKILL.md`
  - fankeel-plan/
    - `SKILL.md`
  - fankeel-retro-all/
    - `SKILL.md`
  - fankeel-stall/
    - `SKILL.md`
  - fankeel-station/
    - `SKILL.md`
  - fankeel-survey/
    - `SKILL.md`
  - fankeel-upgrade/
    - `SKILL.md`
  - fankeel-verify/
    - `SKILL.md`
  - fankeel-weekly/
    - `SKILL.md`
- tests/
  - `pane-lang.test.js`
  - `pane-status.test.js`
  - `pane-svg.test.js`
  - `pane.test.js`
  - `rejected.test.js`
  - `skill-size.test.js`
  - `suite-stall.test.js`
