# 任務卡：TODO 全表盤點

總耗時：4h4m　拆出任務：無

## 要求

盤點全部 TODO，把 Ready 的做完；Pane 要回到上一版的圖形，任務卡改成改動地圖。

## 決定

- survey：Survey -> Design | fankeel : TODO 全表盤點，先在 design 處理 Pane，再把其餘可做的排進 plan？ → Go to Design (Recommended)
- survey：Pane 總覽被 11-27 的 Station v3 改成文字列，要怎麼回到你要的樣子？ → 先並排看圖再定 (Recommended)
- survey：任務卡的兩條（worktree 漏欄、格式與架構圖）要怎麼做？ → 併成一件先畫卡 (Recommended)
- survey：文件裡 10 處釘了 Claude Code 版本的句子，要不要這輪在目前版本重量？ → 這輪一起重量 (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，34 個任務已提交，進 Verify 驗證嗎？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點，Pane 四項視覺成立但快速 suite 還有 2 條鄰居紅，進 Land 嗎？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-28 | 13m | 27k tok | [survey.md](survey.md) |
| design | 2026-11-28 | 1h3m | 77k tok | [design.md](design.md) |
| plan | 2026-11-28 | 27m | — | [plan.md](plan.md) |
| build | 2026-11-28 | 1h33m | — | [build.md](build.md) |
| verify | 2026-11-28 | 11m | 22k tok | [verify.md](verify.md) |
| land | 2026-11-28 | 37m | 61k tok | land.md（還沒寫） |

收尾距離：領先 0、落後 0、沒推 3611

## 攔截

- 共 65 次
- budget other：19 次
- guard other：11 次
- guard delete：10 次
- guard read-only-agent：9 次
- gate preanswer：6 次
- wake-gate other：5 次
- gate survey-links：2 次
- guard controlled-stage：2 次
- gate design-review：1 次

## Commit

- `7b1bdf88b` docs: file the Pane revert-to-visual TODO
- `73ae9ed6e` feat: pane overview v3 back to graphics
- `d2101ac05` fix: pane.ts strict types
- `3142e3ed2` fix: task card lists worktree commits and filed reports
- `3954a9daa` docs: design sources index with 1347 rule rows
- `0681a232b` feat: away-deny hook denies prompts without interrupt (partial)
- `eb39a6a31` docs: build-verify loop record and build-23 entry
- `ea6661b1a` fix: suite links node_modules into clean trees
- `77cb38f9b` docs: land test gaps record
- `18c2846f3` fix: start --todo finds holders under --claude-dir
- `10a8c464a` feat: onboard drafts a task tier for suite.json
- `3e4c0e844` fix: task card says why a report path is unreadable
- `e31554509` fix: design-sources numbered names a page with no Key insights
- `a697e6482` fix: away-deny reports swallowed errors and matches its docs
- `610cecceb` fix: suite says when it cannot read a dir to link node_modules
- `5dd1382f9` fix: onboard names a package.json it skipped
- `57ea48de2` docs: correct a donut comment and two counts
- `8077a1b77` fix: pane-status.ts strict types, development.md names --strict
- `5fedc2601` feat: task card blocks change map
- `98df9f6e1` docs: designmotionhq number-only rows filled
- `039405424` fix: suite names a red test not run at base
- `f67c2b9c5` feat: init scout drafts suite task lines
- `b4ee587d5` docs: design rules busy submit and designmotionhq write-backs
- `f847f5702` feat: station v3 shows a restart banner
- `067569e55` feat: await and pane name a brain whose hand-back was refused
- `0177be8d1` fix: task card blocks survive a rename, gap test follows filed flag
- `26545c17f` fix: designmotionhq fill cites and a pinned unaccounted list
- `8197577e9` fix: onboard test guards new SKILL wording, README names --strict
- `8a0bbb897` fix: await drops an unreachable through branch
- `1c35b67a6` feat: task page draws the change map with a side panel
- `71030306a` docs: design sources filter page
- `7777b0c77` docs: designmotionhq write-backs in operate, mobile-web, landing
- `9b0056592` docs: design guide write-backs, precise index, side-by-side rule
- `100395ab9` feat: station v3 card endpoint carries blocks
- `662627594` fix: design traits reject an unknown nature word
- `699f18eef` fix: card blocks type from ChangeMap, restart banner asserts exact
- `b3ef33254` docs: four scene cards for design
- `98753ce77` feat: component cards reach the brief through a Components line
- `7b0ac06d1` feat: rebuild the station v3 bundle with the change map and restart banner
- `4b06862af` fix: docs and flow snapshot count the nineteenth hook
- `97a32f01a` fix: unused exports, lifetime line and scratch dir from this build
- `ae2c8abaf` fix: donut sweep test follows the overview drawing donuts again

## 檔案

- .claude-plugin/
  - `plugin.json`
- `README.md`
- agents/
  - `fankeel-init-scout.md`
  - `fankeel-planner.md`
- assets/
  - station-v3/
    - `app.css`
    - `app.js`
- docs/
  - 01-guide/
    - `development.md`
  - 02-architecture/
    - `pipeline.md`
  - 90-agent/
    - records/
      - `2026-11-28-build-verify-loops.md`
      - `2026-11-28-land-test-gaps.md`
    - reference/
      - `away-stops.md`
      - components/
        - `README.md`
        - `button.md`
        - `modal.md`
        - `switch.md`
        - `tab-bar.md`
        - `text-field.md`
      - design-sources/
        - `build.js`
        - `designmotionhq-precise.md`
        - `dmhq-fill.json`
        - `html.js`
        - `index.html`
        - `rows.jsonl`
      - `design-sources.md`
      - `documents.md`
      - `ui-guide.md`
    - todo/
      - `build-23.md`
      - `pane-37.md`
- hooks/
  - `away-deny.js`
  - `pane-agents.ts`
  - `pane-status.ts`
  - `pane-svg.ts`
  - `pane.ts`
- lib/
  - `designtraits.js`
  - `onboard.js`
  - `plantasks.js`
  - `station-v3-card.js`
  - `taskcard.js`
- scripts/
  - `await.js`
  - `ledger.js`
  - `onboard.js`
  - `station.js`
  - `suite.js`
  - `task.js`
- skills/
  - fankeel-design/
    - `design-guide.md`
    - `mockup.md`
    - rules/
      - `data-extremes.md`
      - `landing.md`
      - `mobile-web.md`
      - `operate.md`
      - `saas.md`
    - scenes/
      - `README.md`
      - `destructive.md`
      - `edit-save.md`
      - `search-filter.md`
      - `wait-feedback.md`
  - fankeel-init/
    - `SKILL.md`
- station-ui/
  - src/
    - v3/
      - `Shell.tsx`
      - now/
        - `boot.test.tsx`
        - `boot.tsx`
      - task/
        - `ChangeMap.test.tsx`
        - `ChangeMap.tsx`
        - `TaskPage.test.tsx`
        - `TaskPage.tsx`
        - `task.css`
      - `types.ts`
- tests/
  - `await-stalled.test.js`
  - `away-deny.test.js`
  - `brief-components.test.js`
  - `contract.test.js`
  - `design-rules-contrary.test.js`
  - `design-rules.test.js`
  - `design-scenes.test.js`
  - `design-sources-fill.test.js`
  - `design-sources.test.js`
  - `design-traits-nature.test.js`
  - `designtraits.test.js`
  - fixtures/
    - flows/
      - `hooks.mmd`
  - `hook.test.js`
  - `onboard.test.js`
  - `pane-agents.test.js`
  - `pane-donut-once.test.js`
  - `pane-svg.test.js`
  - `pane-v3-overview.test.js`
  - `scenes-cards.test.js`
  - `station-v3-card.test.js`
  - `station-v3-reload.test.js`
  - `suite-baseline.test.js`
  - `suite-not-run-base.test.js`
  - `task-todo-holders.test.js`
  - `taskcard-gap.test.js`
  - `taskcard-worktree.test.js`
  - `taskcard.test.js`
