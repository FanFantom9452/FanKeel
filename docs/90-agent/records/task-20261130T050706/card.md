# 任務卡：有 fankeel 任務的 session 收工、down、暫停時自動打包完整對話，供回顧與 retro-all

總耗時：3h9m　拆出任務：無

## 要求

開過 fankeel 任務的 session 停下時，自動把完整對話打包存好，之後才回顧得到

## 決定

- survey：Survey -> Design | fankeel : 有 fankeel 任務的 session 自動打包完整對話，可以進設計了嗎？ → Go to Design (Recommended)
- build：Build -> Verify | fankeel : 自動打包已做完並通過相關測試，進驗證嗎？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : 三處修正已完成，進驗證嗎？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : 驗證完成，有兩個小瑕疵，進收工還是回 build 修？ → Back to Build (Recommended)
- verify：Verify -> Land | fankeel : 修正都成立，進 Land 嗎？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-30 | 9m | 8k tok | [survey.md](survey.md) |
| design | 2026-11-30 | 5m | 2k tok | [design.md](design.md) |
| build | 2026-11-30 | 45m | — | [build.md](build.md) |
| verify | 2026-11-30 | 31m | 57k tok | [verify.md](verify.md) |
| build | 2026-11-30 | 3m | — | [build-2.md](build-2.md) |
| verify | 2026-11-30 | 46m | — | [verify-2.md](verify-2.md) |
| land | 2026-11-30 | 50m | 57k tok | land.md（還沒寫） |

收尾距離：領先 0、落後 0、沒推 4091

## 攔截

- 共 13 次
- gate preanswer：4 次
- guard delete：3 次
- budget other：2 次
- guard merge：2 次
- gate handover：1 次
- stop idle-stage：1 次

## Commit

- `2e5b843c3` feat: record.js session --auto packs without a record
- `6e0f795c6` feat: autoPack starts the pack detached
- `b26c05a18` feat: pack the conversation when a task stops
- `9a799c678` feat: SessionEnd packs this session's conversation
- `c5df72b0b` docs: land reuses the automatic bundle
- `1340cdf90` test: auto-pack through down, leave hook, lock and cleanup
- `bea666096` fix: auto-pack uses writeAtomic and the land skill stays under its cap
- `d13760880` fix: autopack start log line and two misplaced comments

## 檔案

- hooks/
  - `leave.js`
- lib/
  - `autopack.js`
- scripts/
  - `record.js`
  - `task.js`
- skills/
  - fankeel-land/
    - `SKILL.md`
- tests/
  - `autopack.test.js`
  - `record-bundle.test.js`
