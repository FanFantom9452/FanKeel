# 任務卡：land 只測自己的 commit：suite 在乾淨的臨時 checkout（HEAD＋本任務 commit）跑，不被鄰座未提交檔或紅燈卡住

總耗時：1h23m　拆出任務：無

## 要求

同時開很多 session 時，land 不要再因為鄰座的未提交檔或紅燈卡住等人

## 決定

- survey：Survey -> Design | fankeel : land 只測自己的 commit，照 bounded 進 design 嗎？ → Go to Design (Recommended)
- build：Build -> Verify | fankeel : land 只測自己的 commit 已建好，進 verify 嗎？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : land 只測自己的 commit 驗完了，進 land 嗎？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-13 | 15m | 2k tok | [survey-2.md](survey-2.md) |
| design | 2026-11-13 | 1m | — | [design-2.md](design-2.md) |
| build | 2026-11-13 | 34m | 18k tok | [build-2.md](build-2.md) |
| verify | 2026-11-13 | 14m | 4k tok | [verify-2.md](verify-2.md) |
| land | 2026-11-13 | 19m | 9k tok | [land-2.md](land-2.md) |

## 攔截

- 共 30 次
- budget other：15 次
- guard read-only-agent：5 次
- guard one-await：3 次
- gate preanswer：2 次
- stop idle-stage：2 次
- guard delete：1 次
- stop judgement-reply：1 次
- wrap-up other：1 次

## Commit

- `0a967c831` feat: suite runs in a clean checkout, --baseline mine
- `3b63bc3dc` docs: land tests what is committed
- `2cd64b1fa` docs: todo design-17 design stage redesign
- `0c6ab1725` fix: clean-run owner lines and land skill byte cap

## 檔案

- docs/
  - 01-guide/
    - `development.md`
  - 90-agent/
    - todo/
      - `design-17.md`
- lib/
  - `suite.js`
- scripts/
  - `suite.js`
- skills/
  - fankeel-land/
    - `SKILL.md`
- tests/
  - `suite-clean.test.js`
  - `suite-owner.test.js`
  - `suite-tap-line.test.js`
  - `suite.test.js`
