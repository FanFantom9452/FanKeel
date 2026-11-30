# 任務卡：開任務時自動檢查專案升級：task.js start 印 upgrade: 行；upgrade.js 偵測缺三段/accept: 的舊 TODO 條目

狀態：停在 land
停下原因：沒寫原因
最後一題：Verify→Land→Go to Land (Recommended)

總耗時：1h49m　拆出任務：無

## 要求

舊專案開任務時，自動檢查要不要升級，並能一次把舊格式的 TODO 升上來

## 做到了沒

- R1｜沒做｜`upgrade.js` 的 `steps()` 用 `todo.load(root)`，只在 `mode === 'folder'` 時對每筆未關條目判斷：`gapOf` 空、`barTitle` 失敗、沒有 `accept:`、或 `accept:` 與 body 雜湊不符（同 `todo-check` folderProblems 的四項）任一成立就算進 `todo-format` 步驟（`auto: false`），`what` 寫筆數、`next` 印改寫指令格式。只有 TODO.md 的專案不算這步（它先走既有的 `todo-folder`）。｜無
- R2｜沒做｜`task.js start` 在 `onboard:` 之後印 `upgrade: <root> — <每步 what，以 ; 分隔>; run node <plugin>/scripts/upgrade.js`；沒有待辦就不印；`upgradeLine()` 自己 try/catch 回 null（`readTodo` 故意 rethrow 非 ENOENT，upgrade-2），start 絕不因此失敗。｜無
- R3｜沒做｜0.152.0 的 todo 資料夾（41 筆舊條目）跑 `upgrade.js` 回 exit 1 並列出 `todo-format`；新格式專案仍是 nothing pending。｜無
- R4｜沒做｜`todo.js rewrite <id>` 接受 `--title`、`--description`，寫檔前跑和 `todo.js new` 相同的檢查（`barTitle`、`gapRefusal`、`barePaths` 迴圈，todo.js:87、:344-357），不合格就拒絕且不寫檔；合格就加進 `Object.assign` 寫入，後面 `checkFile` 或 upstream 拒絕時照舊用 `open.before` 還原。沒給就保留原值（現行行為不變）。｜無
- R5｜沒做｜fankeel skill（`## On /fankeel` 的 onboard 段旁）：順序是 `onboard:`（fankeel-init）先、`upgrade:` 次、survey 最後。看到 `upgrade:` 行用 AskUserQuestion 問一次 — `先升級 (Recommended)`／`先做任務`／暫停。先升級：跑 `upgrade.js --apply`，再把 `todo-format` 的條目每 10 筆派一個 sonnet implementer 跑 `todo.js rewrite --title --description --body --why`。驗收只從條目原文推得出的寫成 `run:`／`measure:`，推不出的寫 `user:`（交給使用者確認，不編造）；lint 拒絕的條目跳過並回報 id。跑完再 `upgrade.js`，把剩下的筆數和跳過的 id 說給使用者，然後 survey。不導向 `fankeel-upgrade` skill（它是 disable-model-invocation）。｜無
- R6｜沒做｜`skills/fankeel-upgrade/SKILL.md`、`docs/01-guide/concepts.md`、`docs/90-agent/reference/todo.md` 寫明 start 會自動偵測、rewrite 的新旗標。｜無

## 還欠

- 你｜R1 沒做，決定要做還是劃掉：`upgrade.js` 的 `steps()` 用 `todo.load(ro…｜[關卡](#/work/d8614157/gate)
- 你｜R2 沒做，決定要做還是劃掉：`task.js start` 在 `onboard:` 之後印 `upgrad…｜[關卡](#/work/d8614157/gate)
- 你｜R3 沒做，決定要做還是劃掉：0.152.0 的 todo 資料夾（41 筆舊條目）跑 `upgrade.js…｜[關卡](#/work/d8614157/gate)
- 你｜R4 沒做，決定要做還是劃掉：`todo.js rewrite <id>` 接受 `--title`、`--d…｜[關卡](#/work/d8614157/gate)
- 你｜R5 沒做，決定要做還是劃掉：fankeel skill（`## On /fankeel` 的 onboard…｜[關卡](#/work/d8614157/gate)
- 你｜R6 沒做，決定要做還是劃掉：`skills/fankeel-upgrade/SKILL.md`、`docs/…｜[關卡](#/work/d8614157/gate)
- agent｜land.md 還沒寫｜無
- 你｜停在 land：沒寫原因｜[關卡](#/work/d8614157/gate)

## 決定

- survey：Survey -> Design | fankeel : 開任務時自動檢查專案升級，分類為 bounded，可以進入設計嗎？ → Go to Design (Recommended)
- build：Build -> Verify | fankeel : 開任務時自動檢查專案升級，build 完成，進 verify？ → Go to Verify (Recommended)
- build：Build -> Verify | fankeel : 開任務自動檢查專案升級，唯一紅測試已修好，回 verify 驗證？ → Go to Verify (Recommended)
- verify：Verify -> Build | fankeel : 開任務自動檢查專案升級，一個測試因上限寫死而紅，回 build 修？ → Back to Build (Recommended)
- verify：Verify -> Land | fankeel : 開任務時自動檢查專案升級，驗證都過了，進 Land？ → Go to Land (Recommended)
- design：情境：你在另一台電腦開任務，專案 TODO 還是舊格式。task.js start 偵測到後，要怎麼處理？ → 問一次再升級 (Recommended)
- design：Design -> Build | fankeel : 開任務時自動檢查專案升級，照這個做法開工？ → 未回
- design：Design -> Build | fankeel : 開任務時自動檢查專案升級，照這個做法開工？ → Go to Build — 交棒，之後全部走 Recommended (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-30 | 6m | 3k tok | [survey.md](survey.md) |
| design | 2026-11-30 | 11m | — | [design.md](design.md) |
| build | 2026-11-30 | 6m | 43k tok | [build.md](build.md) |
| verify | 2026-11-30 | 22m | 48k tok | [verify.md](verify.md) |
| build | 2026-11-30 | 2m | — | [build-2.md](build-2.md) |
| verify | 2026-11-30 | 35m | — | [verify-2.md](verify-2.md) |
| land | 2026-11-30 | 27m | 4k tok | land.md（還沒寫） |

收尾距離：領先 0、落後 0、沒推 38

設計重來：0 次（停留）

## 攔截

- 共 14 次
- gate preanswer：4 次
- guard merge：3 次
- guard delete：2 次
- gate gate19-format：1 次
- guard controlled-stage：1 次
- guard other：1 次
- guard read-only-agent：1 次
- stop idle-stage：1 次

## Commit

- `fc88f0cfd` feat: start prints upgrade: for old TODO entries
- `31f702aeb` feat: todo rewrite takes --title and --description
- `d1cebb97a` docs: upgrade: ask routing and rewrite flags
- `e30dd0578` test: raise skills/fankeel/SKILL.md byte cap in task-handoff-fromgate to 40100
- `6275e46d7` docs: todo gate-31 gate plain 前綴重複

## 檔案

- docs/
  - 01-guide/
    - `concepts.md`
  - 90-agent/
    - reference/
      - `todo.md`
    - todo/
      - `gate-31.md`
- scripts/
  - `task.js`
  - `todo.js`
  - `upgrade.js`
- skills/
  - fankeel/
    - `SKILL.md`
  - fankeel-upgrade/
    - `SKILL.md`
- tests/
  - `skill-size.test.js`
  - `task-handoff-fromgate.test.js`
  - `task-upgrade.test.js`
  - `todo-rewrite.test.js`
  - `upgrade.test.js`
