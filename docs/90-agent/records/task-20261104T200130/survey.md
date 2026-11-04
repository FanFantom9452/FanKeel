fankeel map — 1717 markdown files, 6 planned not built, 436 retired, 345 undeclared。
掃描器（survey.js awayAt preanswer personDecides preanswerStop AWAY_QUESTION holdSeconds，source git）：skipped 1 over cap、36904 no pattern、34 nested repos；命中 4 個 preanswer 測試檔與 hooks/gate.js:187、hooks/mod.ts:20、hooks/stop.js:29、lib/context.js:207、lib/guard.js:408、lib/registry.js:732-750、lib/stages.js:638-641。

結論：controller 的四個缺口全部查實，現況代碼與文件一致。class bounded 站得住，前提是不新增推送通道；鎖屏通知才會升 architectural。使用者上一輪要求補兩件事，現在補上：瘦身 session 實際改了什麼，以及每一站會呼叫哪些腳本。瘦身那邊的改動很小，碰到我們檔案的只有幾行，所以順序安排比等待更划算。

**四個機制：觸發、存放、測試**
- gate.away：hooks/gate.js:157-175 在 `leavingAt` 已設且 gate.station 沒開時擱下問題；`leavingAt` 由 hooks/resume.js:43 在使用者答「要離開」時寫（lib/registry.js:701），gate 擱題時寫 `awayAt`（registry.js:710）；hooks/compact.ts:168-178 看到 awayAt 就壓縮，hooks/inject.js:272 在使用者下一句話時要求重問，lib/stop.js:97 讓 Stop 放行。測試：tests/away-hold、away-leaving、away-docs、away-reference。
- 預答：scripts/task.js:1778 寫 `preanswer`（registry.js:739），hooks/gate.js:187 `preanswerFor` 代答並 `markPreanswered`（registry.js:750 寫 `preanswered[stage]={label,at}`）。只在 plan 站（或沒有 plan 的 design 站）問一次（lib/stages.js:641）。測試：gate-/guard-/stages-/task-preanswer.test.js。
- 硬停：lib/guard.js:408 `preanswerStop`，hooks/guard.js:132 與 :152 輸出 `permissionDecision: 'ask'`。測試：guard-preanswer.test.js。
- 手機與站：gate.station（lib/profile.js:36）、phone.hold（:37，hooks/stop.js:29 預設 1800 秒）、station.remote（:49）。

**缺口 a 成立。** hooks/mod.ts:36 的 `tool.check` 只匹配 `Agent`，Bash 與 PowerShell 的硬停 ask 在 auto mode 交給分類器，人不在時分類器可能放行。硬停 reason 固定以 `fankeel: this task's gates are pre-answered` 開頭（lib/guard.js:415），mod 可照 `personDecides`（mod.ts:20）加第二個前綴、matcher 擴到 Bash 與 PowerShell；commit 路徑的 ask 用同一個 `stop` 字串（hooks/guard.js:60-62），一併認得出。兩點未驗證：型別檔 index.d.ts:12869 的 `ToolCheckResult` 沒有 `decider` 欄位，`decider: 'person'` 的依據只有 tests/mod-decider.test.js:3 的 CC 2.1.304 註記，我沒在真實 auto mode 驗證；mod 沒載入時 ask 退回現況，符合 2026-10-07-mod-reopen。

**缺口 b 成立。** task.js 的 COMMANDS（scripts/task.js:1847-1864）沒有 away 類子命令；`leavingAt` 只能靠 gate.away=ask 的額外一題、且 context 超過 200k 才出現；預答只在 plan 站問；設定精靈 Q7（assets/station/settings-page.js:263）只寫機器層預設。最自然的掛法是新的 `task.js away`：一次寫 `leavingAt`（可同時帶預答），不依賴 200k 門檻，hooks 都已讀這些欄位。gate 固定選項會動 gate 去重與逐字比對，init 選項只在開 task 時出現，兩者較差。

**缺口 c 成立。** hooks/pane.ts（PLACES :29，band :743、Pane :788）、assets/station、scripts/station.js、lib/phone.js 完全沒讀 `preanswered`、`awayAt`、`leavingAt`（grep 零命中）。`preanswered` 夠畫「哪幾站代答過」，「停在哪」是現有 stage，「在等什麼」要靠 pending gate 或被硬停擋下的指令，後者沒有存放處，要新增欄位。/m 頁沒有對應位置，要在 mobile.js 的 session 卡片加一行。

