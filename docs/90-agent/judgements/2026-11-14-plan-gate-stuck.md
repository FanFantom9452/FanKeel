---
judged: 2026-11-14T04:49:53.827Z
model: fable 5.2
agent: fankeel-judge
task: "TODO 全表盤點"
session: 27ffc78a-d0f9-4068-8502-5acb1d0995ea
stage: plan
human: yes
---

# 93 — Plan→Build gate 看起來卡住，為什麼

## Question

# 93 — Plan→Build gate 看起來卡住，為什麼

## Question

使用者問：「為甚麼會這樣卡住？」並附截圖。session 27ffc78a-d0f9-4068-8502-5acb1d0995ea 在 plan 站結尾發出 Plan→Build 的 AskUserQuestion（交棒 gate，四個選項），之後一直沒有作答，最後被中斷。要回答：卡在哪一層、根因是什麼、fankeel 該改什麼（或不該改）。

Options（判斷落在哪一個，或寫出另一個）：

A. **Desktop 沒畫出卡片**：gate.js 放行後，Claude 桌面 app 沒把 AskUserQuestion 卡片顯示給使用者（例如 updatedInput 改寫後的題目、過長的 label `Go to Build — 交棒，之後全部走 Recommended (Recommended)`、四選項），所以使用者只看到轉圈。
B. **卡片有畫，但沒人知道在等**：卡片正常顯示，使用者不在；監控站／pane 顯示「等你 0 分」，沒把這題算成在等使用者，手機也沒收到，所以看起來像卡住而不是在等人。
C. **app 關閉或睡眠**：00:12Z 的 `interruptedByShutdown: true` 表示 app 關掉時這題仍掛著；「卡住」其實是 app 生命週期，不是 fankeel。
D. 其他（寫出來）。

## Background — 已查到的事實（controller 讀的，請 reader 抽查）

- 時間線（session transcript `C:/Users/user/.claude/projects/F--ymlab-fankeel/27ffc78a-d0f9-4068-8502-5acb1d0995ea.jsonl`，約第 356–380 行）：
  - 22:28:21.7Z plan stage agent 回 plan.md 路徑；controller 讀 gate 區塊。
  - 22:28:34.262Z assistant 發出 AskUserQuestion（tool_use id `toolu_01XjBNQUDNrDSbiooRyPBSCY`）。
  - 22:28:34.792Z `.fankeel/build/intercepts/2026-11-13.jsonl` 最後一行：`hook: gate, rule: gate-pass, decision: pass` — gate.js 0.5 秒內放行。
  - 之後沒有任何事件，直到 2026-11-14T00:12:14.546Z：tool_result「The user doesn't want to proceed…」與 `[Request interrupted by user for tool use]`，該行帶 `"interruptedByShutdown": true`。
  - 04:39:29Z 使用者回來打 `/fankeel-ask 為甚麼會這樣卡住?`。
- 截圖（使用者附的）：對話最後一則是「The plan is saved at the build path, and the gate page and phone link are ready for review.」（6 hours ago），下面是「Asked "Plan→Build" Stopped」與題目一行，右下角轉圈；狀態列 `FANKEEL PLAN v0.222.0 … 本站 385 分 等你 0 分 遠端 X`；右側 pane `agents 0 在跑 · 16 完成`、route 3/6。
- 同一 session 稍早的 design gate 被 gate.js 以紅字退件（option 1 description 137 字超過 100），重發後正常顯示並被作答 — 所以 gate 卡片在這個 app 裡平常是畫得出來的。survey gate（三題、四選項）也正常作答。
- Plan gate 的 option 1 label 是 preanswer 交棒規則指定的 `Go to Build — 交棒，之後全部走 Recommended (Recommended)`（`lib/stages.js` 的 preanswer 文字）；survey／design gate 的 label 都短。
- profile：`gate.station off`（gate.js 不等監控站作答）、`gate.away off`。
- `.fankeel/build/task-20261113T220349/` 下沒有 `plan-pending.json`（docs/90-agent/reference/drive.md:22 說 gate.js 會寫 `<stage>-pending.json` 讓監控站顯示題目）。
- 這次的 assistant 訊息是 thinking 內一句話＋tool_use，沒有 text block（transcript 第 370 行左右）；之前幾次 gate 前都有可見的 text（印 path、gate page、phone）。

## Paths to read

