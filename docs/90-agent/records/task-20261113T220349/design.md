# Design：TODO 全表盤點 — land 紀錄、land 鎖、audit 被拒紀錄

方法：land 每個會重複的副作用（merge、version、record、card）前後在 task build 目錄的 `land-log.jsonl` 各記一行，重跑時已完成的步驟直接略過；land merge 前取 `.fankeel/land.lock` 並確認主 checkout 在 main；audit 被拒的提議寫進 `.fankeel/audit.json` 的 `rejected`，下次列候選時略過。

不是前端工作：三件都不在畫面上，所以不畫 mockup。其餘五條 do-now（監控站頁鍵、跨專案查、worktree 收尾對文件、鑽入格查修再拍、整套量速）已在 survey 定好範圍，直接進 plan。

| file | change | dispatch |
|---|---|---|
| lib/landlog.js | 新檔：begin/done/state，逐行 append 的 jsonl | implementer, sonnet |
| scripts/land.js | merge 讀紀錄略過已完成、取鎖、檢查 main；加 `resume` | implementer, sonnet |
| scripts/version.js | 紀錄已有 version 且版號不同時拒絕；done 時釋放鎖 | implementer, sonnet |
| scripts/record.js | write 在 record 已 done 時不再附加 | implementer, sonnet |
| skills/fankeel-land/SKILL.md | 失敗段改為先跑 `land.js resume` | implementer, sonnet |
| scripts/docs-audit.js | `--reject`，列候選略過 rejected，印 `rejected earlier: N` | implementer, sonnet |
| skills/fankeel-audit/SKILL.md | gate 後對每條被拒提議跑 `--reject`；提刪減前讀 rejected | implementer, sonnet |

proves it done: tests/landlog.test.js 在 merge、version 完成後模擬中斷，重跑後版號只升一次、record 只一節（現在沒有 land-log，會失敗）；land.test.js 持鎖與非 main 兩種拒絕；docs-audit.test.js `--reject` 後同一候選消失。
against the map: .fankeel/map.md 只列 docs-audit.js 一行說明，沒有和 land 鎖或 audit.json 衝突的現行頁；skills/fankeel-land/SKILL.md:386-388 會被改寫。
unverified: docs-audit.js 本身有沒有輸出 merge/move/cut 候選——reader 說它只印清單，程式碼刪減由 reviewer 提出，所以略過 rejected 可能要落在 SKILL 給 reviewer 的 brief，而不是 docs-audit.js。
spec: docs/90-agent/plans/2026-11-14-land-log-design.md

slimmer、retro 也有被拒提議不記的問題（agents/fankeel-slimmer.md:68），這輪不做，plan 會另開一條 TODO。

```json gate
{
  "plain": {
    "done": "我派兩個 reader 讀了 land 的每個副作用和 audit 的提議流程，寫了一份設計檔。",
    "result": "land 每步前後記一行，重跑會略過做完的步驟；land 合併前要拿鎖並確認在 main；audit 被拒的提議記在 audit.json，下次不再提。",
    "decide": "你要決定照這份設計排 plan，還是先改其中一段。",
    "risk": "docs-audit.js 是否真的產生刪減候選我沒開檔確認，因為程式碼刪減是 reviewer 提的，所以略過被拒項可能要寫在 SKILL 而不是腳本裡。"
  },
  "questions": [
    {
      "question": "Design -> Plan | fankeel : TODO 全表盤點，照這份設計排 plan？",
      "header": "Design→Plan",
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "核准設計檔 2026-11-14-land-log-design.md：land 四步紀錄與 resume、land 鎖、audit 被拒清單，連同其餘五條排 plan。"
        },
        {
          "label": "Stay in Design",
          "description": "還沒定的是鎖要不要把 version 也包進去：現在設計是 version done 時才釋放，中斷在中間會讓鎖留著直到 session 結束。"
        },
        {
          "label": "暫停",
          "description": "停在 design gate；next 設成「Design gate：核准 land 紀錄與 audit 被拒紀錄的設計」。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "Design gate：核准 land 紀錄與 audit 被拒紀錄的設計"
}
```
