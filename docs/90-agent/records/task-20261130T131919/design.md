# design — 開任務時自動檢查專案升級

## Situation

使用者在另一台電腦開 fankeel 任務，專案最後是 0.152.0 時代整理的：todo 資料夾在，但 41 筆未關條目缺 `現在／缺什麼／不補會怎樣` 描述、`對象｜狀態` 標題和 `accept:`，`todo done` 關不掉，`upgrade.js` 卻說 nothing pending。

Q1. 開任務那一刻，看得出這個專案落後新格式多少嗎？
Q2. 一個選擇就能把它升上來，再開工嗎？

confirmed: 問一次再升級 — start 偵測到就列出項目問一次；先升級 → 派 sonnet agent 批次改寫舊條目再開工；先做任務 → 照常開工，下次開任務再問。

## Approach

`task.js start` 照 `onboard:` 的寫法加一行唯讀的 `upgrade:`，內容來自 `upgrade.js` 的 `steps()`；`steps()` 新增 `todo-format` 一步，數出缺描述／標題／`accept:` 的未關條目；`todo.js rewrite` 多收 `--title`、`--description`，讓一條指令就能把一筆舊條目補齊；fankeel skill 規定看到 `upgrade:` 先問一次再 survey。

## 1. Detection

- R1 `upgrade.js` 的 `steps()` 用 `todo.load(root)`，只在 `mode === 'folder'` 時對每筆未關條目判斷：`gapOf` 空、`barTitle` 失敗、沒有 `accept:`、或 `accept:` 與 body 雜湊不符（同 `todo-check` folderProblems 的四項）任一成立就算進 `todo-format` 步驟（`auto: false`），`what` 寫筆數、`next` 印改寫指令格式。只有 TODO.md 的專案不算這步（它先走既有的 `todo-folder`）。
- R2 `task.js start` 在 `onboard:` 之後印 `upgrade: <root> — <每步 what，以 ; 分隔>; run node <plugin>/scripts/upgrade.js`；沒有待辦就不印；`upgradeLine()` 自己 try/catch 回 null（`readTodo` 故意 rethrow 非 ENOENT，upgrade-2），start 絕不因此失敗。
- R3 0.152.0 的 todo 資料夾（41 筆舊條目）跑 `upgrade.js` 回 exit 1 並列出 `todo-format`；新格式專案仍是 nothing pending。

## 2. Rewrite path

- R4 `todo.js rewrite <id>` 接受 `--title`、`--description`，寫檔前跑和 `todo.js new` 相同的檢查（`barTitle`、`gapRefusal`、`barePaths` 迴圈，todo.js:87、:344-357），不合格就拒絕且不寫檔；合格就加進 `Object.assign` 寫入，後面 `checkFile` 或 upstream 拒絕時照舊用 `open.before` 還原。沒給就保留原值（現行行為不變）。

## 3. Routing

- R5 fankeel skill（`## On /fankeel` 的 onboard 段旁）：順序是 `onboard:`（fankeel-init）先、`upgrade:` 次、survey 最後。看到 `upgrade:` 行用 AskUserQuestion 問一次 — `先升級 (Recommended)`／`先做任務`／暫停。先升級：跑 `upgrade.js --apply`，再把 `todo-format` 的條目每 10 筆派一個 sonnet implementer 跑 `todo.js rewrite --title --description --body --why`。驗收只從條目原文推得出的寫成 `run:`／`measure:`，推不出的寫 `user:`（交給使用者確認，不編造）；lint 拒絕的條目跳過並回報 id。跑完再 `upgrade.js`，把剩下的筆數和跳過的 id 說給使用者，然後 survey。不導向 `fankeel-upgrade` skill（它是 disable-model-invocation）。
- R6 `skills/fankeel-upgrade/SKILL.md`、`docs/01-guide/concepts.md`、`docs/90-agent/reference/todo.md` 寫明 start 會自動偵測、rewrite 的新旗標。

