# 任務卡：交棒時 stop 與 gate 對人在不在的判斷一致（away-18），並修 worktree 裡 suite.js 找不到 session

狀態：停在 land
停下原因：沒寫原因
最後一題：Verify→Land→Go to Land (Recommended)

總耗時：2h25m　拆出任務：無

## 要求

交棒後就算使用者說過話，Stop hook 也要跟 gate 用同一個交棒判斷；worktree 裡的 suite.js 不加 --root 也要找得到 session

## 做到了沒

這個任務沒有列出承諾

## 還欠

- agent｜land.md 還沒寫｜無
- 你｜停在 land：沒寫原因｜[關卡](#/work/dcde5e34/gate)

## 決定

- survey：Survey -> Design | fankeel : 交棒時 stop 與 gate 判斷一致＋worktree 裡 suite.js 找 session，照 bounded 進 design？ → Go to Design (Recommended)
- build：Build -> Verify | fankeel : 交棒判斷與 suite 找 session 已做完，整套 suite 因鎖未跑出，進 verify 嗎？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : 交棒判斷與 suite 找 session 已驗過，有一個測試缺口，進 land 嗎？ → Go to Land (Recommended)
- design：Design -> Build | fankeel : 交棒時 stop 與 gate 判斷一致＋worktree 裡 suite.js 找 session，照這個設計做嗎？ → Go to Build — 交棒，之後全部走 Recommended (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-30 | 11m | 2k tok | [survey.md](survey.md) |
| design | 2026-11-30 | 17m | 3k tok | [design.md](design.md) |
| build | 2026-11-30 | 45m | 18k tok | [build.md](build.md) |
| verify | 2026-11-30 | 56m | — | [verify.md](verify.md) |
| land | 2026-11-30 | 16m | 33k tok | land.md（還沒寫） |

收尾距離：領先 0、落後 0、沒推 10

設計重來：0 次（停留）

## 攔截

- 共 10 次
- guard delete：3 次
- gate preanswer：2 次
- guard read-only-agent：2 次
- budget other：1 次
- guard other：1 次
- wrap-up other：1 次

## Commit

- `80c722c6b` fix: stop hook keeps handover after the user spoke
- `6c524a629` fix: suite.js and rejected.js find the root from a subdirectory
- `8a347c011` docs: TODO gate-30 mid-stage question marks build.md asked
- `450d134d2` docs: registry.md spokeAt and nudge rows follow lib/stop.js no longer reading spokeAt

## 檔案

- docs/
  - 02-architecture/
    - `pipeline.md`
  - 90-agent/
    - reference/
      - `registry.md`
    - todo/
      - `gate-30.md`
- hooks/
  - `inject.js`
- lib/
  - `stop.js`
- scripts/
  - `rejected.js`
  - `suite.js`
- tests/
  - `stop-handover-spoke.test.js`
  - `stop.test.js`
  - `suite-worktree-root.test.js`
