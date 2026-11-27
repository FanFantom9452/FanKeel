---
status: current
last_verified: 2026-11-16
source_of_truth: hooks/gate.js, hooks/guard.js, hooks/inject.js, hooks/wrap-up.js, hooks/stop.js, hooks/stop-failure.js, lib/guard.js, lib/stages.js, lib/stop.js, lib/intercepts.js, lib/queued.js, lib/registry.js, scripts/task.js, scripts/commit.js
---

# 交棒後的停點：盤點與處置

away-12（2026-11-12 task-20261111T232250 build）：plan gate 已答「交棒，之後全部走 Recommended」，hook 仍要求以 AskUserQuestion 先問排隊的硬停指令，controller 的 wrap_up 也被要求改用 AskUserQuestion。這頁列出近期 session 每一種停點、次數與現在的處置。「交棒/away」欄是攔截列 `mode` 為 `handover` 或 `away` 的次數；「全部」含 `present` 與 `preanswer`。`—` 是日誌不記這一種。2026-11-16（task-20261115T080608，判決 `docs/90-agent/judgements/2026-11-15-away-handover-self-stop.md`：17 個交棒 session 中途停 20 次、模型自己收尾 0 次）起，交棒中真的沒路走時改成大聲停：記一筆 stuck，Pane、手機與使用者下一次開口時先看到；下表 `delete`、`idle-stage` 兩列的處置隨之改寫，`stuck`、`StopFailure` 兩列是新增的。

## 盤點表

| 來源 | 停點 | 全部 | 交棒/away | 處置 |
|---|---|---|---|---|
| hook | `push`（guard 硬停） | 0 | 0 | 交棒/away 中 deny 並排隊（`fankeel: queued after the plan-gate handover`），land 的收工清單列出 |
| hook | `delete`（guard 硬停） | 45 | 45 | 2026-11-16 起清單上的路徑放行：計畫 `**Files:**` 的 `Delete:` 項目在交棒題 option one 列出、人核准一次，存成 `preanswer.deletes`，guard 逐條比對整條路徑；其餘照舊 deny 並排隊，萬用字元與目錄遞迴刪除對不上任何一條也排隊。過期的 0 位元組 `.git/index.lock` 交棒中、查無 git 程序時由 `commit.js` 自己刪（`node scripts/commit.js --unlock`）。暫存與 agent 自己 worktree 內的刪除本來就不停 |
| hook | `merge`（guard 硬停） | 1 | 1 | 交棒/away 中 deny 並排隊，收工清單列出 |
| hook | `launch`（guard 硬停） | 1 | 1 | 交棒/away 中 deny 並排隊，收工清單列出 |
| hook | `rules`（改 preanswer.rules 或 session 紀錄） | 0 | 0 | 交棒/away 中 deny 並排隊，Edit/Write 也一樣排隊 |
| hook | `claim`（寫鄰居宣告的檔案） | 4 | 4 | 原本 `ask` 等人；2026-11-13 起交棒/away 中 deny 並排隊（`awayVerdict`，lib/guard.js），收工清單列出 |
| hook | `queued-line`（使用者回來時要求逐條問排隊指令） | — | — | 交棒中不再要求問，`queued.sh` 留給 land（`f6e7078b9`）；`task.js away` 後使用者真的回來時才問 |
| hook | `read-only-agent` | 69 | 48 | 不等人：唯讀 agent 被拒後改走法 |
| hook | `one-await` | 34 | 28 | 不等人：已有 await 在等，結束這個回合 |
| hook | `controlled-stage` | 10 | 7 | 不等人：controller 改為派工 |
| hook | `budget`（子 agent token 上限） | 90 | 50 | 不等人：子 agent 收尾交回 |
| hook | `idle-stage`（stop hook） | 8 | 2 | 人在時不變：叫 session 繼續做下一步，`stop_hook_active` 為真就放行。2026-11-16 起交棒中不看 `stop_hook_active`：使用者自交棒以來沒開口、沒有未看過的 stuck、沒有背景工作就擋，文字說做下一步、真的沒有能做的跑 `task.js stuck` 再結束；同一 stage、同一 HEAD 第 3 次要擋時改成自己記一筆 stuck（`by: 'stop'`）放行（紀錄的 `nudge`，stage 或 HEAD 變了就歸零） |
| hook | `wrap-up`（下一步框帶 ask 或按鈕） | 4 | 2 | 人在時拒絕後改問 AskUserQuestion；2026-11-13 起交棒/away 中拒絕改說取推薦選項、以 `task.js note "later: …"` 記進收工清單（規則 `away-wrap-up`），不再叫 controller 問使用者 |
| hook | `stuck`（交棒中沒路走：`task.js stuck`） | — | — | 2026-11-16 新增：剩下的工作都需要一條被排隊的指令時，模型跑 `node scripts/task.js stuck "<卡在哪>" --run "<要人打的那一行>"` 再結束回合；guard 的交棒與離開提示都帶這句。stop hook 推 3 次沒進展（`by: 'stop'`）、gate 在交棒或離開中替人答了任何一個暫停（`by: 'gate'`，why 是 `<stage> 第二次退回，照規定暫停` 或 `<stage> 照預答暫停`）也各記一筆。使用者下一次開口時 inject 第一行先說「你不在時卡在：…」並標看過；Pane 與手機的離開中區塊多一行「卡住：…」；land 的收工清單列出全部 stuck（看過的也列） |
| hook | `StopFailure`（API 錯誤結束回合，例如 rate_limit、billing_error） | 0 | 0 | 2026-11-16 新增：`hooks/stop-failure.js` 有 active task 時記一筆 stuck（`by: 'StopFailure'`，why 是 payload 的 error）並寫一列攔截日誌（`hook: stop-failure`）；Claude Code 忽略它的輸出，所以不擋、不叫醒，也不加定時叫醒或外部看守（判決第二題：先只記錄與通知） |
| gate | `preanswer`（stage gate 依報告的 Recommended 作答） | 14 | 13 | 自動走 Recommended |
| gate | `handover`（單選、唯一 Recommended 的題目） | 4 | 4 | 自動走 Recommended；2026-11-13 起 `task.js away` 有預答時也作答 |
| gate | `away-unanswered`（作答不了的題目） | 0 | 0 | 2026-11-13 新增：交棒/away 中拒絕並說明怎麼改，或自己取推薦選項、以 `task.js note "later: …"` 記進收工清單 |
| gate | `away-hold`（答了 要離開 後的題目） | 0 | 0 | 有預答的 away 改為作答或拒絕；只答 要離開、沒選自動時照舊 HOLD |
| gate | `plain-unprinted` | 22 | 11 | 2026-11-13 起不再產生：四行由 `hooks/gate.js` 用 `updatedInput` 放進題目卡片，不再讀 transcript 擋下 |
| gate | `gate19-format`、`no-report`、`unchanged` | 6 | 1 | 不等人：agent 補報告或改 gate 再問 |
| ask | 交棒後的 AskUserQuestion（transcript） | 38 | 38 | 5 個交棒 session（其中 1 個 0 次）；8 次被 hook 拒、17 次 hook 作答，其餘到了使用者面前——2026-11-13 起這一類由 `away-unanswered` 擋下 |
| ask | `judgement`（判官 `ask human:` 的題目） | — | — | 仍原樣問人（tests/gate-handover.test.js 釘住）；未解，見下 |
| cc | Claude Code 自己的權限詢問（allow 清單外的呼叫） | — | — | 2026-11-27 判決（away-15）：交棒/away 中由 PermissionRequest hook 回 deny（不 interrupt）、附理由並排進收工清單；沒離開的 session 與人已開口後的主線 hook 不出聲，照常跳詢問；交棒後人開口了，子 agent 的詢問仍照樣 deny。session 紀錄讀不到時 hook 在 stderr 記一行、同樣照常跳詢問。不採用 permissions.denyInsteadOfPrompting（CC 2.1.319）：它只能設在使用者層、managed 或 --settings，一開整台機器每個 session 都生效，而且會拿掉 AskUserQuestion，交棒的自動作答就沒了 |

