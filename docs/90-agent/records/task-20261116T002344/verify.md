# verify 報告：鄰座等待與通知（fk/930c6db1，c513917a9..84dda542f，0.231.0）

結論：還不能進 land。完成條件的測試是真的，也會失敗；但 `--fast` suite 有 6 個紅，其中 2 個是這次改動新造成的（base 上是綠的）；對抗審查找到 2 個已確認的缺陷；station 的 render 驗證仍然沒做成。這些都歸 build。

```
$ node tests/neighbour-notify.test.js（node --test，worktree）
ℹ pass 3 / ℹ fail 0

$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 930c6db1-aaba-4641-ba88-02d4b5eaa784 --fast
suite: 8835 pass, 6 fail @ 84dda542

$ docs-check --root <worktree>
殘留只有 docs/03-decisions/2026-10-02-worktree-habit.md:21-22 的 5 筆 bare-code，早於本次
```

六個紅與 base 的對照（base 是主 checkout，同一檔各跑一次）：

| 測試檔 | base | 本分支 | 判斷 |
|---|---|---|---|
| tests/fixture-start.test.js（埠 EADDRINUSE） | 0 紅 | 0 紅 | 單獨重跑是綠，整包才紅，屬負載下不穩 |
| tests/land.test.js（clean 刪 scratch） | 3 紅 | 0 紅 | base 已紅，本分支單獨綠，與本次無關 |
| tests/sources-doc.test.js | 1 紅 | 1 紅 | 既有（2026-11-15 judgement 頁未列入 Cited by） |
| todo-check（TODO.md 是 index） | 1 紅 | 1 紅 | 既有 |
| tests/todo-gap-wording-b.test.js | 0 紅 | 1 紅 | 本次造成：測試釘 skills/fankeel/SKILL.md:300，rules 組增行後那句移了位（`line moved`） |
| tests/worktree-land-order.test.js | 0 紅 | 1 紅 | 本次造成：測試釘 skills/fankeel-land/SKILL.md `last_verified: 2026-11-14`（tests/worktree-land-order.test.js:32），升版把它改成 2026-11-16 |

- 完成條件（A 暫停等 B、A 條目出現 `waitingFor`、B 的 `task.js land` 印出 A 的 host 的 notify 行）— held。tests/neighbour-notify.test.js 真的起 wait.js 子行程並比對完整字串，任一環節斷掉就會紅；對抗審查讀過，沒有打破。
- wait.js 只被被等 session 的 commit 喚醒 — held（land.js:148 的 merge commit 帶 trailer，B land 喚得醒 A）。
- station 的 wait 與 waited 標示對得上設計 — 只有程式碼與單元測試層級 held；render 層級沒驗過（見下）。
- station 三項的 render ship 判定 — did not hold（沒做到）。render reviewer 回 `disposition: recapture`：它的 Bash 被 hook 擋成唯讀，寫不出 fixture station。標示畫在桌面 `#/live`（assets/station/live-page.js:299-320）與手機首頁（assets/station/mobile.js:486-510）。fixture 需要：`active:true` 的兩個 session 條目、A 的 `waitingFor.pid` 為存活的 pid、`<cfg>/sessions/<pid>.json` 與 roots.json。這件事需要有寫檔權限的 build 來做。
- SendMessage 能否送到另一個頂層 session 的 host — 未驗證。本 stage 沒有 SendMessage 工具，只能確認 notify 行會印出 `to=<host>`（host 由 `task.js start` 寫入條目）；能不能真的送達要在 land 由有該工具的主控試一次，失敗時 skill 已寫退回 `mcp__ccd_session_mgmt__send_message`。
- red-when mutation — 這次沒有套用。reviewer 以讀碼確認 neighbour-notify 測試鏈會失敗，但沒有 N applied / K killed 的數字。
- docs: none 新增；docs-check 殘留為舊的 worktree-habit 頁。
- fixed here: none（沒有 docs-only 的錯頁；沒有 commit 檔）。
- adversary: 2 個缺陷 → build（sonnet，讀了 diff 與程式碼；opus 另一位確認）：2 個缺陷，皆 CONFIRMED，→ build：
  1. lib/mobile.js:103 把 `waiting: {session,task,why,since}` 放進手機列表資料，但 assets/station/mobile.js:1209 的 `canSend` 與 :1213 的 `hintOf` 把 `p.waiting` 當成 phone.json 的「已排隊訊息」。`current()`（:1908-1912）在 phone.json 還沒到時回傳原始列表列，所以在帶 wait 標示的 session 開聊天、phone.json 尚未到達就打字，送出鈕會被停用、提示變成「上一句還在等這回合跑完」。28 個既有手機測試都用 `waiting: null`，沒有一個蓋到。修法：把列表欄位改名（例如 `waitOn`），或在 `current()` 重設。
  2. hooks/stop.js:98-108 與 lib/stop.js:161 的 `neighbourWait`：wait.js 結束時清掉 `waitingFor`，但沒人清 `next`，而且 B 在 `land keep` 後仍是 active，所以 A 醒來後每次回合結束都會再被擋一次，並被叫去重跑一條過期的 `等 <id8>` 線（`stop_hook_active` 只限制一個回合內不無限迴圈）。修法：喚醒後規則要求重寫 `next`，或 wait.js 跑過該 id8 後 hook 不再擋。
  另一個小項：scripts/task.js:1281 與 hooks/stop.js:102 吞掉 `neighbourIn` 的錯誤，沒有任何痕跡。安全面 0 個發現。

