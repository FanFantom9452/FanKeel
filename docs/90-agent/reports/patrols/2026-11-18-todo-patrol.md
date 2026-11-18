---
status: decision
last_verified: 2026-11-18
---

# TODO 全表盤點（11-18 第二輪）：Pane 圓環與 foot 標籤，外加 20 條直接做的 TODO

一句話：這輪把 Pane 的 TODO 與花費畫成依序轉出的圓環、foot 加上短標籤，花費頁的帳號改叫「週X HH:MM 重置的帳號」，並把 20 條 do now 排成十組 26 個任務；使用者在 plan gate 交棒，之後每個 gate 都由交棒代答選 Recommended。

任務紀錄在 2026-11 月紀錄（`docs/90-agent/records/2026-11.md`，本任務一節）。計畫封存在 `docs/99-archive/2026-11-18-todo-patrol-index.md` 與同日的十份分組計畫。

## 做了什麼

- Pane：TODO 數不論 station 有沒有開都畫成分狀態的圓環，開著時每一段可以點；花費畫成分類圓環，點一段列出那一類的 agent 與各自的金額；foot 兩列，標籤寫成 模型／思考／遠端／監控站／EN；總覽的 Agents、Shell 改回方框；Agents 分頁三個可收合的折疊，Workflow 列標出子 agent 的合計 `共 $`。
- 花費頁：沒取名的帳號叫「週四 12:00 重置的帳號」，不再只寫「12:00 帳號」。
- ask entry 可以被之後的正式任務接手；`hooks/inject.js` 與 `hooks/compact.ts` 不再把 ask entry 當成在跑的任務（ask-2、ask-3）。
- `task.js stage` 在報告的 `found:` 區塊有一項沒對到 TODO 時拒絕換站，並點名新的 `fankeel-todo-writer` agent（todo-10）。
- `task.js down` 沒有整合紀錄時印一行提醒、照樣放行（down-land-1）。
- guard：遞迴搜尋的四種漏洞（子殼層、`sudo`、`rg --files`、先 `cd` 再搜）都被擋；`land.push` 為 true 時，交棒後的 push 照 profile 放行（guard-18、profile-6）。
- design skill 寫明 `design.skill` 怎麼讀（profile-7）。
- suite 鎖遇到 EPERM 會重試，不再直接丟出；`--task` 的五處防護補齊，`ledger.js complete` 比對 run 與範圍起點、從起點讀 tier（suite-9、entry-6）。
- 交棒說法提到親手做的步驟；有延後步驟的計畫不歸檔；閒置超過 5 分鐘的 agent 由 `await.js --resume` 改派新的（handover-hands-1、archive-plan-1、cache-1 的關卡答案那一半）。
- 文件：`registry.md`、`subagents.md` 的引用行號重新對齊；`users.md` 的 `## Frame` 照新的 foot 與圓環改寫；subagents.md 改成十八個 agent（docs-19）。
- 關掉而沒有寫程式的：iPhone 配對兩條、資安審查、Agent Teams、外部事件叫醒（phone-qr-1、phone-qr-2、security-1、agent-2、away-6）；別專案試跑改成在本地 Trovara 試跑一週（foreign-1，維持開放）。

## 沒做什麼

- 報告寫法的白話版：並排頁已做好，但要使用者親手挑一邊，交棒下排進收工清單；「報告寫法｜白話版待並排比較」維持開放。
- 花費頁的新標籤沒拍到畫面：28888 的站台跑的是 `fankeel-dist` 的舊程式，要用這個 checkout 重啟站台再拍。
- Pane 沒有 render reviewer 的 ship 結論，也沒在 Desktop 實機看過；圓環的載入與讀取失敗兩個狀態沒做，讀取失敗會畫成 0 條。
- 受控階段的 brain 簡報放不下 `found:` 規則句，那一半改由 `task.js stage` 的拒絕兜住。
- 子殼層裡 `case x in a)` 的 `)` 會提早結束守衛的判斷，要刻意構造才碰得到，記成 ruling 不修。
- 另開三條 TODO：`hooks/pane-svg.ts` 的 43 個型別診斷、guard 的 `--resume` 判斷過寬、子 agent 與背景指令回來後的續派仍會重寫快取。

## 過程中的事

- 第一輪 verify 的 adversary 找到一個 build 引進的回歸：引號內以 `<` 或 `>` 開頭的 grep 樣式讓 `~/.claude` 的遞迴搜尋不再被擋。退回 build 修好（56c79cccf），第二輪 verify 確認消失。
- 快速套件最後是 7076 過、4 敗；四條都與鄰座未提交的檔、別筆 TODO 或機器上的行程相符，但沒在基線上逐條比對。
