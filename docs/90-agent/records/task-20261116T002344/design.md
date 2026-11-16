# Design：鄰座等待的叫醒與通知

暫停寫 `等 <id8>` 就登記等待，stop hook 擋住沒登記的結束；被等的一方 land/down 印 `notify:` 行讓主控送 SendMessage；wait.js 只認被等者的 commit；站頁畫出誰在等誰。

| file | change | dispatch |
|---|---|---|
| lib/registry.js | `neighbourIn`、`waitersOn` 帶 `host`、`notifyLines` | implementer, sonnet |
| scripts/task.js | `next` 印 `wait:` 行；`land`、`down --force` 印 `notify:` 行 | implementer, sonnet |
| hooks/stop.js、lib/stop.js | `next` 等鄰座又沒 `waitingFor` 時擋一次 | implementer, sonnet |
| lib/stages.js、skills/fankeel、fankeel-build、fankeel-land SKILL.md | 暫停等鄰座的規則、照 `notify:` 行送訊息 | implementer, sonnet |
| scripts/wait.js | 看 `Fankeel-Session` trailer 決定 moved（wait-2） | implementer, sonnet |
| lib/station.js、站頁、assets/station/mobile.js | `waiting`、`waitedBy` 兩個標示（station-102） | implementer, sonnet + render reviewer |
| docs/03-decisions/2026-11-16-neighbour-notify.md | 新決策，接在 11-13 neighbour-waiter 之後 | implementer, sonnet |

proves it done: 測試讓 A 寫 `next "等 <B8>：…"`、起 wait.js，A 有 `waitingFor`；B 跑 `task.js land` 輸出含 `notify: SendMessage to=<A 的 host>`。現在會失敗。
against the map: docs/03-decisions/2026-11-13-neighbour-waiter.md — 延伸，不衝突
unverified: SendMessage 能不能送到另一個頂層 session 的 `host`
spec: docs/90-agent/plans/2026-11-16-neighbour-notify-design.md（worktree）；mockup .fankeel/build/2026-11-16-neighbour-notify/mockup.html

```json gate
{
  "plain": {
    "done": "我寫了 design，並請 mockup 代理畫了站頁與手機頁的等待標示。",
    "result": "做法分成四塊：暫停登記等待、land 與 down 送通知、wait.js 分辨誰的 commit、站頁顯示誰在等誰；因為四塊互不共用檔案，所以路線加了 plan。",
    "decide": "你要決定是否照這個做法與 mockup 進 plan。",
    "risk": "我沒驗證 SendMessage 能送到另一個頂層 session，所以 notify 行另附退路。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : 鄰座等待通知，照這個做法拆 plan？",
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "核准：next 寫「等 <id8>」→ 印 wait 行＋stop hook 擋；land/down 印 notify 行；wait.js 認 trailer；站頁照 mockup 畫兩個標示。"
        },
        {
          "label": "Stay in Design",
          "description": "沒有未決的取捨；留下只為改 mockup 的標示位置或文字。"
        },
        {
          "label": "暫停 Design",
          "description": "停在 design，next 設為「design 待核准後進 plan」。"
        }
      ]
    }
  ],
  "next": "design 待核准後進 plan"
}
```