- `hooks/gate.js`（放行路徑、updatedInput、pending 檔、preanswer／交棒）
- `lib/stages.js`（preanswer 交棒 gate 的 label 文字）
- `lib/station.js` 與 statusline 算「等你 N 分」的程式（grep `等你`、`waiting`、`pending`）
- `docs/90-agent/reference/station.md:1633` 附近（gate.station）、`docs/90-agent/reference/drive.md:22`
- `.fankeel/build/intercepts/2026-11-13.jsonl` 最後幾行
- transcript 上列行號（只讀 356–382 行，檔案 1.6MB，別整份讀）
- `docs/90-agent/judgements/` 下與 gate、desktop 卡片、AskUserQuestion 顯示有關的舊判決（grep `AskUserQuestion`、`卡片`、`Stopped`）

## What counts as an answer

- 指出卡在哪一層（fankeel hook／desktop app 顯示／使用者不在＋提醒失效／app 關閉），每個說法附 path:line 或 transcript 行號。
- 說明「等你 0 分」為什麼沒把這題算成在等使用者，若是 fankeel 的缺陷，指出該改的檔案與一句改法。
- 如果判斷需要使用者說他當時看到什麼（有沒有看到選項卡片），用 `ask human:` 問一題，選項就是 A／B／C。

## Answer shape

七欄位（`pick:` 必有，`ask human:` 最後），`## 白話` ≤600 字，`## Summary` 任意長。

## Answer

pick: D（主因是 C，外加 fankeel 兩個缺口）— Claude 桌面 app 在 00:12:14Z（台北 08:12）自己套用更新並強制關閉，把還掛著的 Plan→Build 題目記成「使用者拒絕」；重開後沒有任何東西重問。fankeel 的 hook 層沒卡。要補兩處：重開後重問、「等你」把沒回答的題目算進去。A 沒有證據，也無法靠檔案排除。
why: gate.js 在 0.5 秒內放行，之後 1 小時 44 分沒有任何紀錄（transcript:371→372、intercepts/2026-11-13.jsonl:431）。
  transcript:372 的拒絕帶 `interruptedByShutdown: true`；Windows 套件紀錄 08:12:15.922 以 `ForceApplicationShutdownOption` 把 Claude 5.11492.2.0 換成 5.11492.5.0；機器沒有睡眠或重開機。
  重開後沒人重問：SessionStart 的 matcher 是 `startup|clear|fork`，沒有 `resume`（.claude-plugin/plugin.json:14）；lib/registry.js:748 明寫死在 gate 的 `gateAt` 不修。
  「等你 0 分」：分鐘數只在作答時由 `gateClose` 累加（lib/registry.js:785-789），band 只讀 `waited[stage]`（hooks/pane-band.ts:161）；`gate.station off` 不寫 pending 檔（hooks/gate.js:149）。
  抽查五個 reader 各一處以上，全部與摘要相符；22:28–00:12Z 之間卡片有沒有畫出來，沒有任何檔案記錄。
would flip if: 實測同一張「四選項、第一個選項是長的交棒 label」的卡片在桌面 app 畫不出來 → 主因要加上 A（這個 label 在本專案的 transcript 裡是第一次送出，沒有前例可比）。
  Claude Code 重開 session 時其實不發 SessionStart(resume) → pick 不變，但改法要從「加 matcher」換成在使用者下一句話進來時檢查。