**缺口 d 成立。** assets/station/sw.js 只快取外殼、網路優先（:23），沒有 push 或 showNotification；mobile.js:2130-2131 是 setInterval 輪詢；float.js 的 Notification 只在桌面分頁。鎖屏通知沒有現成機制，且 notify-gone 測試鎖著移除；留在 TODO 的「通知做回來，不走第三方」條目，不併入。

## 瘦身 session 現在改了什麼

它在 worktree `.claude/worktrees/bold-clarke-b6690a`，branch `claude/gracious-faraday-bf2ee7`，比 main 多約 24 個 commit，最後一個是 11-05 03:57（`skill-slim close repairs the suite…`），共 60 個檔案，+3088 / -815，我讀了 `git diff main...HEAD`，沒有未提交的改動。性質是文字瘦身，不是行為改動：
- 各 stage 的 SKILL.md 刪敘事（`skills/fankeel/SKILL.md` 少 461 行），理由搬到 docs/90-agent/reference 的 rationale 與 subagents、registry、documents 等頁（registry.md +190）。
- 三個和我們共檔的程式檔只動幾行：lib/stages.js 新增常數 `PLUGIN_PATH` 與一個 export；scripts/task.js 在進站開場多印一行 `context.js add` 完整指令；lib/render.js 多 import `PLUGIN_PATH` 並多印一行。完全沒碰 preanswerRule、COMMANDS 或 cmdPreanswer。
- scripts/skills-check.js 新增規則：SKILL.md 不得自帶 `<plugin>` 解析規則；skill 大小上限調成實測值（tests/skill-size.test.js）。新增 tests/plugin-path、rationale、eval-gate-handoff、stage-entry-context。
- docs/01-guide/profile.md 與 docs/README.md 兩邊都改了：它改了 2 與 6 行，main 工作樹也有未提交的修改，land 時會要合併。

影響：我們的 build 不要往 SKILL.md 加字（會撞大小上限與 rationale 測試），離開的說明寫在 docs/90-agent/reference 的新頁或決策頁，不寫進 skill。

## 與瘦身任務的碰撞

對方持有：lib/stages.js、scripts/task.js、skills/fankeel/SKILL.md、lib/render.js、skills/fankeel-build/SKILL.md、skills/fankeel-survey/SKILL.md、skills/fankeel-verify/SKILL.md、tests/skills.test.js、tests/skill-size.test.js、docs/02-architecture/pipeline.md、docs/90-agent/reference/subagents.md、docs/90-agent/reference/registry.md。profile 的 guard 是 deny，碰到的編輯會被拒。
- 會碰撞，等對方 land：scripts/task.js（新增 `away`，COMMANDS 在 :1847）；lib/stages.js（若進站規則要說離開，或改 preanswerRule :641）；registry.md（若新增 registry 欄位的說明）；pipeline.md（若流程圖補離開）。兩邊改的 hunk 不同，land 後合併不會衝突，只是現在被 guard 擋。
- 只有我們會動：hooks/mod.ts（decider 前綴、matcher）；hooks/guard.js、lib/guard.js（前綴常數）；hooks/gate.js、resume.js、inject.js、compact.ts、stop.js；lib/stop.js、lib/context.js、lib/profile.js；lib/registry.js（新欄位與 away 寫入函式）；hooks/pane.ts（回來摘要列）；assets/station/mobile.js、scripts/station.js、lib/phone.js（/m 一行）；新測試檔；docs/03-decisions 新決策頁；docs/90-agent/reference 的新頁。
- 建議順序：先做不碰撞的（mod decider、registry 欄位與寫入函式、guard 前綴、Pane 與 /m 摘要、決策頁與其測試），最後才接 `task.js away` 薄包裝與 stages 規則字樣。邏輯放 lib/registry.js，task.js 只留一層呼叫，把碰撞面縮到最小。

## 每一站會呼叫哪些腳本

資料來自各 SKILL.md 內的 `scripts/*.js` 字樣，是 skill 叫 agent 去跑的腳本，不是 hooks。下表是名單，不是呼叫次數；我沒有逐支腳本讀內容，也沒執行流程核對。

| 站 | skill 叫跑的腳本 | 與離開的關係 |
|---|---|---|
| /fankeel 入口 | task.js start、show、stage、route、next、note、intends、profile、guard、down、clear、adopt、release；orient.js；todo.js list/new；todo-check.js；survey.js badge；shelf.js | `task.js start` 開 entry；離開入口的自然位置就是這一族 |
| survey | orient.js、map.js、survey.js（--tree、--all、--include-role、--affected）、layout.js、residue.js、todo.js list、task.js route、context.js add | 無；結尾 gate 是第一個可被問或被擱的 gate |
| design | tune.js wait/done、design-traits.js、board.js check、context.js add | tune.js wait 是使用者互動點，人離開時會卡住 |
| plan | ledger.js（--plan）、task.js intends、map.js、context.js add | plan 站結束是預答 `preanswerRule` 唯一的詢問點（lib/stages.js:641） |
| build | ledger.js（ready、brief、workflow、complete）、suite.js --session、review-check.js、lenses.js、docs-check.js、docs-moved.js、tune.js serve/wait/done、task.js intends、await.js、context.js add | 長時間無人值守，最適合離開；硬停 push/delete/merge/launch 多半出在 commit 與 land 前後 |
| verify | verify-map.js --range、suite.js --session、security-local.js --range、lenses.js、docs-check.js、ledger.js、task.js profile、context.js add | 同上 |
| audit | residue.js、docs-check.js、docs-audit.js（--batches）、verify-map.js、todo-check.js、test-audit.js、memory-check.js、input-check.js、css-dead.js、context.js add | 同上 |
| land | version.js、suite.js、residue.js、record.js session/write/retro、land.js clean/merge、todo-check.js、task.js show/profile/land、skills-check.js、shelf.js run、memory-check.js、map.js、conversation.js --bundle、ci-status.js、archive.js、context.js add | `land.js merge/clean` 正是硬停的 merge 與 delete；land 預答要不要留給人最關鍵 |

每一站另外有 hooks 自動跑（.claude-plugin/plugin.json），離開流程真正接在這裡：SessionStart 的 carry.js；UserPromptSubmit 的 inject.js（awayAt 回來時重問）；PostToolUse 的 resume.js（AskUserQuestion 後寫 leavingAt）、touch.js 與 gate-write.js（寫檔）、budget.js；PreToolUse 的 gate.js（擱題、預答，AskUserQuestion）、guard.js（Edit/Write 與 Bash/PowerShell，含硬停）、dispatch-gate.js、title.js、relay-cap.js、wrap-up.js（Agent 與 SendMessage 等）；SubagentStart 的 brief.js；Stop 的 stop.js；SessionEnd 的 leave.js。mod 的 compact.ts 與 pane.ts 另在 hooks/mod.ts 載入。

planned, not built: 6 頁 design-intent，與這個 task 無關（未逐頁讀）。
not found: 無；沒有既有的 `away` 子命令或回來摘要。
unknown: `decider: 'person'` 對 Bash ask 在真實 auto mode 是否生效；/m 卡片資料來源（scripts/station.js 的 mobile.json 組裝）沒逐行讀；腳本表只依 skill 文字，沒有跑一遍實際流程。
skipped: 36904 檔無宣告樣式（圖檔、文件、資料），34 個巢狀 repo 即 .claude/worktrees 的副本，與本題無關；1 個超過大小上限的檔未開。
users: none — 只在既有頁面加一行，沒有新角色；本次未更新 users.md。
class: bounded — 一個新 task.js 子命令、mod 一個前綴、Pane 與 /m 各一行，全是讀既有 registry 欄位；若改成新的離開狀態機取代 leavingAt/awayAt/preanswer，或做推送通知，就升 architectural。
route: unchanged

reads:
lib/guard.js:408 — 硬停 reason 的前綴與四類指令
hooks/mod.ts:20 — personDecides 與 tool.check matcher，要擴的地方
hooks/gate.js:157 — 擱題、預答、markPreanswered 的接點
lib/registry.js:700 — leavingAt/awayAt/preanswer/preanswered 欄位的讀寫
scripts/task.js:1778 — cmdPreanswer 與 COMMANDS，新子命令的模板（對方持有，build 後段才動）
hooks/pane.ts:743 — band 與 Pane 要加摘要列的地方
assets/station/mobile.js:557 — 手機卡片加一行的位置

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : 人離開的流程，補完瘦身 diff 與各站腳本後，進 design？","multiSelect":false,"options":[{"label":"Go to Design (Recommended)","description":"瘦身那邊只改 stages、task、render 共幾行且不碰預答與 COMMANDS；design 照「先做不碰撞的、task.js away 與 stages 字樣最後」排 build，離開說明寫在 reference 與決策頁，不進 SKILL.md。"},{"label":"Stay in Survey","description":"要我再逐支讀某幾站的腳本內容，或在真實 auto mode 驗證 decider person，請指名要哪幾支。"},{"label":"升 architectural 再進 Design","description":"把鎖屏通知併入，會新增推送通道；路線改成七站，成本明顯變大。"},{"label":"暫停","description":"先停在這裡，等瘦身 session land 後再接。"}]}],"next":"Go to Design：定離開入口、硬停 decider、回來摘要，build 先做不碰撞的"}
```
