docs/90-agent/plans/2026-11-19-todo-patrol-2-index.md — 18 tasks in 7 groups

A pane
1. Desktop Pane 不畫 main 列 — hooks/pane-status.ts, hooks/pane.ts, tests/pane-main-spend.test.js
2. 遠端 chip 被拒時跳 toast 說原因 — hooks/pane.ts, tests/pane-remote-press.test.js
3. Desktop 實機——遠端 chip 三態與六個 tab（你親手做）— .fankeel/build/task-20261119T011018/pane-desktop.md

B ui-css
1. 手機 /m 分頁間距與問答框選項點擊區 — station-ui/src/components/Mobile.css, Mobile.test.tsx
2. 專案頁與 Sessions 頁點擊區加大到 44px — Projects.css, Sessions.css, PageTaps.test.ts
3. Docs 搜尋列的專案名不先被截 — Docs.css, Docs.test.tsx

C ui-logic（等 B 與 F）
1. 停了沒收卡在時鐘落後資料時也顯示時長 — station-ui/src/lib/sessions.ts, Sessions.tsx
2. TODO 卡片改寫「卡住」 — TodoPanel.tsx, Project.tsx, TodoPanel.test.tsx
3. 重建 bundle，render reviewer 獨立重判 /m 與 Sessions 頁 — assets/station-v2/app.js, app.css

D todo
1. knip 6.46.1 重量 build-17 — docs/90-agent/todo/build-17.md
2. 關 station-ui-7，foreign-1 等到 11-26 — station-ui-7.md, foreign-1.md

E todo-wait
1. cache-2、cache-3、prose-1 移到 Blocked
2. test-19、station-103 重蓋日期，station-103 記下手機版難用的原話與原因
3. chartroom-1、audit-1 重蓋日期

F title
1. station 標題只換成 Fankeel — station-ui/src/components/Shell.tsx, lib/mobile.js, Shell.test.tsx

G design（依序）
1. profile key `design.phone` — lib/profile.js, docs/01-guide/profile.md, docs/90-agent/reference/profile-keys.md
2. design 依 key 畫手機框、未設只問一次 — lib/designtraits.js, skills/fankeel-design/SKILL.md
3. design 談到缺口自己派 reader，記成 `read at design:` — skills/fankeel-design/SKILL.md, scripts/survey.js, skills/fankeel-audit/SKILL.md

判決：docs/90-agent/judgements/2026-11-19-patrol-user-feedback.md（F、G 兩組與 station-103 那一行出自這裡）

constraints: 9–10 lines per group, from map.md
lint: clean (index and all seven group plans)
reviewer: 7 reviewers; B, E, F, G clean; A 1, C 2, D 3 gaps, fixed

Pane 的 Desktop 實機測試是你親手做的一步：交棒時它記到收工清單與一條 TODO，build 照樣把其他 17 個 task 做完並落地。

```json gate
{
  "plain": {
    "done": "我把盤點的 do now、你在 survey 的三個決定、判官判的三條回饋拆成 7 組 18 個 task，八份計畫的 lint 都乾淨，7 個 reviewer 找到的 6 個缺口都已補上。",
    "result": "A、B、D、E、F、G 六組可以同時做，C 組等 B 與 F 改完並 commit 之後再重建 bundle 重新拍照；Pane 的 Desktop 實測是你親手做的一步。",
    "decide": "你要決定交棒與否，以及 design skill 的大小上限要不要從 19400 調到 21100。",
    "risk": "計畫裡的數字還是 survey 當時的，要等各 task 第一步重查；toast 在 Desktop 會不會出現、CSS 有沒有被 @layer 蓋過、Fankeel 在頁首會不會被截都還沒驗過。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這 18 個 task 開工嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "照 7 組 18 個 task 開工，F、G 照判決 2026-11-19-patrol-user-feedback.md；之後每關取 Recommended；Pane 實測進收工清單；不刪任何檔。" },
        { "label": "Go to Build — 每站照問", "description": "照同一份計畫開工，但之後每一關、每個中途問題都停下問你。" },
        { "label": "Stay in Plan", "description": "你覺得哪一組拆錯或漏了，就留在 plan 改計畫，再問一次。" },
        { "label": "暫停 Plan", "description": "先停在這裡，next 設為「照 index 的 build order 開工」，下次從 build 接著做。" }
      ]
    },
    {
      "header": "Skill 上限",
      "question": "G 組會讓 design skill 長到約 21003 bytes，上限要從 19400 調到 21100 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "調到 21100 (Recommended)", "description": "G 組照計畫寫進 tests/skill-size.test.js：Task 2 調到 20100、Task 3 調到 21100。" },
        { "label": "不調，先瘦身", "description": "G 組 Task 2、3 先從 design skill 刪掉等量的字再加新段落，上限維持 19400；build 會多花一些時間。" }
      ]
    }
  ],
  "next": "照 index 的 build order 開工：A、B、D、E、F、G 同時，C 等 B 與 F，G 依序。"
}
```
