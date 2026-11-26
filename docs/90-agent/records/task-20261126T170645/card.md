# 任務卡：design-31：流程表 scenes 欄、封閉詞表、design-traits --scene 與 5 條 lint

總耗時：1h52m　拆出任務：無

## 要求

從「流程表 scenes 欄」那條 TODO 開始做：設計稿流程表加 scenes 欄，用封閉詞表標每條流程碰到的使用時刻，並加上檢查

## 決定

- survey：Survey -> Design | fankeel : 流程表 scenes 欄，照 bounded 進 design 嗎？ → Go to Design (Recommended)
- build：Build -> Verify | fankeel : 流程表 scenes 欄已做完，進 verify 嗎？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : 修正已提交，進 verify 重驗嗎？ → Go to Verify (Recommended)
- verify：Verify -> Build | fankeel : 驗證沒過，退回 build 修 3 個壞掉的測試與 lint 行為嗎？ → Back to Build (Recommended)
- verify：Verify -> Land | fankeel : 流程表 scenes 欄驗過了，進 Land 嗎？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-27 | 6m | 2k tok | [survey.md](survey.md) |
| design | 2026-11-27 | 9m | 27k tok | [design.md](design.md) |
| build | 2026-11-27 | 8m | 64k tok | [build.md](build.md) |
| verify | 2026-11-27 | 27m | 55k tok | [verify.md](verify.md) |
| build | 2026-11-27 | 22m | — | [build-2.md](build-2.md) |
| verify | 2026-11-27 | 18m | — | [verify-2.md](verify-2.md) |
| land | 2026-11-27 | 22m | 48k tok | [land.md](land.md) |

收尾距離：領先 0、落後 0、沒推 3408

## 攔截

- 共 14 次
- gate preanswer：5 次
- budget other：2 次
- guard delete：2 次
- gate gate19-format：1 次
- guard controlled-stage：1 次
- guard merge：1 次
- guard other：1 次
- guard read-only-agent：1 次

## Commit

- `7ece3a32d` feat: scenes column, closed word list and --scene lint (design-31)
- `a42e0d3d7` fix: ledger lint 不把提醒算成 finding，補 scenes 測試

## 檔案

- agents/
  - `fankeel-render-reviewer.md`
- docs/
  - 90-agent/
    - reference/
      - `documents.md`
- lib/
  - `designtraits.js`
  - `plantasks.js`
- scripts/
  - `design-traits.js`
  - `ledger.js`
- skills/
  - fankeel-design/
    - `SKILL.md`
    - scenes/
      - `README.md`
- tests/
  - `design-guide.test.js`
  - `design-scenes.test.js`
  - `render-walk.test.js`
