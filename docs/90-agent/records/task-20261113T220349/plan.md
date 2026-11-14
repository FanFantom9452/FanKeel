docs/90-agent/plans/2026-11-14-todo-sweep-index.md — 10 tasks in 5 groups (committed c169e3fe8)

A land 紀錄與鎖（2026-11-14-todo-sweep-a-land.md）
1. landlog 步驟紀錄與 land 鎖 — lib/landlog.js, tests/landlog.test.js
2. land.js merge 記錄、取鎖、檢查 main，加 resume — scripts/land.js, tests/land.test.js
3. version.js 與 record.js 讀紀錄、中斷重跑端到端、關 land-17 — scripts/version.js, scripts/record.js, docs/90-agent/todo/land-17.md

B audit 被拒紀錄（-b-audit.md）
4. docs-audit `--reject` 並略過被拒候選 — scripts/docs-audit.js, tests/docs-audit.test.js
5. audit SKILL 寫入被拒紀錄、開 retro-2 條目、關 audit-13 — skills/fankeel-audit/SKILL.md, docs/90-agent/todo/retro-2.md, audit-13.md

C 監控站（-c-station.md）
6. session 頁鍵經過專案清單 — lib/station.js:785-1470, tests/station-list-pkey.test.js
7. 鑽入格指名路線圖 — .fankeel/render.json, tests/render-drill-cells.test.js, station-96.md

D 跨專案查（-d-why.md）
8. why.js 加 `--projects` — scripts/why.js, tests/why.test.js, why-2.md

E land 文件，等 A（-e-landdoc.md）
9. 寫明 main 先合進分支沒有腳本檢查 — skills/fankeel-land/SKILL.md, docs/01-guide/development.md, tests/worktree-land-order.test.js
10. land 失敗段改成先跑 `land.js resume`，關 land-16 — skills/fankeel-land/SKILL.md, land-16.md

constraints: 每組 7 到 11 行，從 map.md 與 CLAUDE.md 產生
lint: 索引 clean；E 組 clean；A、B、C、D 組只剩別組的設計 promise（5、11、16、16 行，Coverage 已註明歸屬）
reviewer: 五個 fankeel-reviewer 共找到 8 處，修了 5 處：C 組補寫任務卡分頁結果，E 組補關 land-16 與 resume 無紀錄的那一句。另 3 處不改：「新檔寫 Modify」是 plan 的慣例，因為 Files 只有 Modify、Read、Test 三種；B 組 module.exports 只是描述少寫。

設計檔的未驗證點已查清：docs-audit.js 的 sweep 自己產生 merge、move、cut 候選，所以略過被拒項寫在腳本裡；程式碼刪減由 reviewer 提出，那一半寫在 audit SKILL。整套量速（test-19）不在任何組，因為它要在 verify 單獨跑三次。所有 task 都派 sonnet（floor），沒有一條要求更高 effort。

reads:
docs/90-agent/plans/2026-11-14-todo-sweep-index.md — 五組、共用介面與 build 順序
docs/90-agent/plans/2026-11-14-todo-sweep-a-land.md — land 紀錄的三個 task，E 組等它
docs/90-agent/plans/2026-11-14-todo-sweep-e-landdoc.md — SKILL 位元組只剩 14 的餘裕
.fankeel/build/task-20261113T220349/context.md — 這輪記下的事實

```json gate
{
  "plain": {
    "done": "我派五個 planner 各寫一組 plan，再派五個 reviewer 審，修掉其中五處缺口，計畫已 commit。",
    "result": "這輪共 10 個 task 分五組，A、B、C、D 可同時做，E 組要等 A 組的 land.js resume 做完。",
    "decide": "你要決定照這份 plan 開始 build，以及 build 之後的關卡要不要全部照 Recommended 走。",
    "risk": "鑽入格的原因只靠讀程式推出，沒在瀏覽器確認，所以要等 verify 重拍；land SKILL 只剩 14 位元組餘裕，因此文字要逐字照抄。"
  },
  "questions": [
    {
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這份 plan 開始 build？",
      "header": "Plan→Build",
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准 plan 開始 build，五組 10 個 task 都派 sonnet；之後每個關卡自動選 Recommended，硬停留到收工清單。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核准 plan 開始 build，但 build、verify、land 的關卡都停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "留在 plan 改某一組，例如把 E 組併進 A 組，或把鑽入格那條改成先在瀏覽器查清再修。"
        },
        {
          "label": "暫停 Plan",
          "description": "先停在這裡，plan 已 commit，之後從 Plan 的關卡接著回答。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "Plan gate：核准五組 10 個 task 的 plan，開始 build"
}
```