| file | change | dispatch |
|---|---|---|
| scripts/upgrade.js | `todo-format` 步驟 | implementer, sonnet |
| scripts/todo.js | rewrite 收 `--title`／`--description` | implementer, sonnet |
| scripts/task.js | `upgradeLine()` 接在 onboard 後 | implementer, sonnet |
| tests/upgrade.test.js（擴充）, tests/todo-rewrite.test.js（擴充）, tests/task-upgrade.test.js（新） | R1–R4 的測試；fixture 兩筆舊條目＋一筆 accept 不符 | 同上各自的 implementer |
| skills/fankeel/SKILL.md, skills/fankeel-upgrade/SKILL.md, docs/01-guide/concepts.md, docs/90-agent/reference/todo.md | R5、R6 | implementer, sonnet |

costliest: 批次改寫舊條目（派 agent 逐筆補三段）— agent 替不是它寫的條目補驗收，推不出的只能寫 `user:`，之後關條目要你確認；少了它，你看得到 `upgrade:` 提醒，但 41 筆要自己一筆筆 `todo.js rewrite`。
proves it done: 新測試用一筆 0.152.0 格式條目當 fixture：`steps()` 現在回空、之後回 `todo-format`；`task.js start` 現在沒有 `upgrade:`、之後有；`rewrite --title 'x'` 現在被忽略、之後拒絕無 `｜` 標題並接受合格標題。
against the map: no conflict — map 只列 skills/upgrade 目錄；`disable-model-invocation` 規則保留，routing 只跑腳本。
unverified: 另一台電腦裝的 plugin 本身是否還停在 0.152.0 — 專案端偵測不到，那台得先更新 plugin。R3 的 41 筆在 verify 用 `git archive fcefac804` 實跑，不放進測試。
spec: .fankeel/build/task-20261130T131919/design.md

## Design review

- R4 只列 barTitle/gapOf，漏了 gapRefusal 與 barePaths → fixed
- R4 沒說 title/description 進 assign、寫前驗、open.before 還原 → fixed
- R1 沒說用哪個 loader、TODO.md-only 專案怎麼算 → fixed（todo.load，folder 才算）
- R1 漏了 accept 雜湊不符 → fixed
- R5 agent 替 41 筆編驗收、lint 拒絕沒有退路 → fixed（推不出寫 user:，拒絕的跳過回報；costliest 寫明）
- R5 onboard 與 upgrade 的順序 → fixed（init 先）
- R2 upgradeLine 要自己 catch → fixed
- 測試列：todo-rewrite.test.js 已存在、41 筆只用小 fixture → fixed（擴充；41 筆留給 verify 實跑）

- design-review: 8 items, 8 fixed
mockup: none — 這次不改畫面（只動腳本輸出與 skill 文字）
upstream: none

```json gate
{
  "plain": {
    "done": "做了什麼：我寫了設計，派審查員看過，8 個問題都改進設計了。",
    "result": "結果：開任務時印 upgrade: 行並問一次；先升級就派 sonnet agent 每 10 筆改寫舊條目，rewrite 多收 --title 和 --description。",
    "decide": "要你決定：接受這個做法就進 build。",
    "risk": "還沒驗過或有風險：agent 推不出的驗收會寫成 user:，所以那些條目之後關閉要你確認；另一台電腦的 plugin 本身舊不舊，專案端看不出來。"
  },
  "questions": [
    {
      "header": "Design→Build",
      "question": "Design -> Build | fankeel : 開任務時自動檢查專案升級，照這個做法開工？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "接受做法：start 印 upgrade: 並問一次、upgrade.js 偵測舊條目、rewrite 收新旗標；之後各站自動走推薦選項。不刪任何檔。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "接受同一個做法，之後每一站的 gate 仍然停下來問你。"
        },
        {
          "label": "Stay in Design",
          "description": "沒有懸而未決的決定；選這個代表你想改做法，例如不要批次改寫、只印提醒。"
        },
        {
          "label": "暫停 Design",
          "description": "先停在這裡，next 設為：從 design gate 接著做。"
        }
      ]
    }
  ]
}
```
