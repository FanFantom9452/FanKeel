# 任務卡：TODO 寫成像 plan 任務：要做的、驗收、不算完成三段，todo.js new/done 用 script 擋文字遊戲與繞過（含 --from 拿掉、完成條件空話、done 不跑驗收）

總耗時：10h6m　拆出任務：無

## 要求

TODO 寫成像 plan 任務：要做的、驗收、不算完成三段，todo.js new/done 用 script 擋文字遊戲與繞過（含 --from 拿掉、完成條件空話、done 不跑驗收）

## 決定

- survey：Survey -> Design | fankeel : TODO 驗收用 script 擋繞過，需求與七站路線可以嗎？ → Go to Design (Recommended)
- build：Build -> Verify | fankeel : TODO 三段驗收，build 已完成，要進 verify 嗎？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : TODO 三段驗收，六個變異與 --transcript 繞過補完了，進 verify 重驗嗎？ → Go to Verify (Recommended)
- verify：Verify -> Audit | fankeel : TODO 三段驗收，驗證有六個存活變異和一個 --transcript 繞過，要往哪走？ → Back to Build (Recommended)
- verify：Verify -> Audit | fankeel : TODO 三段驗收，七個變異都殺掉了，--transcript 關了，進 Audit 嗎？ → Go to Audit (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-28 | 12m | 2k tok | [survey.md](survey.md) |
| design | 2026-11-28 | 10m | 13k tok | [design.md](design.md) |
| plan | 2026-11-28 | 54m | 107k tok | [plan.md](plan.md) |
| build | 2026-11-29 | 3h49m | — | [build.md](build.md) |
| verify | 2026-11-29 | 1h5m | — | [verify.md](verify.md) |
| build | 2026-11-29 | 37m | — | [build-2.md](build-2.md) |
| verify | 2026-11-29 | 19m | — | [verify-2.md](verify-2.md) |
| audit | 2026-11-29 | 12m | 40k tok | [audit.md](audit.md) |
| land | 2026-11-29 | 2h48m | 65k tok | land.md（還沒寫） |

收尾距離：領先 0、落後 0、沒推 3799

## 攔截

- 共 116 次
- budget other：42 次
- guard read-only-agent：23 次
- guard delete：18 次
- guard other：10 次
- gate preanswer：6 次
- wake-gate other：3 次
- gate gate19-format：2 次
- guard merge：2 次
- away-deny permission：1 次
- dispatch-gate dispatch-inflight：1 次
- gate handover：1 次
- guard controlled-stage：1 次
- guard launch：1 次
- guard one-await：1 次
- guard stage-agents：1 次
- relay-cap other：1 次
- stop idle-stage：1 次
- wrap-up away-wrap-up：1 次

## Commit

- `259f4d72d` docs: TODO 驗收三段與 script 擋繞過的設計稿（design-intent）
- `145f19c00` docs: TODO 驗收三段的計畫索引與七組計畫（design-intent）
- `167760f48` docs: TODO upstream-1、station-ui-28、pane-38（驗收三段任務範圍外）
- `e1303f4cb` docs: TODO pane-38 改號 pane-39（主 checkout 已有鄰座的 pane-38）
- `3afa31bc1` feat: todolint 讀驗收三段、算雜湊、實跑檢查
- `0660758a1` fix: negations 排除別人類與引用列
- `c2988821e` fix: runCheck 擋 .. 與絕對路徑，measure 不收被殺的執行
- `d87215899` feat: todolint 的 lint 擋三段寫法與已綠的驗收
- `a973639c1` fix: lint 擋跑不起來的驗收指令與絕對的要做路徑
- `ea8394c77` fix: lint 要求 vitest 已安裝、目標是檔案不是目錄
- `075cddb88` feat: todo close 先驗鎖與 commit 範圍再寫
- `0d4205983` fix: todo close 的 limit 檢查、git 錯誤與中文路徑
- `5947740e3` feat: todo close 實跑驗收、核對基準與使用者的話
- `cdd978b35` docs: lockedOf 的註解和 NO_REPO 的說法一致
- `2342e2973` feat: todo new 跑 lint 並蓋 accept:，done 逐行印拒絕
- `4cb73fad8` fix: done 只對真的驗收失敗印「沒過的檢查」開頭
- `3fdbc2d58` feat: todo rewrite、lint --all，amend 擋三段，todo-check 核對 accept:
- `04cb9d73a` fix: rewrite 連 驗收改過 那行一起 lint
- `a0309b011` docs: todo 參考頁與 todo-writer 改成三段與 accept:
- `25f314669` docs: todo 參考頁的 accept、雜湊、done 檢查與 limit 說法照程式改正
- `a6f871c27` docs: skill 三份的 TODO 寫法改成三段與驗收
- `bdbfdccb0` docs: land、retro-all、init 的 TODO 寫法改成三段，done 被拒就停
- `9ceace75a` feat: stages 規則句改成要做的／驗收／不算完成
- `d849e3f96` feat: station 新增 TODO 也過 lint 並寫 accept:
- `d17ec71be` feat: Pane 的 TODO 詳情讀 ## 驗收
- `559806fce` docs: TODO 三段驗收重寫 await-30、away-16、build-23、init-5
- `8d24b8fcd` docs: TODO 三段驗收重寫 mod-2、pane-33、pane-37、render-17
- `fabd91591` docs: TODO 三段驗收重寫 suite-11、suite-12，搬入 inject-8
- `659a68e92` docs: TODO 三段驗收重寫 design-21、hooks-4、render-16、test-30，搬入 inject-10
- `a999fb471` docs: TODO 三段驗收重寫 upstream-1、station-ui-28、pane-39
- `69a078756` docs: TODO 三段驗收重寫 ask-4 至 design-30 八條 watch
- `7d492f8d5` docs: TODO 三段驗收重寫 design-33 至 flaky-4 八條 watch
- `eacd2bdb7` docs: TODO 三段驗收重寫 flaky-5 至 pane-21 八條 watch
- `1f58bba2b` docs: TODO 三段驗收重寫 pane-30 至 render-2 八條 watch
- `48a75abd6` docs: TODO 三段驗收重寫 stage-agents-10 至 survey-8 八條 watch
- `f9a4023e0` docs: TODO 三段驗收重寫 test-1 至 chartroom-1 八條 watch／blocked
- `12fc6f129` docs: TODO 三段驗收重寫 design-25 至 verify-11 七條 blocked，搬入 inject-9
- `a77dd784f` test: station 新增 TODO 沒有 user: 與引判決沒 --from 要被拒
- `e2f775ae6` fix: Pane 詳情讀所有 ## 驗收 段，只收 run:／measure:／user: 項
- `c68d89b07` docs: TODO mod-2 的行號、init-5 已記進 seen、inject-8 結果寫回本條
- `9186126bd` docs: TODO test-19、station-ui-24、test-14 補回被刪的完成門檻
- `08274f957` docs: pane-39 改引程式碼行、引用行號跟上、sources 補 inject-8
- `9ac035805` fix: todo close 不再自己 require 對話與 live，import 迴圈解開
- `47eeb35c6` test: 三個測試的條目補 accept，init 斷言改新措辭
- `c9836bf22` fix: todo done 只認 --session 找到的對話，路徑檢查看每個 token
- `34ba77fa7` fix(todo): drop the dead 完成條件 helper and old body wording
- `40770f424` docs: land todo acceptance — archive plans, rewrite merged TODOs

## 檔案

- agents/
  - `fankeel-todo-writer.md`
- docs/
  - 01-guide/
    - `profile.md`
  - 02-architecture/
    - `pipeline.md`
    - `users.md`
  - 03-decisions/
    - `2026-11-29-todo-acceptance.md`
  - 90-agent/
    - plans/
      - `2026-11-28-todo-acceptance-a-lint-notes.md`
      - `2026-11-28-todo-acceptance-a-lint.md`
      - `2026-11-28-todo-acceptance-b-done-notes.md`
      - `2026-11-28-todo-acceptance-b-done.md`
      - `2026-11-28-todo-acceptance-c-cli-notes.md`
      - `2026-11-28-todo-acceptance-c-cli.md`
      - `2026-11-28-todo-acceptance-d-negations-notes.md`
      - `2026-11-28-todo-acceptance-d-negations.md`
      - `2026-11-28-todo-acceptance-design.md`
      - `2026-11-28-todo-acceptance-e-entries-notes.md`
      - `2026-11-28-todo-acceptance-e-entries.md`
      - `2026-11-28-todo-acceptance-f-unowned-notes.md`
      - `2026-11-28-todo-acceptance-f-unowned.md`
      - `2026-11-28-todo-acceptance-g-surfaces-notes.md`
      - `2026-11-28-todo-acceptance-g-surfaces.md`
      - `2026-11-28-todo-acceptance-index.md`
    - reference/
      - `claude-cookbook.md`
      - `collisions.md`
      - `documents.md`
      - `improvement-brief.md`
      - `profile-keys.md`
      - `registry.md`
      - `sources.md`
      - `station.md`
      - `subagents.md`
      - `todo.md`
    - todo/
      - `agent-4.md`
      - `ask-4.md`
      - `audit-1.md`
      - `audit-10.md`
      - `await-15.md`
      - `await-30.md`
      - `away-14.md`
      - `away-16.md`
      - `away-5.md`
      - `build-17.md`
      - `build-23.md`
      - `chartroom-1.md`
      - `compact-9.md`
      - `design-18.md`
      - `design-21.md`
      - `design-25.md`
      - `design-30.md`
      - `design-32.md`
      - `design-33.md`
      - `design-37.md`
      - `docs-24.md`
      - `docs-25.md`
      - `entry-1.md`
      - `entry-4.md`
      - `explain-2.md`
      - `flaky-1.md`
      - `flaky-3.md`
      - `flaky-4.md`
      - `flaky-5.md`
      - `flaky-6.md`
      - `foreign-model-4.md`
      - `foreign-model-5.md`
      - `guard-23.md`
      - `hooks-4.md`
      - `init-5.md`
      - `inject-10.md`
      - `inject-8.md`
      - `inject-9.md`
      - `mod-2.md`
      - `model-3.md`
      - `pane-18.md`
      - `pane-21.md`
      - `pane-30.md`
      - `pane-33.md`
      - `pane-34.md`
      - `pane-35.md`
      - `pane-37.md`
      - `pane-38.md`
      - `pane-39.md`
      - `plugin-2.md`
      - `ponytail-1.md`
      - `record-7.md`
      - `record-8.md`
      - `render-16.md`
      - `render-17.md`
      - `render-2.md`
      - `stage-agents-10.md`
      - `stall-1.md`
      - `station-103.md`
      - `station-121.md`
      - `station-122.md`
      - `station-123.md`
      - `station-124.md`
      - `station-99.md`
      - `station-ui-12.md`
      - `station-ui-21.md`
      - `station-ui-24.md`
      - `station-ui-27.md`
      - `station-ui-28.md`
      - `station-ui-29.md`
      - `station-ui-30.md`
      - `station-ui-31.md`
      - `station-ui-32.md`
      - `station-ui-33.md`
      - `suite-11.md`
      - `suite-12.md`
      - `survey-1.md`
      - `survey-2.md`
      - `survey-8.md`
      - `test-1.md`
      - `test-14.md`
      - `test-19.md`
      - `test-30.md`
      - `test-8.md`
      - `todo-12.md`
      - `todo-13.md`
      - `tour-2.md`
      - `upstream-1.md`
      - `verify-11.md`
  - 99-archive/
    - `2026-11-28-todo-acceptance-a-lint-notes.md`
    - `2026-11-28-todo-acceptance-a-lint.md`
    - `2026-11-28-todo-acceptance-b-done-notes.md`
    - `2026-11-28-todo-acceptance-b-done.md`
    - `2026-11-28-todo-acceptance-c-cli-notes.md`
    - `2026-11-28-todo-acceptance-c-cli.md`
    - `2026-11-28-todo-acceptance-d-negations-notes.md`
    - `2026-11-28-todo-acceptance-d-negations.md`
    - `2026-11-28-todo-acceptance-design.md`
    - `2026-11-28-todo-acceptance-e-entries-notes.md`
    - `2026-11-28-todo-acceptance-e-entries.md`
    - `2026-11-28-todo-acceptance-f-unowned-notes.md`
    - `2026-11-28-todo-acceptance-f-unowned.md`
    - `2026-11-28-todo-acceptance-g-surfaces-notes.md`
    - `2026-11-28-todo-acceptance-g-surfaces.md`
    - `2026-11-28-todo-acceptance-index.md`
  - `README.md`
- hooks/
  - `pane-status.ts`
  - `pane-survey.ts`
- lib/
  - `stages.js`
  - `todo.js`
  - `todolint.js`
  - `upstream.js`
- scripts/
  - `record.js`
  - `station.js`
  - `todo-check.js`
  - `todo.js`
- skills/
  - fankeel/
    - `SKILL.md`
  - fankeel-audit/
    - `SKILL.md`
  - fankeel-build/
    - `SKILL.md`
  - fankeel-init/
    - `SKILL.md`
  - fankeel-land/
    - `SKILL.md`
  - fankeel-retro-all/
    - `SKILL.md`
  - fankeel-survey/
    - `SKILL.md`
- tests/
  - `init-todo-ask.test.js`
  - `pane-survey.test.js`
  - `pane-todo-press.test.js`
  - `stages-archive-deferred.test.js`
  - `stages.test.js`
  - `station-todo-files.test.js`
  - `todo-amend.test.js`
  - `todo-check-claims.test.js`
  - `todo-check-folder.test.js`
  - `todo-check-gap.test.js`
  - `todo-done-verify.test.js`
  - `todo-files.test.js`
  - `todo-from.test.js`
  - `todo-gap-wording-a.test.js`
  - `todo-gap-wording-b.test.js`
  - `todo-gap-wording-c.test.js`
  - `todo-gap.test.js`
  - `todo-new-barepath.test.js`
  - `todo-new-reason.test.js`
  - `todo-reference-wording.test.js`
  - `todo-rewrite.test.js`
  - `todo-root-worktree.test.js`
  - `todo-skill-wording-a.test.js`
  - `todo-skill-wording-b.test.js`
  - `todolint.test.js`
  - `upstream-negation.test.js`
