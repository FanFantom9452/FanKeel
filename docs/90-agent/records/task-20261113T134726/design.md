`wait.js --for <id>` 在鄰座 down／gone／main 前進時退出並在自己條目寫 `waitingFor`，持有者在 inject、land、down 看到「有 N 個 session 在等你」，`live.presumedGone` 只給 wait.js 與顯示用。

| file | change | dispatch |
|---|---|---|
| scripts/wait.js | `--for`、`--why`、`--branch`；exit 0 down/gone/moved、3 still held、4 presumed gone；寫入與清除自己的 waitingFor | implementer, sonnet |
| lib/live.js | 新增 `presumedGone`（量不到且 isStale） | implementer, sonnet |
| lib/registry.js | `waitersOn(root, id, liveState)` | implementer, sonnet |
| hooks/inject.js, scripts/task.js | 顯示等待者；down 有等待者時拒絕除非 --force；land 印出；:389/:515/inject:258 改用 presumedGone | implementer, sonnet |
| skills/fankeel-land/SKILL.md | 紅燈停 通知鄰座 後背景跑 wait.js --for | implementer, sonnet |
| tests/wait.test.js, tests/live.test.js, tests/task*.test.js | 見 spec 的 Proves it done | implementer, sonnet |

proves it done: wait.test.js 的 --for 等待者在鄰座 down 後 exit 0，等待時自己條目有 waitingFor、之後沒有
against the map: lib/live.js、lib/registry.js 列在 map；guard 與 carry 不動，no conflict
unverified: Desktop 刪掉 session 後行程是否還活著；若還活著只能靠 exit 3
spec: docs/90-agent/plans/2026-11-13-neighbour-waiter-design.md

```json gate
{
  "plain": {
    "done": "我寫好 spec，定了 wait.js --for、自己條目上的 waitingFor、持有者看到等待者，以及只給 wait.js 和顯示用的 presumedGone。",
    "result": "--until-green 不跑 suite，改成等 main 的 HEAD 前進，因為鄰座的修正只能以 commit 進 main；持有者有人在等時 down 會被擋，要加 --force。",
    "decide": "你要決定是否照這份 spec 進 plan。",
    "risk": "我沒量過 Desktop 刪掉 session 後行程是否還活著；若還活著，等待器只會一直回 still held。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : neighbour waiter，照這份 spec 進 plan？",
      "multiSelect": false,
      "options": [
        {"label": "Go to Plan (Recommended)", "description": "接受 spec：wait.js --for（main 前進即醒）、自己條目寫 waitingFor、down 有人等就擋、presumedGone 不碰 guard 與 carry。"},
        {"label": "Stay in Design", "description": "還沒定的是 down 該擋還是只警告；選這個我改成只印警告、不擋。"},
        {"label": "暫停", "description": "先停在 design，spec 已 commit，next 設為「確認 spec 後進 plan」。"}
      ]
    }
  ],
  "next": "確認 neighbour waiter spec 後進 plan"
}
```