## 方法

- hook 與 gate 兩類：攔截日誌 `.fankeel/build/intercepts/<UTC 日>.jsonl`（lib/intercepts.js，每個被攔的工具呼叫一列，含 `mode`）。總表用 `node scripts/sessions.js --intercepts --root <repo>`，依 mode 分的數字用同一批檔案逐列加總 `mode`、`hook`、`rule`、`decision`。範圍：2026-11-11～2026-11-12，共 312 列。這些數字是 2026-11-13 取的快照，日誌仍在持續追加，之後重跑會得到更大的數字。
- ask 一類：日誌只記 hook 作答或拒絕的題目，到了使用者面前的不記。改讀 `<config dir>/projects/F--ymlab-fankeel/*.jsonl`（2026-11-11 起修改過的檔），從主線（非 sidechain）第一個含 `交棒，之後全部走 Recommended (Recommended)` 的作答 tool_result 起，數之後的 AskUserQuestion 呼叫與它們 tool_result 的 `is_error`（38 次 AskUserQuestion，其中 8 次被 hook 拒）。腳本全文在 plan `docs/99-archive/2026-11-13-patrol-e-away.md` Task 3 第 3 步。
- 模擬：`tests/away-sim.test.js` 以真 hook 跑交棒後的 build→verify→land——四種硬停、兩題 in-stage、verify gate、中途一次使用者輸入——斷言沒有任何 `ask` 列、收工清單列出四條排隊指令；另一段交棒時核准計畫列的一條刪檔，那條放行、計畫沒列的刪檔排隊，沒別的可做——`task.js stuck` 記下，stop hook 放行，下一次 inject 第一行是那筆 stuck，收工清單列出它。

## 未解

- PermissionRequest hook 在 Desktop 主 session 與子 agent 會不會觸發，官方文件沒明講，只有 issue #99887 的使用者回報；以攔截日誌第一次真的離開後的列數為準。
- 判官 `ask human:` 的題目在交棒中仍等人：`tests/gate-handover.test.js:77-95` 釘住原樣問人，改它不在這批範圍。
- `docs/90-agent/reference/enforcement.md` 換站順序的 scope 表，away 欄 `in-stage and hands questions` 仍寫 `held`；有預答的 away 現在是作答或拒絕。
- `docs/01-guide/what-runs.md:36` 與 `docs/02-architecture/layout.md:112` 仍寫交棒或 away 中 wrap_up 帶 ask 會被拒絕「and AskUserQuestion asked for instead」，與現況不符：`hooks/wrap-up.js` 現在說取 `(Recommended)` 選項並記進收工清單（規則 `away-wrap-up`）。
- 「當下沒有 git 程序」是否足以保證刪過期鎖安全沒量過：編輯器的 git 整合會短暫起 git 再結束，0 位元組又超過 5 分鐘的鎖在查程序與刪除之間被它重新拿走的機率不知道（design `docs/99-archive/2026-11-16-away-stuck-design.md` 沒驗過一節）。
