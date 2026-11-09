# Design — 等鄰居的 session 自己等、自己醒

決定的依據：docs/90-agent/judgements/2026-11-09-neighbour-wait-no-wake.md（pick B，使用者答「說了等鄰居做完之後就沒再動」→ 照 pick），前一份 2026-11-09-parallel-session-contention.md。

做法：新增 `scripts/wait.js --path <rel> --session <id> [--max <s>]`，用 guard 已有的 `blockers()` 每 3 秒重判一次，鄰居放手就印一行退出 0，由背景 Bash 結束的 task-notification 叫醒 session。guard 撞檔的原文從「Wait for that task」改成印這條命令。land 的全套 suite 照 build 的寫法，改成背景跑加前景 `--wait`。

## 1. 等待器 `scripts/wait.js`

- 每 3 秒讀一次：自己的 entry（`registry.readSession`）、其他 active 條目（`registry.readActive` 去掉自己）、`live.readLive`，呼叫 `lib/guard.js` 的 `blockers(mine, others, rel, liveState)`。
- 結果為空：印 `wait: <rel> is free — <holder task> is <down|ended|gone>`，exit 0。
- 到 `--max`（預設 540 秒，低於前景 Bash 的 10 分鐘上限）還被佔：印 `wait: <rel> still held by <task> @ <stage> after <n> s — run the same command again; if that session is gone: node task.js clear <id> --force --session <me>`，exit 3。
- 不寫任何檔，不碰 registry。

## 2. guard 的撞檔原文

- `lib/guard.js` `reasonFor` 的「Wait for that task, or ask that session to move off the file」改成：主控在背景跑 `node <wait.js> --path <rel> --session <me>`（`run_in_background`）然後結束回合，它退出時就會叫醒你；站 agent 在前景跑，印 `still held` 就再跑一次。
- `clear --force` 那行與 `guard off` 那行保留。

## 3. land 的全套 suite

- `skills/fankeel-land/SKILL.md` 第 63 行附近：`suite.js --session <id>` 改成 `run_in_background`，接著在前景跑 `suite.js --session <id> --wait <sha>`，印 `still running` 就再跑一次，寫法和 build 收尾那段（build SKILL.md:537-541）一樣。

| file | change | dispatch |
|---|---|---|
| `scripts/wait.js` | 新檔，約 60 行，內容見 §1 | implementer, sonnet |
| `tests/wait.test.js` | 兩個假 entry：鄰居 claim 蓋到 rel 且活著 → `--max 1` exit 3；把鄰居 `active` 改成 false → exit 0 並印 `is free` | implementer, sonnet |
| `lib/guard.js` | `reasonFor` 改原文，見 §2 | implementer, sonnet |
| `tests/guard.test.js` | `reasonFor` 的斷言加上 wait.js 命令與 `--path web/a.js` | implementer, sonnet |
| `skills/fankeel-land/SKILL.md` | §3 | implementer, sonnet |

proves it done: `tests/wait.test.js` 現在會失敗（沒有 wait.js），做完會通過；`tests/guard.test.js` 新加的「reasonFor 印出 wait.js 命令」現在會失敗，做完會通過。
against the map: `.fankeel/map.md:55`、`:66` 記的是 guard 的職責，這個做法沒有改變它；land 時在 scripts 區加一列 wait.js。無衝突。
unverified: 背景 Bash 結束一定會叫醒主對話——只有兩次成功紀錄（todo await-18、74139e7c:842），2026-11-04 有一次沒醒（suite.js:62）。所以預設 540 秒，在前景跑也能用。

```json gate
{"plain":{"done":"讀了 guard 撞檔原文、suite --wait 與 land 跑全套的那一行，定出三處改法。","result":"撞到鄰居佔用的檔時，session 會開背景等待器，鄰居收工或關掉時自動被叫醒；land 的全套測試改成背景排隊，不再前景乾等超過工具上限。","decide":"確認這個做法後進 plan。","risk":"背景 Bash 結束會叫醒主對話只有兩次成功紀錄、一次失敗；所以等待器每 9 分鐘退出一次，前景也能用。測試減半 worker 和 gate 瀏覽器提醒不在這次範圍。"},"questions":[{"header":"Design→Plan","question":"Design -> Plan | fankeel : 等鄰居自動叫醒，照此做法進 plan？","multiSelect":false,"options":[{"label":"Go to Plan (Recommended)","description":"進 plan：拆成 wait.js、guard 原文、land suite 三件；依據判決 2026-11-09-neighbour-wait-no-wake.md。"},{"label":"Stay in Design","description":"沒有待決的設計問題；想改等待上限（預設 540 秒）或想把 suite 減半 worker 一起做時選這個。"},{"label":"暫停","description":"next 設為：design 已提出，等確認後進 plan。"}]}],"next":"確認後進 plan：wait.js、guard 原文、land suite 背景排隊"}
```
