# 任務卡：判官題目與判決頁看得懂：不用代號、術語先白話、後果寫使用者會看到的事、問前冷讀者檢查

狀態：已收尾

總耗時：1h28m　拆出任務：無

## 要求

判官出給人的題目和判決頁要讓人看得懂，不用代號，術語先講白話。

## 做到了沒

這個任務沒有列出承諾

## 還欠

沒有還欠

## 決定

- survey：Survey -> Design | fankeel : 判官題目看得懂，歸為 bounded、走 design 嗎？ → Go to Design (Recommended)
- build：Build -> Verify | fankeel : 判官題目看得懂已做完，接受代號檢查偶爾誤擋並進入驗證？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : 判官題目看得懂驗證完，兩條檢查沒有測試保護，要進入 land 嗎？ → Go to Land (Recommended)
- design：Design→Build → 未回
- design：Design→Build → Go to Build (Recommended)
- design：預答 → 全部預答：每站走標 Recommended 的那一項
- land：Land→收工 → Wrap up — 收工 (Recommended)
- land：合進 main → 請那個 session 自己合 (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-10 | 8m | $14.38 | [survey-2.md](survey-2.md) |
| design | 2026-11-10 | 4m | $0.77 | [design-2.md](design-2.md) |
| build | 2026-11-10 | 29m | $3.30 | [build-2.md](build-2.md) |
| verify | 2026-11-11 | 19m | $1.73 | [verify-2.md](verify-2.md) |
| land | 2026-11-11 | 28m | $4.93 | [land-2.md](land-2.md) |

設計重來：0 次（停留）

## 攔截

- 共 0 次

## Commit

- `d5a847976` feat: plain-language rules for judge ask human
- `b847a8413` fix: narrow option-code check and scan reason for terms
- `57644b86f` test: correct comment on what optionCodes flags

## 檔案

- agents/
  - `fankeel-judge.md`
- docs/
  - 90-agent/
    - reference/
      - `plain-language.md`
- lib/
  - `askhuman.js`
  - `judgepage.js`
  - `plain.js`
- tests/
  - `askhuman.test.js`
  - `judge-page.test.js`
