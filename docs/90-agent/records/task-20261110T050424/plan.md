# Plan：TODO 全表盤點

docs/90-agent/plans/2026-11-10-patrol-index.md — 5 組，17 tasks（commit 3c644b256）

A guard（2026-11-10-patrol-a-guard.md）
1. launch 放行名單縮小 — lib/guard.js, tests/guard-launch-exe.test.js, tests/guard-false-positives.test.js
2. git 讀取放行、Edit/Write 改 profile 硬停 — lib/guard.js, hooks/guard.js, tests/guard-rules-edit.test.js, tests/guard-rules-file.test.js
3. guard-15 條目改寫成剩下的繞過 — docs/90-agent/todo/guard-15.md

B render
1. 接受並忽略 --session — scripts/render.js, tests/render-session.test.js
2. --max 管整次截圖 — scripts/render.js, tests/render-max.test.js

C station
1. gate 頁英文標籤進字串表 — assets/station/gate-tab.js, assets/station/i18n.js, tests/station-gate-decisions.test.js
2. 手機 plain 只濾缺段 — lib/mobile.js, tests/station-mobile-gate-plain.test.js
3. 週報按鈕 44px — assets/station/weekly-page.css, tests/station-weekly-tap.test.js

D scripts
1. await 每個 gate 階段都印 page — scripts/await.js, tests/await.test.js
2. group commit 檔帶 plan stem — lib/handoff.js, lib/render.js, tests/handoff-commit-stem.test.js
3. nature: 不分大小寫、--nature 拒旗標 — lib/designtraits.js, scripts/design-traits.js
4. rules 說明 --nature landing --saas 載什麼 — skills/fankeel-design/rules/saas.md, app.md
5. intends 收多份 plan — scripts/task.js, tests/task-intends-many.test.js
6. why.js 沒 docs 樹時說明 — scripts/why.js, tests/why-no-tree.test.js

E docs
1. fankeel-explain 補 gate 規則 — skills/fankeel-explain/SKILL.md
2. 關掉 altitude 追蹤 — docs/90-agent/todo/altitude-1.md
3. 2.1.316 重跑 stage-agents-10 — `Dispatch: user`

constraints: 每份各自從 CONTRIBUTING.md、package.json、map.md 抄
lint: 五份皆 `fankeel ledger — lint: clean`
reviewer: 17 gaps, fixed（A 4、B 2、C 3、D 5、E 3）；D 的 station.md:348 不改，因為那句講報告檔名，不是 commit 檔名
intends: index 讀到 0 路徑（正是 D5 要修的 bug）；neighbours none

```json gate
{
  "plain": {
    "done": "我把 survey 的 16 筆工作拆成五組計畫，派人寫好並逐份審過。",
    "result": "五組共 17 個 task，lint 全部乾淨，審查找到的 17 處缺口都修好了。",
    "decide": "請決定是否照這份計畫進 build。",
    "risk": "計畫裡的程式碼還沒跑過；E 組最後一項要你自己用 2.1.316 重跑。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照五組 17 task 開工嗎？",
      "options": [
        {"label": "Go to Build (Recommended)", "description": "核准 2026-11-10-patrol-index.md 與五份組計畫，build 照 A–E 同時跑，同檔的 task 由 ready 排先後。"},
        {"label": "Stay in Plan", "description": "plain-language.md 有個多出的反引號吃掉「## Gate 前的白話說明」標題，要不要加進 E 組一起修。"},
        {"label": "暫停", "description": "停在 plan，next 設為「計畫已 commit 3c644b256，待核准進 build」。"}
      ],
      "multiSelect": false
    }
  ],
  "next": "計畫已 commit 3c644b256，待核准進 build"
}
```
