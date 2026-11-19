# design — design 畫面入口關卡

## Situation

誰：在任何專案叫 fankeel 做一件會動到畫面的工作的使用者。
什麼情況：需求只講目標時 AI 收窄成一種排法，看到畫面才發現方向錯（271dac13）；AI 自己決定手機版（Trovara）。
Q1. 畫圖之前，我能不能先決定要不要畫、畫幾張、多細、要不要手機？
Q2. 草圖畫好之後，我能不能挑一張（或說都不對、混搭、加畫）再畫完整圖？
confirmed: 對，照這樣 — 關卡 B 的都不對／加畫／混搭寫在 Other 自由答案。

前端判定：不是前端工作（改的是 fankeel 的 design 流程，不畫任何畫面），所以不畫 mockup。

情境確認後，design 對每件前端工作固定送關卡 A 三題（畫面草圖、手機版、草圖粗細），答案寫成 `mockup:` 一行；選發散就派四張只排版、靜態、不 review 的草圖，再送關卡 B 一題挑方向，寫成 `direction:`；guard 對兩行把關，render.json 窄頁不再代答手機，`auto` 不再跳過。

| file | change | dispatch |
|---|---|---|
| skills/fankeel-design/direction.md（新） | 關卡 A/B 全文、草圖規則、Figures 表 | implementer, opus |
| skills/fankeel-design/SKILL.md、rules/screen-jobs.md | 指向 direction.md；手機三步與 auto 段換短句；Not-a-defect 補一句 | implementer, opus |
| agents/fankeel-mockup.md | `direction sketch:` 分支：版面層、靜態、不 review | implementer, opus |
| lib/situation.js、hooks/guard.js | 讀最後一個 Situation 的 `mockup:`／`direction:`，四條拒絕 | implementer, opus |
| lib/designtraits.js、scripts/design-traits.js、lib/shots.js | 拿掉窄頁代答，加 `--phone`，`mobileDeclared` 只回寬度 | implementer, opus |
| lib/profile.js | 兩鍵說明；auto 子句去 `unasked` | implementer, opus |
| tests/ | 新測試＋改綁舊規則的六支 | 隨各列 |
| docs/03-decisions、docs/01-guide/design.md、profile.md、pipeline.md | 決策紀錄與說明同步 | implementer, sonnet |

proves it done: guard 對沒有 `mockup:` 的 design.md 拒絕 mockup 派工（今天放行）；Trovara 形狀 render.json 不傳 `--phone` 不列 mobile-web（今天列）。
against the map: docs/01-guide/design.md（現行頁，:85、:101 寫只畫一張，會跟著改）。
unverified: 哪些規則模組算版面層，要 plan 讀過每個 `## Draw` 才定。
spec: docs/90-agent/plans/2026-11-19-design-entry-gate-design.md

read at design: docs/90-agent/plans/2026-11-19-design-entry-gate-design.md

```json gate
{
  "plain": {
    "done": "做了什麼：我照三份判決和你剛才兩個回答寫了 spec，並把三份判決一起 commit 進 worktree。",
    "result": "結果：關卡 A 三題、四張草圖、關卡 B 一題挑方向、guard 四條、手機改成一律問，九節都寫進 spec。",
    "decide": "要你決定：照這份 spec 進 plan 拆任務。",
    "risk": "還沒驗過或有風險：版面層模組清單是推論；token 數字只來自一個 session；guard 看不出 AI 是不是真的問過。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : design 畫面入口關卡，照這份 spec 拆任務嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "核准 spec：關卡 A 三題、四張只排版草圖、關卡 B 挑方向、guard 四條、手機一律問；依據三份 11-19 判決。"
        },
        {
          "label": "Stay in Design",
          "description": "spec 哪一節要改；你說哪裡，我改完再問。"
        },
        {
          "label": "暫停",
          "description": "停在 design，next 設為「從 design 關卡接著做：核准 spec 後進 plan」。"
        }
      ]
    }
  ],
  "next": "從 design 關卡接著做：核准 spec 後進 plan。"
}
```
