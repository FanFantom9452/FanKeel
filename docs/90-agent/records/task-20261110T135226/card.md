# 任務卡：anthropics/skills 借鑑判決歸檔與 replay 案查核

狀態：已收尾

總耗時：2h31m　拆出任務：無

## 要求

參考 anthropics/skills 官方 skill 庫，看有什麼值得 fankeel 借；最後只做其中兩項。

## 做到了沒

這個任務沒有列出承諾

## 還欠

- agent｜land.md 還沒寫｜無

## 決定

- survey：Survey -> Build | fankeel : 借鑑第 2、3 件，冷讀者測試要放在哪裡？ → Go to Build (Recommended)
- build：Build -> Verify | fankeel : .gitignore 已加 .playwright-mcp/，是否進入驗證？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : sources.md 的 Cited by 已補齊、該測試全過，是否進入驗證？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : 套件仍有一項鄰居造成的紅（sources.md Cited by），是否進入 Land？ → Go to Land (Recommended)
- verify：Verify -> Land | fankeel : sources.md 已補齊、render 兩測試曾單獨通過但本輪完整 suite 仍紅，是否進入 Land？ → Go to Land (Recommended)
- land：Land→Build → Back to Build (Recommended)
- land：Land→收工 → Stay in Land (Recommended)
- land：Land→收工 → Stay in Land (Recommended)
- land：Land→收工 → 未回
- land：Land→收工 → Wrap up — 收工 (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-10 | 18m | $9.97 | [survey.md](survey.md) |
| build | 2026-11-10 | 50m | $2.13 | [build.md](build.md) |
| verify | 2026-11-10 | 14m | $0.98 | [verify.md](verify.md) |
| land | 2026-11-10 | 14m | $5.15 | land.md（還沒寫） |
| build | 2026-11-10 | 3m | — | [build-2.md](build-2.md) |
| verify | 2026-11-10 | 13m | — | [verify-2.md](verify-2.md) |
| land | 2026-11-10 | 39m | — | [land-2.md](land-2.md) |

## 攔截

- 共 0 次

## Commit

- `994a5c3ae` docs: eval intake rule and writer cold-reader test
- `429cd3b07` chore: ignore .playwright-mcp/ screenshots
- `ef9583706` docs: evals intake rule - drop unsupported W-OUT sentence, say prior paid replay runs did not remove the rule
- `5c20cc97d` docs: sources.md - complete three Cited by rows
- `8b124631a` docs: sources.md - list build-2 record in three Cited by cells

## 檔案

- `.gitignore`
- agents/
  - `fankeel-brain.md`
- docs/
  - 90-agent/
    - reference/
      - `evals.md`
      - `sources.md`