調度：adversary 1（sonnet）、render reviewer 1（sonnet）、confirmer 1（opus）。沒有派 verifier，因為帳本無法讀取（station 計畫的 progress.md 屬於另一個 plan），改為整個範圍一張表。

未能檢查：render 實拍、SendMessage 實送、mutation 實際套用、fixture-start 的紅是否純屬負載不穩（只確認單獨重跑為綠）。

reads:
F:/ymlab/fankeel/.fankeel/worktrees/930c6db1/assets/station/mobile.js — 缺陷 1 的 canSend、hintOf、current()（:1209-1213、:1908-1912）
F:/ymlab/fankeel/.fankeel/worktrees/930c6db1/lib/mobile.js — 缺陷 1 的 waiting 欄位（:103）
F:/ymlab/fankeel/.fankeel/worktrees/930c6db1/hooks/stop.js — 缺陷 2 的重複擋（:98-108）與 lib/stop.js:161
F:/ymlab/fankeel/.fankeel/worktrees/930c6db1/tests/todo-gap-wording-b.test.js — 釘住 SKILL.md:300 的測試
F:/ymlab/fankeel/.fankeel/worktrees/930c6db1/tests/worktree-land-order.test.js — 釘住 last_verified 的測試（:32）
F:/ymlab/fankeel/.fankeel/worktrees/930c6db1/lib/station.js — waitMarks（:496），做 fixture 的資料來源
F:/ymlab/fankeel/.fankeel/build/2026-11-16-neighbour-notify/mockup.html — render 要對照的核可 mockup

```json gate
{
  "plain": {
    "done": "我重跑了 fast suite、逐一對照 base、派了對抗審查與確認者，並嘗試做 station 的 render 驗證。",
    "result": "完成條件的測試過了，但 suite 有 2 個新紅（兩個測試釘住的 skill 位置與日期被這次改動動到）、2 個已確認缺陷、station render 沒做成。",
    "decide": "要退回 build 修這些，還是不修就進 land。",
    "risk": "SendMessage 能否送到別的 session 沒驗證；mutation 沒實際套用；station 畫面沒有實拍。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : 鄰座等待與通知，有 2 個新紅與 2 個確認缺陷，要退回 build 嗎？",
      "options": [
        {"label": "Go to Land", "description": "不修就進 land；但 land 要跑整包 suite，worktree-land-order 與 todo-gap-wording-b 會紅而被擋，手機頁還有送出鈕被停用的缺陷。"},
        {"label": "Back to Build (Recommended)", "description": "build 修 4 件事：改兩個釘位置與日期的測試、手機列表 waiting 欄位改名、喚醒後清 next 或停止重複擋、補 fixture station 並拿到 render ship。"},
        {"label": "Stay in Verify", "description": "留在 verify 不動，只在你要我補查某一項（例如單獨重跑某個測試）時使用。"},
        {"label": "暫停", "description": "先停在這裡，之後再決定要退回 build 還是進 land。"}
      ]
    }
  ],
  "next": "verify 找到 2 個新紅與 2 個確認缺陷，建議退回 build 修後再驗"
}
```
