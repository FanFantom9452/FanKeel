# plan — design 畫面入口關卡

docs/90-agent/plans/2026-11-19-design-entry-gate-index.md — 12 tasks in 6 groups (commit 050c77aae, fk/69d3790a)

A guard
1. situation.js 讀最後一個 Situation、解析 `mockup:`／`direction:` — lib/situation.js, tests/situation.test.js
2. guard 四條拒絕 — hooks/guard.js, tests/guard-situation.test.js, tests/guard-entry-lines.test.js
D skill
1. direction.md 與測試 — skills/fankeel-design/direction.md, tests/design-direction.test.js, tests/design-guide.test.js
2. SKILL.md 指向 direction.md、手機一句、screen-jobs — SKILL.md, rules/screen-jobs.md, tests/skill-size.test.js
B phone（等 D）
1. `mobileDeclared(root)` 只回寬度 — lib/shots.js, tests/shots-mobile.test.js
2. mobile-web 只跟 `--phone` — lib/designtraits.js, scripts/design-traits.js, 四支 design-traits 測試
E agent（等 D）
1. mockup agent 草圖分支 — agents/fankeel-mockup.md, tests/mockup-sketch.test.js
C profile（等 B）
1. auto 子句去 unasked、auto 區塊回上限內 — lib/profile.js, docs/01-guide/profile.md, tests/profile.test.js
2. design.phone 只決定建議項 — lib/profile.js, profile-keys.md, tests/profile-design-phone.test.js
F docs（等全部）
1. 決策紀錄 — docs/03-decisions/2026-11-19-design-entry-gate.md
2. pipeline.md 畫關卡 A、草圖、關卡 B — docs/02-architecture/pipeline.md
3. 使用指南 DESIGN 節 — docs/01-guide/design.md（fankeel-writer）

constraints: 各組自 map.js、CONTRIBUTING.md、package.json 與既有測試產生
lint: index clean；各組只剩他組承諾
reviewer: 6 個，A clean，B 4、C 1、D 5、E 4、F 4 處，已修
warn: TODO 全表盤點 + station 版面重新設計 @ build — lib/profile.js（C 組也改它；分支各自，merge 時可能衝突）

found:
- station-ui/src/lib/profile-setup.ts:58 與 assets/station-v2/app.js 仍寫 auto「不問就畫」，鄰座正改 station-ui，不在本任務 — station-ui-14

```json gate
{
  "plain": {
    "done": "做了什麼：我寫了 index，派六個 planner 各寫一組 plan，再派六個 reviewer 檢查，修掉 18 處問題後 commit。",
    "result": "結果：12 個 task 分六組，A 與 D 先跑，B、E 接著，C 再來，F 最後；index lint 乾淨。",
    "decide": "要你決定：照這份 plan 進 build，交棒後全部走建議項，或每站照問。",
    "risk": "還沒驗過或有風險：plan 裡的測試都還沒跑過；B 做完到 C 做完之間 hook-reads-profile 會紅；鄰座也在改 lib/profile.js。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : design 畫面入口關卡，照這 12 個 task 開工嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准六組 12 個 task 並開始 build；之後每個關卡自動走建議項，push 與合併排進收工清單。不刪任何檔。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核准同一份 plan 並開始 build；之後每個關卡照常停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "某一組的拆法或內容要改；你說哪組，我改完再問。"
        },
        {
          "label": "暫停 Plan",
          "description": "停在 plan，next 設為「plan 已 commit 050c77aae，核准後進 build」。"
        }
      ]
    }
  ],
  "next": "plan 已 commit 050c77aae，核准後進 build。"
}
```