unread: 使用者的截圖（brief 沒給路徑，只採用 brief 的文字描述）；brief 列的其餘路徑都由 reader 讀過，我自己沒有整份讀任何一個。
delegated: hooks/gate.js、lib/stages.js、lib/handoff.js、lib/registry.js、.claude-plugin/plugin.json、hooks/inject.js（grep）、docs/90-agent/reference/station.md:1633、docs/90-agent/reference/drive.md:22 — sonnet
  hooks/pane-band.ts、hooks/pane.ts、hooks/pane-lang.ts、lib/registry.js、lib/station.js（:713、:1046）、hooks/resume.js:153、docs/90-agent/todo/*.md — sonnet
  transcript 27ffc78a…jsonl 第 350–390 行與全檔 AskUserQuestion 掃描、.fankeel/build/intercepts/2026-11-13.jsonl — opus
  docs/90-agent/{judgements,todo,plans,reference} 的 16 個關鍵字 grep — sonnet
  Claude Code 2.1.321 的 claude.exe（兩個 build）、Windows System 與 AppXDeploymentServer 事件紀錄、app 資料夾、目前的 process — opus
  ask human 區塊的 cold read — sonnet
checklist: 1 hooks/gate.js 放行路徑與 pending 檔 — answered
  2 lib/stages.js 交棒 label — answered（lib/stages.js:666，與送出的 label 相同；gate.js 沒有 label 長度檢查）
  3 「等你 N 分」怎麼算 — answered
  4 station.md:1633、drive.md:22 — answered（文件與程式一致：pending 檔只在 gate.station 開著時寫）
  5 intercepts 尾端 — answered
  6 transcript 356–382 — answered
  7 舊判決 — answered（沒有任何一份判過「桌面 app 畫不出卡片」或「gate 被關機中斷」）
  8 00:12Z 當時 app 在做什麼 — answered（自動更新強制關閉）；app 自己的 log 資料夾是空的 — not answered
  9 重開後有沒有東西重問 — answered（沒有）
  22:28–00:12Z 卡片有沒有畫在螢幕上 — not answered（見 ask human）
  cold read: 通過
ask human:
  - q: 台北時間早上 6:28「要不要開始 Build」那一題送出後，到 8:12 Claude 桌面 app 自己更新重開之前，你在那個對話視窗看到的是什麼？
    option: 我還在看那個視窗，只看到轉圈，一直沒有出現可以點的四個選項 → 主因改成「桌面 app 沒把這一題的選項畫出來」，更新重開只是後來才發生的事；fankeel 要另外做兩件事：發題前先印一行看得到的字、把第一個選項的名字縮短，並把畫不出來的情況回報給 Anthropic
      pro: 找到真正擋住你的那一層，之後同樣的題目不會再只剩轉圈。
      con: 要多做一輪實測才能重現，這次要修的範圍會變大。
    option: 題目送出時我已經沒在看那個視窗，回來才看到題目旁邊標著 Stopped（題目被取消後的標示） (assumed)
      pro: 不用再查桌面 app，只補兩處：app 重開後把沒回答的題目重新問一次、視窗下方那一列的「等你 N 分」把還沒回答的題目算進去。
      con: 如果選項其實沒有畫出來，這個問題會留著，下次你在場時還會遇到。
    option: 我有看到四個選項，只是沒選就去做別的事 → 主因只剩「app 更新重開把這一題取消了」；fankeel 只補「app 重開後把沒回答的題目重新問一次」這一處，「等你 N 分」的修正改成之後再排
      pro: 要改的最少，一個改動就能讓你回來時題目重新出現。
      con: 你不在時，畫面上仍然看不出這個對話正在等你回答。
    reason: 選項有沒有畫在螢幕上，只有當時看著螢幕的人知道；對話紀錄只記了題目送出與被取消的時間，桌面 app 自己的紀錄資料夾是空的。

## 白話

不是 fankeel 把題目擋住。是 Claude 桌面 app 早上 8:12 自己更新重開，把那一題當成「你按了拒絕」取消掉，重開後沒有人再問一次。
就像櫃檯叫了你的號碼，你不在，接著整棟樓跳電重開，叫號機把你的號碼當成「本人放棄」清掉；你回來只看到一張作廢的號碼牌，卻沒有人重叫。
fankeel 的檢查在題目送出後半秒就放行了，之後 1 小時 44 分完全沒有動靜，直到 app 更新。電腦沒有睡眠，也沒有重開機。
畫面上的「等你 0 分」是另一個缺口：那個數字只在你答完題目時才累加，沒答完或被取消的題目一分鐘都不算，所以等了很久看起來像沒在等。
建議補兩處：app 重開後把沒回答的題目再問一次；「等你」把還開著的題目算進去。
有一件事只有你知道：8:12 之前你有沒有在那個視窗看到四個選項。我先假設你當時不在。

## Summary

Repository root F:/ymlab/fankeel, tree at c169e3fe8. Times are UTC unless marked; the machine is on Taipei time (UTC+8).

### Timeline

| UTC | Taipei | What happened | Source |
|---|---|---|---|
| 22:13:11 | 06:13 | Last real user input: the Design→Plan re-send answered in 43 s | transcript:270 |
| 22:28:21.7 | 06:28 | Plan stage agent returns | transcript:356 |
| 22:28:34.262 | 06:28 | AskUserQuestion Plan→Build, 1 question, 4 options, thinking block only, no text block | transcript:370-371 |
| 22:28:34.792 | 06:28 | `hook: gate, rule: gate-pass, decision: pass`, last line of the log | .fankeel/build/intercepts/2026-11-13.jsonl:431 |
| 00:01:41 | 08:01 | App update staged, registration deferred because 5.11492.2.0 was running | AppXDeploymentServer events 603, 855, 658 |
| 00:12:14.537 | 08:12 | tool_result `is_error`, "The user doesn't want to proceed…", `interruptedByShutdown: true`, Claude Code 2.1.321 | transcript:372 |
| 00:12:15.922 | 08:12 | `RegisterByPackageFamilyName` with `ForceApplicationShutdownOption`, 5.11492.2.0 → 5.11492.5.0 | AppXDeploymentServer event 603 |
| 00:12:49 | 08:12 | App processes back up on the new version; this session's host is not among them | process start times |
| 04:38:52 | 12:38 | This session's host starts again on Claude Code 2.1.325 | transcript:383, PID 65368 |
| 04:39:29 | 12:39 | User types `/fankeel-ask 為甚麼會這樣卡住?` | transcript:384 |

Two small corrections to the brief: the rejection is at 00:12:14.537Z (transcript:372) and the "[Request interrupted…]" text at .546Z (transcript:373). And `等你 0 分` is drawn by the Desktop pane band (hooks/pane-band.ts), not by a statusline script.

### Which layer

1. **fankeel hook: not stuck.** On pass, gate.js emits either nothing or an `updatedInput` that only appends the report's four plain lines under the first question (hooks/gate.js:348-351, :268); `"allow"` appears only with station answers (:339-346). There is no label-length check and no check for a preceding text block. The 100-character cap is on descriptions only (lib/handoff.js:273), and a violation refuses, so no `gate-pass` would have been logged. The handover label is exactly what lib/stages.js:666 prescribes.
2. **Desktop app drawing the card (option A): no evidence for it, and files cannot rule it out.**
   - Against A: docs/90-agent/reference/subagents.md:626 records a 2026-11-13 measurement that the desktop app shows `updatedInput`-rewritten questions. Two gates in this session had no text block and were answered in 11 s and 43 s (transcript:57, :268). The four-option survey gate was answered (transcript:121).
   - What stays open: across every transcript of this project, this is the first AskUserQuestion carrying the long handover label (my own scan found 1 ask, 0 answers). No earlier case shows this exact card rendering. The app's own log folder is empty.
3. **Nobody told (option B's half): true as a gap, not the terminal cause.** With `gate.station off` no pending file is written (hooks/gate.js:149), so the band draws no gate badge. docs/90-agent/todo/pane-1.md:21 records that as by design. Phone push was removed (docs/90-agent/todo/notify-3.md). `遠端 ✗` means Remote Control was not connected (hooks/pane-band.ts:172). The transcript has no Notification or idle record after 22:28Z.
4. **App lifecycle (option C): the terminal cause.**
   - The reader's grep of the 2.1.321 `claude.exe` found `interruptedByShutdown` is set only for abort reason "shutdown", which only the SIGTERM handler uses. The same path writes the "user doesn't want to proceed" rejection for a tool call still waiting on the user. I did not re-grep the binary.
   - The Windows package log shows the forced update 1.4 s later, which I re-ran and confirmed. The System log has no sleep, resume, shutdown or restart event between 22:00Z and 05:00Z.
   - Not in any log: whether the user clicked a "relaunch to update" button or the app restarted by itself.
5. **After the restart: nothing re-asks.**
   - The rejection text tells the model to stop and wait, so the controller correctly did nothing.
   - fankeel's SessionStart matcher is `startup|clear|fork` (.claude-plugin/plugin.json:14), with no `resume`.
   - The only "ask again" sentence is for `gate.away` (hooks/inject.js:279).
   - lib/registry.js:748-751 says a `gateAt` left by a session that dies at a gate is "overwritten by the next one rather than repaired".
   - The user came back to `Asked "Plan→Build" Stopped`, no card, and a band reading 0 minutes waited.

### Why 「等你 0 分」

- `gateOpen` only stamps `data.gateAt` (lib/registry.js:759). gate.js calls it at hooks/gate.js:318 whatever `gate.station` is.
- Minutes are added only in `gateClose`: `held = Date.now() - opened; waited[stage] = had + held` (lib/registry.js:785-789). It is called from hooks/resume.js:153 on PostToolUse of an answered AskUserQuestion.
- The band reads `entry.waited[stage]` and nothing else (hooks/pane-band.ts:159-161). The pane takes a live `gateAt` only from a pending file (hooks/pane.ts:197, the reader's citation, not spot-checked by me).
- So an open gate shows 0 the whole time it is open, and one killed by shutdown never reaches `gateClose`, so its 1 h 44 m is dropped. Whether Claude Code fires PostToolUse for a shutdown-rejected call was not verified; the 0 on the user's screen is consistent with it not firing.
- `本站 385 分` is wall clock from the stage's start (hooks/pane-band.ts:158). Nothing is subtracted, so it includes the open question and the hours the app was down.
- No TODO covers this. The nearest, docs/90-agent/todo/gate-12.md:4, is the opposite case (a rejected gate leaving `gateAt`) and is done.

### What fankeel should change

1. **Re-ask after a restart.** In .claude-plugin/plugin.json:14, add `resume` to the SessionStart matcher for hooks/inject.js. When the session record still holds `gateAt` and `gateAsked.stage` equals the current stage with no newer `gateAnswered`, inject the sentence hooks/inject.js:279 already uses for `gate.away` ("ask again … the question held while they were away"). Not verified: that the desktop app fires SessionStart with source `resume` when a session is reopened. If it does not, the same check belongs on the user's next prompt.
2. **Count an open gate in 「等你」.** In hooks/pane.ts:197, fall back to the registry record's `gateAt` when there is no pending file. In hooks/pane-band.ts:161, add `now - gateAt` for the current stage and paint it in the waiting colour. The data is already written; only the reader side changes.
3. **Leave alone:** the pass path of hooks/gate.js, and the handover label, unless the user picks the first option under `ask human:`.
4. **Outside fankeel:** the app update recording a pending question as a user rejection and not restoring the card. fankeel can recover from it (item 1) but cannot prevent it; worth reporting upstream.

### Spot-checks

All matched the readers' summaries.

| Reader | What I opened | Result |
|---|---|---|
| gate path | hooks/gate.js:142-167 | pending file only when `gate.station` is a positive integer; removed in `finally` |
| gate path | .claude-plugin/plugin.json:14 | matcher `startup|clear|fork` |
| waiting clock | lib/registry.js:745-793 | comment at :748-751; `gateOpen` :759; `gateClose` :785-789 |
| waiting clock | hooks/pane-band.ts:154-172 | `waited` from `waits[stage]` only; gate badge only when `gateUntil` is non-null |
| transcript | lines 370-373 and 383-384 via node; last intercept line | timestamps, labels, `shutdown=true` on 372 and 373, version 2.1.321 → 2.1.325, intercepts line 431 |
| judgements | docs/90-agent/todo/pane-1.md:21, docs/90-agent/reference/subagents.md:626 | both say what was reported |
| app evidence | AppXDeploymentServer log, 00:00–00:14Z | events at 08:01:41, 08:01:42, 08:01:44, 08:12:15.922 and 08:12:15.985 local, as reported |

Two verified facts were added to F:/ymlab/fankeel/.fankeel/build/task-20261113T220349/context.md (entries 11 and 12): the Plan→Build gate was never answered and must be asked again, and how `waited` is accumulated.

The cold reader restated the question and all three options correctly. It said `Stopped` and `等你 N 分` were not located on screen, so I added a short gloss to each in the assumed option after its read.

### Not checked

- The user's screenshot itself.
- hooks/resume.js:153, hooks/pane.ts:197, hooks/inject.js:279 and lib/handoff.js:273, which are reader citations.
- The `claude.exe` grep for `interruptedByShutdown`.
- Whether the 2026-11-09 pick to wire gate-open into the station's browser notification ever shipped.
- The Application event log.

## 人類的回答

answered: 2026-11-14T05:01:20.962Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 台北時間早上 6:28「要不要開始 Build」那一題送出後，到 8:12 Claude 桌面 app 自己更新重開之前，你在那個對話視窗看到的是什麼？ | 題目送出時我已經沒在看那個視窗，回來才看到題目旁邊標著 Stopped（題目被取消後的標示） | 題目送出時我已經沒在看那個視窗，回來才看到題目旁邊標著 Stopped（題目被取消後的標示） | 照 pick: |
decision: 照 pick:

