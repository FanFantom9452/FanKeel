# 任務卡：TODO 全表盤點

總耗時：5h26m　拆出任務：無

## 要求

盤點全部 TODO，把能直接做的 14 條做完。

## 決定

- survey：Survey -> Design | fankeel : TODO 全表盤點，14 條 do now 進 design 嗎？ → Go to Design (Recommended)
- survey：你說以前的 station 比較好讀，指的是哪一版？ → 更早的非 React 頁
- build：Build -> Verify | fankeel : TODO 全表盤點，G 的手機重判與寫法設定還沒完成，要進 Verify 嗎？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，m-away 兩格未拍，要進 Verify 嗎？ → Go to Verify (Recommended)
- verify：Verify -> Build | fankeel : TODO 全表盤點，render 判決是 recapture，要回 Build 嗎？ → Back to Build (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點，m-away-long 有溢出，要進 Land 嗎？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-18 | 1h9m | $2.89 | [survey.md](survey.md) |
| design | 2026-11-19 | 4m | $0.62 | [design.md](design.md) |
| plan | 2026-11-19 | 1h9m | $15.19 | [plan.md](plan.md) |
| build | 2026-11-19 | 1h44m | — | [build.md](build.md) |
| verify | 2026-11-19 | 21m | 34k tok | [verify.md](verify.md) |
| build | 2026-11-19 | 15m | — | [build-2.md](build-2.md) |
| verify | 2026-11-19 | 30m | — | [verify-2.md](verify-2.md) |
| land | 2026-11-19 | 14m | 5k tok | [land.md](land.md) |

收尾距離：領先 0、落後 0、沒推 2582

## 攔截

- 共 46 次
- guard delete：16 次
- gate preanswer：5 次
- guard read-only-agent：5 次
- guard rules：5 次
- budget other：3 次
- gate gate19-format：2 次
- gate handover：2 次
- guard launch：2 次
- guard other：2 次
- gate away-unanswered：1 次
- guard controlled-stage：1 次
- stop idle-stage：1 次
- wrap-up away-wrap-up：1 次

## Commit

- `5a106f09e` feat: fanout.js write --agents and fanoutOf
- `f5eebc409` feat: shared dur, median, toneOf helpers
- `5080e7bef` feat: await.js hands a fanout report to the controller
- `b0efa8a07` feat: stage agent hands its fan-out over instead of waiting
- `fd415be22` chore: live.ts takes dur from format.ts, drops dead exports
- `3ff0d472b` chore: sessions.ts uses the shared median and dur
- `8e704165b` chore: Now uses the shared dur, median and toneOf
- `1330a70ba` fix: stop button refusal reads in Chinese
- `b9abf36f1` chore: hrefOf takes only page keys, spendToday removed
- `a8ef53dce` chore: remove unmounted Weekly, tests use WeeklyPane
- `f1407368a` chore: List exports only StaleCard and useStale
- `28984c85d` chore: Projects page says 卡住 instead of Blocked
- `c9f285b0a` chore: Projects uses the shared dur and median
- `03b578eab` chore: Mobile and Session use shared helpers, desktop tone
- `bc5571bac` feat: button hit area and search box focus ring
- `270c2d876` fix: Spend top-list links carry a title
- `1e9d97bcb` chore: remove dead CSS classes, add css-dead test
- `225f0068f` chore: refresh stale route comment, fix selector spacing
- `31ee8767d` fix: mobile tab spacing, photo input; rebuild bundle
- `b8fe883dd` docs: station.md citations follow the redone station
- `ce5bc83a0` docs: why two timing tests go red under the full suite
- `b729c6c2d` docs: report wording candidate B written, not yet live
- `62c794b3a` docs: mobile render re-judge record, recapture verdict
- `a02f51c26` docs: station.md session head, mobile 現在 tab, stale clearing
- `245d69055` chore: drop unused dur and median re-export shims
- `209b313c8` docs: timing section says full suite, judgement says key unset
- `13b520f93` fix: render cells follow the redesigned /m page and wait for data
- `1be3c0bad` docs: file two /m and desktop tap-target TODO entries from the render verify

## 檔案

- .fankeel/
  - `prose.md`
  - `render.json`
- agents/
  - `fankeel-brain.md`
- assets/
  - station-v2/
    - `app.css`
    - `app.js`
- docs/
  - 01-guide/
    - `troubleshooting.md`
  - 90-agent/
    - judgements/
      - `2026-11-15-plain-output-rules-compare.md`
    - records/
      - task-20261118T155556/
        - `render-mobile.md`
    - reference/
      - `station.md`
    - todo/
      - `station-108.md`
      - `station-ui-8.md`
      - `station-ui-9.md`
- lib/
  - `children.js`
  - `handoff.js`
- scripts/
  - `await.js`
  - `fanout.js`
- station-ui/
  - src/
    - components/
      - `Docs.css`
      - `Docs.test.tsx`
      - `List.test.tsx`
      - `List.tsx`
      - `Mobile.css`
      - `Mobile.test.tsx`
      - `Mobile.tsx`
      - `Now.test.tsx`
      - `Now.tsx`
      - `Projects.test.tsx`
      - `Projects.tsx`
      - `Session.test.tsx`
      - `Session.tsx`
      - `Settings.css`
      - `Spend.test.tsx`
      - `Spend.tsx`
      - `Weekly.css`
      - `Weekly.test.tsx`
      - `Weekly.tsx`
      - ui/
        - `button.test.tsx`
        - `button.tsx`
        - `css-dead.test.ts`
    - `index.css`
    - lib/
      - `format.test.ts`
      - `format.ts`
      - `live.test.ts`
      - `live.ts`
      - `model.js`
      - `route.test.ts`
      - `route.ts`
      - `sessions.test.ts`
      - `sessions.ts`
- tests/
  - `await-agents-fanout.test.js`
  - `fanout-agents.test.js`
  - fixtures/
    - `mobile-station.js`
  - `station-doc.test.js`
  - `station-v2-model.test.js`
