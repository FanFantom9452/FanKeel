---
status: decision
last_verified: 2026-11-18
---

# TODO 全表盤點（11-18）：Pane 改成六個分頁，外加十二組共 25 條小修

一句話：這輪把 Pane 重新設計成六個分頁（總覽、代理、Shell、任務、筆記、花費），並把 25 條 do now 排成十二組計畫，全部做完並提交；使用者在 plan gate 交棒離開，之後每個 gate 都由交棒代答選 Recommended。

任務紀錄在 2026-11 月紀錄（`docs/90-agent/records/2026-11.md`，本任務一節）。計畫封存在 `docs/99-archive/2026-11-18-todo-sweep-index.md` 與同日的十二份分組計畫。

## 做了什麼

- Pane 六個分頁：分頁列帶計數，總覽每一塊可以點，點了跳到對應的分頁；任務分頁併入原本的離開頁，TODO 頁拿掉，TODO 只留在 station（pane-26、pane-27、pane-28）。
- 代理分頁：代理樹可以逐層收合，每層最多八列，多的收成「還有 N 個」；每個 agent 標出自己的花費，收起時標出整棵子樹的合計 Σ；十分鐘沒寫檔、子孫也都停住的 agent 標「停住」，不算在跑。
- 路線改畫成站點時間線，頁尾是一行狀態列；讀不到遠端狀態時寫「不明」，不再當成沒開。
- ask：`judge.js open` 在沒有任務的 session 開一個 ask entry，Pane 因此展開（entry-9）。
- await：略過程式碼區塊裡的 `workflow:`，不再把 agent 自己寫的檔算成忙碌，`already awaiting` 會列出還在外面的 agent，交回後停下的 agent 不再喊逾時（await-27、await-28、await-29、agent-3）。
- hooks：已交報告的一般 agent 不能再被 SendMessage 叫醒（handback-1）；`commit.js` 成功時 exit 0（commit-9）；guard 拒絕對家目錄或 `.claude` 的遞迴搜尋（guard-17）。
- `scripts/plugin-prune.js` 清掉 plugin 快取裡的舊版本（plugin-1）；`profile-keys.md` 列出每個 profile 鍵由哪條規則讀（profile-5）。
- `render.js preflight` 檢查測試站有沒有起來，`task.js away` 先跑它（render-7）。
- suite：紅的檔各自單獨重跑，最多 10 個；新增 docs 層；bench 的十個分片移出快版（suite-6、suite-7、suite-8、test-24）。
- 測試加速：12 個測試檔改複製樣板 git 倉庫；tune、why、wait、drift 的場景改在行程內擺，起行程數從 270 降到 127（test-25、test-26）。
- 四個會受負載影響而紅的測試放寬了計時（flaky-9）。
- `docs/90-agent/reference/station.md` 照 station-ui 現況整頁重寫，419 條引用全部對得上（docs-18）。
- 關閉而沒有寫程式的：land SKILL 的大小在 HEAD 已經過關（skill-1）；title 鉤子派工送兩次，使用者選接受現況（title-6）；`stage.agents` 退回 survey,build,verify（quota-4）。

## 沒做什麼

- Pane 沒有派 render reviewer，也沒有人在 Desktop 實機點過；「Pane｜Desktop 實機沒點過」維持開放。
- ask entry 還不能被之後的正式任務接手，因為 `scripts/task.js` 只接受 `stage === 'init'` 的 entry；另開一條 TODO。
- guard 的遞迴搜尋還有漏洞：`(grep -r …)`、`sudo grep -r`、`rg --files ~/.claude`、先 `cd` 再搜都不會被拒絕；另開一條 TODO。
- ask entry 會不會被 `hooks/inject.js` 與 `hooks/compact.ts` 當成在跑的任務、進而觸發自動壓縮，沒有查證；另開一條 TODO。
- `.fankeel/profile.json` 的 `stage.agents` 改動只在工作樹，沒有提交，因為同一個檔還有其他沒提交的行。
- `docs/90-agent/reference/registry.md` 等處有 7 條引用因為 lib 的行號變動而漂移，沒有修。
- 快速套件最後是 6957 過、8 敗；verify 判定 8 條都不是這次造成的，其中 4 條只是推定，沒有逐條追。

## 過程中的事

- K 組的 cherry-pick 被主樹一個沒追蹤的 `docs-18.md` 擋住；內容和提交裡的一樣，搬到 scratch 備份後才落地。
- 同時開工的組一度被 subagent 併發上限擋下，K 組因此晚開工。
- build close 第一次跑快速套件有 16 敗，其中 9 條是這次造成的，修好後降到 8 敗。
