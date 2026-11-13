docs/90-agent/plans/2026-11-13-neighbour-waiter.md — 3 tasks

1. presumedGone 與 waitersOn — lib/live.js, lib/registry.js, tests/live.test.js, tests/waiters.test.js
2. wait.js --for 與 land 紅燈停 — scripts/wait.js, skills/fankeel-land/SKILL.md, docs/03-decisions/2026-11-06-red-owner-notify.md, tests/wait.test.js
3. 持有者看到誰在等 — hooks/inject.js, scripts/task.js, tests/task-waiters.test.js

constraints: 8 lines, from map.md、package.json 與 skills/fankeel/SKILL.md 的 invariant（本專案沒有 CLAUDE.md）
lint: fankeel ledger — lint: clean
reviewer: 5 gaps, fixed
intends: none（沒有鄰座在寫同一批檔）

和 spec 不同的有兩處，都是我在 plan 補的。第一，`waitingFor` 多了 `pid`。因為 wait.js 被背景任務砍掉時來不及清標記，所以 `waitersOn` 只算 pid 還活著的等待者，否則持有者的 `down` 會永遠被擋。第二，`--for` 接受 8 碼以上的唯一前綴，因為 land 的 owner 行只印 8 碼。

三個 task 都派 `implementer, opus, high`，因為這個任務的類別是 architectural，它的 floor 就是 opus 加 high。Task 1 先跑完，Task 2 和 Task 3 的檔案不重疊，之後兩個 Agent 同一輪送出。

reviewer 找到的五處都改了：
- land skill 那一行原本寫了 `--force`，skills-check 會把這個旗標算到 wait.js 頭上，所以改成「它印出的 clear 指令」。
- `cmdIntends` 和另外三個顯示讀者用同一個過濾，所以也加進 Task 3。
- 決策文件 red-owner-notify 寫的 `next` 跟著 skill 一起改。
- inject 有兩處 `process.stdout.write`，現在指名主路徑那一處。
- registry 和 live 其實沒有互相 require，所以修正了 Risk 和註解的說法。

reads:
docs/90-agent/plans/2026-11-13-neighbour-waiter.md — 計畫本體，每步都有程式碼
docs/90-agent/plans/2026-11-13-neighbour-waiter-design.md — spec
scripts/wait.js — Task 2 整檔改寫的原檔
scripts/task.js — Task 3 的 collisions、cmdShow、cmdDown、cmdLand、cmdIntends

```json gate
{
  "plain": {
    "done": "我把 neighbour waiter 拆成 3 個 task，lint 乾淨，reviewer 找到的 5 處缺口也都補上了。",
    "result": "build 先做 presumedGone 和 waitersOn，接著「wait.js --for 與 land 紅燈停」和「持有者看到誰在等」兩件同時派出。",
    "decide": "你要決定是否照這份計畫進 build，以及之後各站要不要都走 Recommended。",
    "risk": "我在 waitingFor 加了 spec 沒寫的 pid，因為被砍掉的 wait.js 會留下標記；Desktop 刪掉 session 後行程是否還活著，我仍然沒量過。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : neighbour waiter，照這份 3 個 task 的計畫進 build？",
      "multiSelect": false,
      "options": [
        {"label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核准計畫並開始 build，之後每一站都自動選 Recommended。三件都派 opus（high），wait.js --for 和持有者顯示兩件同時跑。"},
        {"label": "Go to Build — 每站照問", "description": "核准計畫並開始 build，但之後每一站的 gate 仍然問你。"},
        {"label": "Stay in Plan", "description": "留在 plan 改計畫，例如拿掉 waitingFor 的 pid，或把 --for 的前綴解析改成只收完整 id。"},
        {"label": "暫停 Plan", "description": "先停在 plan。計畫檔已寫好，next 設為「確認 neighbour waiter 計畫後進 build」。"}
      ]
    }
  ],
  "next": "確認 neighbour waiter 計畫後進 build"
}
```
