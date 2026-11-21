# 任務卡：TODO 全表盤點

總耗時：1h12m　拆出任務：無

## 要求

TODO 全表盤點第三輪：把 Ready 裡現在就能做的幾條做完並關檔

## 決定

- survey：Pane 實機點 tab、遠端 chip 實按、k-ready 第三項、手機版難用點，這四條要你在 Desktop 親手做，這次要排嗎？ → 這次不排
- survey：Survey -> Plan | fankeel : TODO 全表盤點，照這份清單進 plan 嗎？ → Go to Plan (Recommended)
- build：Build -> Verify | fankeel : TODO 全表盤點，O、I 已完成、F 截圖未拍，進 Verify 嗎？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : TODO 全表盤點，快速測試 2 紅是鄰居的檔案，進 Land 嗎？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-21 | 6m | 2k tok | [survey.md](survey.md) |
| plan | 2026-11-21 | 17m | — | [plan.md](plan.md) |
| build | 2026-11-21 | 30m | 44k tok | [build.md](build.md) |
| verify | 2026-11-21 | 8m | 4k tok | [verify.md](verify.md) |
| land | 2026-11-21 | 11m | 5k tok | [land.md](land.md) |

收尾距離：領先 0、落後 0、沒推 2887

## 攔截

- 共 7 次
- guard delete：3 次
- gate preanswer：2 次
- gate gate19-format：1 次
- guard other：1 次

## Commit

- `d67a51fce` fix: docs.json 的 bucket 可以指單一檔 (docs-22)
- `4ed74b4dd` docs: review.ts 註解不再講舊 Sessions 頁 (station-115)
- `d8730917f` chore: TODO 面板的樣式搬到 TodoPanel.css，刪掉沒人 import 的 Projects.css 與 Sessions.css
- `e5bfd8574` chore: Mobile.tsx 與 lib/sessions.ts 拿掉只有測試在用的名字
- `010629e0b` chore: lib/spend.ts 拿掉 typesOf、topOf、Top、dailyOf
- `0b737827c` test: 拿掉讀已刪的 Project.tsx 的過時測試
- `e6378f20e` docs: phoneWhy 註解與 station.md 的 Mobile.tsx 行號跟上刪掉的名字
- `0a75e6208` chore: 關掉 docs-22 與 station-115
- `12b2d2da7` chore: 重建 station-v2 bundle，帶進第三輪 O、I 的改動
- `8174aee2e` docs: documents.md 的 lib/docs.js 行號跟上 roleOf、bucketOf 多出的兩行

## 檔案

- assets/
  - station-v2/
    - `app.css`
    - `review.js`
- docs/
  - 90-agent/
    - reference/
      - `documents.md`
      - `station.md`
    - todo/
      - `docs-22.md`
      - `station-115.md`
- lib/
  - `docs.js`
- station-ui/
  - src/
    - components/
      - `Mobile.test.tsx`
      - `Mobile.tsx`
      - `PageTaps.test.ts`
      - `Projects.css`
      - `Sessions.css`
      - `TodoPanel.css`
      - `TodoPanel.test.tsx`
      - `TodoPanel.tsx`
    - lib/
      - `phoneWhy.ts`
      - `review.ts`
      - `sessions.test.ts`
      - `sessions.ts`
      - `spend.test.ts`
      - `spend.ts`
- tests/
  - `docs-single-file-bucket.test.js`
