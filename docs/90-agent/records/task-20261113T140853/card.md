# 任務卡：背景瀏覽器紀錄器：定時記下 headless 瀏覽器數量與由哪個工具啟動，下次卡住時抓出元兇（不走 API 網路）

狀態：已收尾

總耗時：2h4m　拆出任務：3 個

## 要求

自己寫一個背景瀏覽器紀錄器，記下 headless 瀏覽器數量和由哪個工具開的，下次卡住時抓出元兇，不走 API 或網路。

## 做到了沒

這個任務沒有列出承諾

## 還欠

沒有還欠

## 決定

- survey：Survey -> Design | fankeel : 背景瀏覽器紀錄器，自己寫、不靠外部服務，照此進設計？ → Go to Design (Recommended)
- plan：Plan -> Build | fankeel : 背景瀏覽器紀錄器拆成三個任務、全部派 sonnet，照此進 build？ → Go to Build — 交棒，之後全部走 Recommended (Recommended)
- build：Build -> Verify | fankeel : 背景瀏覽器紀錄器，修正輪缺 render 判決與 12 條位移引用，下一步？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : 背景瀏覽器紀錄器，三項回修已完成，進 Verify 嗎？ → Go to Verify (Recommended)
- verify：Verify -> Build | fankeel : 背景瀏覽器紀錄器有兩個缺陷，source.test.js 變紅與 owners 誤報，要退回 build 嗎？ → Back to Build (Recommended)
- verify：Verify -> Land | fankeel : 背景瀏覽器紀錄器，第二輪驗證通過，進 Land 嗎？ → Go to Land (Recommended)
- design：→Plan → 未回
- design：→Plan → 拉到 NAS 外面有時候會有問題 有辦法統一定義一個位置嗎?
- design：→Plan → Stay in Design
- design：要改哪裡 → 可以讓使用者指定 或是和 CLAUDE 安裝位置相同, 統一位置的預設值
- design：→Plan → Go to Plan (Recommended)
- land：Land→收工 → 未回
- land：Land→收工 → Wrap up — 收工 (Recommended)
- land：下一步 → 兩個都做 (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-14 | 19m | $17.41 | [survey-2.md](survey-2.md) |
| design | 2026-11-14 | 8m | $1.45 | [design-2.md](design-2.md) |
| plan | 2026-11-14 | 14m | $3.66 | [plan-2.md](plan-2.md) |
| build | 2026-11-14 | 48m | $4.75 | [build-2.md](build-2.md) |
| verify | 2026-11-14 | 6m | $2.71 | [verify-2.md](verify-2.md) |
| build | 2026-11-14 | 9m | — | [build-3.md](build-3.md) |
| verify | 2026-11-14 | 5m | — | [verify-3.md](verify-3.md) |
| land | 2026-11-14 | 15m | $2.88 | [land-2.md](land-2.md) |

設計重來：0 次（停留）

## 攔截

- 共 34 次
- budget other：15 次
- gate preanswer：5 次
- guard one-await：5 次
- guard delete：2 次
- gate no-report：1 次
- gate plain-shape：1 次
- guard brain-git：1 次
- guard controlled-stage：1 次
- guard read-only-agent：1 次
- stop idle-stage：1 次
- wrap-up other：1 次

## Commit

- `5ddcfce69` docs: browser recorder design
- `3c5d2ff7a` docs: browser recorder plan
- `ed675fcbe` feat: add localDir and machine-only local.dir key
- `ca2e3137a` feat: add browser sampling and per-tool record
- `e7cff4602` fix: profile comment names local.dir beside ui.lang
- `bafee2f06` feat: add browsers record/show command and station sampler
- `c4ae16177` test: assert station close() stops the browser sampler
- `e3aea2a9d` fix: browser recorder reports its own failures
- `993ef7b7a` fix: browser recorder owners treats all-parents-exited as empty
- `894b98fcf` docs: file the playwright-alternatives judgement
- `aa65c4359` docs: update moved line references after profile.js and station.js edits
- `6e5da5f4f` docs: quote the design's source path so docs-check watches it

## 檔案

- docs/
  - 01-guide/
    - `profile.md`
  - 90-agent/
    - judgements/
      - `2026-11-13-playwright-alternatives.html`
      - `2026-11-13-playwright-alternatives.md`
    - plans/
      - `2026-11-14-browser-recorder-design.md`
      - `2026-11-14-browser-recorder.md`
    - reference/
      - `station.md`
      - `subagents.md`
  - `README.md`
- lib/
  - `browsers.js`
  - `localdir.js`
  - `profile.js`
  - `reap.js`
- scripts/
  - `browsers.js`
  - `station.js`
- tests/
  - `browsers-cli.test.js`
  - `browsers.test.js`
  - `localdir.test.js`
  - `station-browsers.test.js`
