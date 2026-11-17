---
judged: 2026-11-17T05:12:16.550Z
model: fable 5.2
agent: fankeel-judge
task: "兩個 live session 異狀：判決歸檔與修法討論"
session: d50b17ae-f657-4cc1-8b2d-168dad9466f1
stage: survey
human: no
---

# 100 — 六項修法的方向，各自對不對、先做哪些？

## Question

record: docs/90-agent/judgements/2026-11-17-two-live-sessions-cause.md

# 100 — 六項修法的方向，各自對不對、先做哪些？

## Question

上一份判決（record 那行）把兩個 live session 的異狀逐項歸因，留下 fankeel 自己的缺口。controller 對六項提出修法方向，使用者說「照這六項問第二輪判官」。請逐項判斷方向**採用、改成甚麼、或不做**，並給出一個落地順序（哪幾項合成一個任務、哪幾項分開）。

六項與 controller 的提議：

1. **Pane 顯示 191 running**（TODO「Pane 計數｜卡住的算 running」，`docs/90-agent/todo/pane-26.md`；`hooks/pane-status.ts:551` 把 `end === null` 都算 running）
   提議：改看 transcript 尾：有 SubagentHandback 算「完成」，超過 10 分鐘沒寫入算「沒動靜」，其餘算「在跑」。
2. **interim「waiting on its own background work」通知連發**（TODO「等待通知｜主控誤當最終報告」，`docs/90-agent/todo/agent-3.md`；`agents/fankeel-brain.md:213-219`）
   提議：每次收到 interim 通知，由 `await.js` 印一份「誰還在外面、最後寫入幾秒前」的名單，主控照轉給使用者。規則放在 script 輸出裡，不靠模型記住 rule 文字。
3. **測試站沒人負責啟動**（TODO「測試站｜沒人負責啟動」，`docs/90-agent/todo/render-7.md`；`scripts/render.js`、`.fankeel/render.json`、`lib/shots.js:286`）
   提議：`render.json` 加 `server: {start, port}`；build 一開始、使用者還在時就 preflight：試啟動並檢查連得上，被擋就當場問，不要等交棒後才排進收工清單。
   **開放的設計題**：auto-mode classifier 曾兩次拒 `node tests/fixtures/focus-station.js`（[Destructive or Unwanted Actions]、[Undermining Oversight]）。preflight 時讓 fankeel 的 script（render.js）自己啟動 server，還是一律交給使用者／主控、fankeel 只做連線檢查與提早發問？要考慮的有：classifier 會不會照樣擋、繞過 classifier 的觀感、交棒（away）時 hard stop 排隊的規則。
4. **叫醒已 handback 的 agent，第二份報告丟失**（TODO「叫醒的 agent｜第二份報告丟失」，`docs/90-agent/todo/handback-1.md`）
   提議：新增 SendMessage 的 PreToolUse hook，目標 agent 的 transcript 已有 handback 時擋下，請主控改派新的 agent 並附上 relay 路徑。
5. **agent 做完後，舊 await 仍喊逾時**（判官上次說是推論、未驗證；`docs/90-agent/todo/await-11.md`、`await-14.md` 已 done；B 的 `576fac653` 加了 busy）
   提議：先查證。真的重現，才讓 `await.js` 在目標已 handback 時安靜結束。
6. **/fankeel-ask 不開右側面板**（TODO「ask｜不開右側面板」，`docs/90-agent/todo/entry-9.md`）
   使用者原則：只要用 fankeel skill 跑事，右側 panel 就要顯示。沒有任務的新 session 跑 ask，要依情況開面板；要收錄時可以自動開任務（judge.js record 目前會拒絕沒有 active entry 的 session，這次就碰到，controller 只好開了一個 survey→design 任務，之後又被 controlled-stage guard 擋 git commit）；已在任務中再跑 ask 就不重開。

## Options（每一項各自選）

- a. 採用 controller 的提議
- b. 改成另一個做法（說清楚是甚麼）
- c. 不做／併入別項

## Background

- 本 repo 是 fankeel 本身，source 在 `F:/ymlab/fankeel`，安裝的 plugin 在 `F:/ymlab/fankeel-dist`。
- B session（worktree `.claude/worktrees/nice-mendeleev-75b07b`，branch `claude/gracious-cohen-e90419`）正在 land：四個修補（planner 回傳、並行上限 19、await busy、worktree render 檢查）尚未進 main，在分支上 bump 到 0.236.0。新修法若碰 `lib/handoff.js`、`scripts/await.js`、`lib/profile.js`，要和 B 的分支對齊。
- A session（任務「TODO 全表盤點」@ build）正在改 `station-ui/` 與 `assets/station-v2/`；第 1 項的 Pane 若在 station-ui 有對應畫面，會撞到 A。
- 使用者偏好：fankeel 長期要長成完整的一套工具，判斷遇到「交給外部工具」時要提出來；gate 選項在 label 上標 `(Recommended)`；離開（away）時不問、排隊到收工清單。

## Paths to read

- `F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-17-two-live-sessions-cause.md`（上一份判決全文與 Summary）
- 六條 TODO：`docs/90-agent/todo/pane-26.md`、`agent-3.md`、`render-7.md`、`handback-1.md`、`entry-9.md`、`await-11.md`、`await-14.md`
- `hooks/pane-status.ts`、`scripts/await.js`、`lib/handoff.js`、`agents/fankeel-brain.md`、`scripts/render.js`、`lib/shots.js`、`.fankeel/render.json`、`hooks/gate.js`、`hooks/guard.js`、`hooks/dispatch-gate.js`、`scripts/judge.js`、`skills/fankeel-ask/SKILL.md`、`skills/fankeel-build/SKILL.md`
- B 分支上的版本：`git -C F:/ymlab/fankeel show claude/gracious-cohen-e90419:scripts/await.js` 等

## What counts as an answer

六項各一行判斷（a/b/c ＋ 理由 ＋ 要改的檔），第 3 項的設計題給明確答案；一個落地順序（任務切法、哪些要等 B 進 main、哪些會撞 A）。`pick:` 寫成一行，例如 `1a 2b 3b 4a 5c 6a；順序 …`。

## Answer shape

標準七欄，`ask human:` 只在真的需要使用者決定時才問（例如第 3 項兩個做法代價相當時），否則 `nothing`。`## 白話` 用繁體中文，600 字內。

## Answer

pick: 1b 2a 3a（兩處修正；render.js 不代開 server）4b 5a（已重現，條件收窄）6b；順序：B 的 0.236.0 先進 main → ① 第 1 項單獨一個任務 → ② 第 3 項單獨一個任務 → ③ 第 2＋4＋5 項合成一個任務 → ④ 第 6 項單獨一個任務（等 A 的 station-ui 收尾）
why: 1：`lib/agentends.js:17` 只留最新 200 筆結束紀錄，A 的 session 檔正好 200 筆，TODO 記的是 362 個 agent、171 done；病因是名單被擠掉，不是 agent 卡住，所以先修上限，再用 Pane 已在輪詢的修改時間補「沒動靜」。
  4：全擋會弄壞 fankeel 自己的四條流程（判官與 brain 的 `Workflow returned:`、gate 答案 `lib/stages.js:875`、commit relay `:789`），這份判決本身就是被叫醒後才交回的；只擋不是 brain／judge 的目標。
  5：我在 A 的 transcript 查到實例（`:4211` 開 await，`:4464` 印 timeout 並寫 `build-g28-failed.md`，agent 是已做完的 g12 brain）。reader「不重現」的結論只涵蓋 handback 晚於 mark 的情況，這條路它沒看到。
  3：腳本內部啟動的行程 classifier 看不到，等於用另一條路跑它拒絕過兩次的指令；上次卡 4 小時 25 分是因為交棒後才問，開工時先檢查就解掉了。
  2、6：`await.js:289` 已是 interim 通知時主控會跑到的那一行；ask 開輕量 entry 就不會被 controlled-stage guard 擋 commit。
would flip if: 第 3 項：使用者明說「宣告過的 server 就由 fankeel 自動開、不要問我」，則改成 render.js 依 render.json 啟動（先例 `lib/serve.js:133`），但啟動指令必須印在 preflight 輸出上。
  第 5 項：design 追出那次 30 分鐘逾時另有原因（例如 await 行上的「group 28」標籤對錯了 mark），則修法改跟那個原因走。
unread: 點名的路徑都有 reader 讀過。只讀了一部分的：`hooks/gate.js`（只讀 away 規則）、`lib/profile.js`（只 grep）。沒查的：B 的 worktree 目錄本身（改用 `git show` 讀分支）、兩個 mockup agent 的 transcript、那次 await 為甚麼沒有在 180 秒後以 `lost` 結束、classifier 對「主控明著下的啟動指令」實際會不會放行（沒有檔案能回答）。
delegated: `docs/90-agent/judgements/2026-11-17-two-live-sessions-cause.md`（sonnet）；`docs/90-agent/todo/pane-26.md`、`hooks/pane-status.ts`、`hooks/pane.ts`、`hooks/pane-agents.ts`、`hooks/agent-end.js`、`lib/agentends.js`、`lib/usage.js`、`lib/station.js`（opus）；`docs/90-agent/todo/agent-3.md`、`agents/fankeel-brain.md`、`scripts/await.js`、`hooks/hooks.json`、`.claude-plugin/plugin.json`、`lib/stages.js`、commit `576fac653`（sonnet）；`docs/90-agent/todo/render-7.md`、`scripts/render.js`、`lib/shots.js`、`lib/pageload.js`、`.fankeel/render.json`、`tests/fixtures/focus-station.js`、`lib/serve.js`、`hooks/inject.js`、`scripts/station.js`、commit `bd169f37b`（sonnet）；`skills/fankeel-build/SKILL.md`、`skills/fankeel-verify/SKILL.md`、`hooks/gate.js`、`lib/guard.js`、`docs/90-agent/reference/subagents.md`、`.fankeel/profile.json`（sonnet）；`docs/90-agent/todo/handback-1.md`、`hooks/relay-cap.js`、`hooks/brief.js`、`hooks/dispatch-gate.js`、`hooks/budget.js`、`lib/handoff.js`、`lib/children.js`（sonnet）；`docs/90-agent/todo/await-11.md`、`await-14.md`、`scripts/await.js` 與 `lib/handoff.js` 的 main 版和 B 分支版、`tests/await-handed-back.test.js`（opus，跑過 6/6）；`docs/90-agent/todo/entry-9.md`、`skills/fankeel-ask/SKILL.md`、`scripts/judge.js`、`hooks/guard.js`、`scripts/task.js`（sonnet）；B 分支與工作樹狀態的 git 指令（sonnet）；auto mode 官方文件三頁，寫在 `F:/ymlab/fankeel/.fankeel/build/task-20261117T044648/scratch/100-classifier-research.md`（researcher，sonnet）
checklist: 1 上一份判決對六項的歸因與 classifier 拒絕原文 — answered（第 6 項不在那份判決裡）
  2 Pane 191 的成因、Pane 多久跑一次、可重用的 helper、會不會撞 A — answered
  3 interim 規則現況、await.js 印甚麼、有沒有 hook 會在通知到時觸發 — answered（hook 是否觸發為推論，未實測）
  4 server 怎麼宣告、斷線時怎樣、fankeel 自己怎麼開站、被拒的 fixture 做甚麼 — answered
  5 build 開頭的 preflight 位置、away 排隊規則、對 classifier 拒絕的既有規則 — answered（沒有任何「被拒後怎麼辦」的規則）
  6 SendMessage 既有 hook、哪些流程會叫醒已 handback 的 agent — answered
  7 「做完後舊 await 喊逾時」能不能重現 — answered（reader 說否；我在 A 的 transcript 查到實例，結論改為能）
  8 面板何時出現、record 在哪拒絕、有沒有不受控的 entry 種類 — answered（沒有現成的）
  9 B 分支改了哪些檔、合併了沒、A 有甚麼未提交 — answered
  10 auto mode classifier 文件 — answered（子行程是否可見是推論，文件沒明說）
  cold read: 不適用（ask human 是 nothing）
ask human: nothing

## 白話

六項裡兩項照做、四項調整方向；先等 B 的版本進主線，再依「面板數字 → 測試站 → 等待與叫醒 → ask 面板」的順序做。
面板的 191 不是 agent 卡住，而是簽退簿只有 200 格：這次任務派了 362 個，早簽退的被擠出簿子，就被當成還在上班。所以先把簿子加大，再補一個「沒動靜」的標記。
測試站像請工人進門前先確認水電：開工時你還在，就先檢查連不連得上。要開站，由跟你對話的主 session 明著下指令，被擋就當場問你；不讓腳本在背後代開，因為那等於繞過剛拒絕過它的把關。
叫醒已交報告的 agent 不能全擋，判官和各站的 agent 本來就靠這樣收第二次回覆；只擋沒有回報管道的那幾種。
第 5 項查到實例：今天 05:02 有一個早就做完的 agent 被喊逾時，還多寫了一份失敗檔，要修。
ask 只開一張輕量的問答卡讓面板亮起來，不開整套任務，就不會再被擋 commit。

## Summary

### 逐項判斷

**第 1 項 Pane 191 running：b（先修病因，再加「沒動靜」）**
- 計數在 `hooks/pane-status.ts:551`，`end` 來自 `.fankeel/build/agents-<session>.json`，由 `hooks/agent-end.js` 在 SubagentStop 寫入、SubagentStart 清掉。
- `lib/agentends.js:17` 是 `const KEEP = 200`，`:32` 只留最新 200 筆。我實地數過：三個 session 檔正好 200 筆，其中 `agents-1f5af144-…json` 就是 A 的 session。
- `docs/90-agent/todo/pane-26.md:8` 記的是「Agents 362 · 191 running · 171 done」。362 個只能留 200 筆，至少 162 個已結束的會變回 running；其餘約 29 個才是真的沒記到結束。
- controller 的提議（讀 transcript 尾找 handback）不碰這個病因，而且貴：Pane 每 250 毫秒跑一次（`hooks/pane.ts:27`），沒快取的話是 N 個 256 KB。
- 改法：
  - 拿掉或大幅放寬 200 的上限（例如改成依時間淘汰）。
  - `end === null` 的 agent，自己和所有子孫的 transcript 都超過門檻沒動，才標「沒動靜」，不算 running。Pane 已經有每個檔的修改時間（`hooks/pane.ts:465`）。要看整棵子樹，否則在等前景子 agent 的上層會被誤標。
  - 門檻不要用 10 分鐘：一個 Bash 最長就跑 10 分鐘。沿用現成的 11 分鐘（`lib/handoff.js:879`）或 station 的 20 分鐘（`lib/usage.js:229`），不要再造第三個數字。
- 檔案：`lib/agentends.js`、`hooks/pane-agents.ts`、`hooks/pane.ts`、`hooks/pane-status.ts`、`tests/pane-status.test.js`、`tests/pane-agents.test.js`（補「超過 200 筆」和「過期 end-null」兩條測試）。
- 不撞 A：station 的數字走 `lib/station.js:384` → `lib/usage.js:278`，是另一套；A 未提交的檔都不在 `hooks/`、`lib/`。不撞 B。

**第 2 項 interim 通知：a（採用，落點定在既有的那一行）**
- 沒有任何規則說 interim 通知不是報告。最接近的是 `lib/stages.js:824` 的 AWAIT_RULE：收到「沒帶路徑的完成通知」就跑 await。
- 這時 await 會回 `scripts/await.js:289` 的 `already awaiting <id> …`。名單就加在這一行，不需要新規則文字；`lib/stages.js:822` 也寫明 controlled block 離 2400 字上限只剩幾十字。
- 資料現成：`registry.inflights`（所有 mark）、`lib/children.js` 的 `outstanding()`（某 agent 還在外面的子 agent）、`agentFiles` 的修改時間。目前 await 只看一個 mark，名單要自己繞全部。
- B 的 `busy`（`576fac653`）只在 1800 秒硬逾時才印一個「last move」秒數，不列名單，不能取代這項。
- 檔案：`scripts/await.js`、`lib/handoff.js`、`lib/children.js`、`tests/await-*.test.js`。要等 B 進 main。

**第 3 項 測試站：a，兩處修正；設計題答案是「fankeel 只檢查並提早問，render.js 不代開」**
- 現況：
  - `.fankeel/render.json` 沒有 server 欄位；60 個 URL 分在四個 port（28888 有 23 個、28889 有 8 個、28890 有 27 個、28891 有 2 個）。
  - `lib/shots.js:50` 的 `parseTargets` 不檢查未知欄位。
  - 唯一的連線檢查是 `scripts/render.js:475-476`，每格等 60 秒，而且在瀏覽器開了之後。
  - build skill 開頭沒有 preflight；唯一的早期提問點是 `skills/fankeel-build/SKILL.md:184`。
- 修正一：欄位用清單（每個 origin 一筆，各帶 `start`），不是單一 `{start, port}`。
- 修正二：preflight 是 render.js 一個只檢查的子指令，放在 build Setup（neighbours 之後），印出哪個 origin 連不上和它宣告的啟動指令。
- 誰啟動：主控用自己的背景 Bash 明著跑宣告的指令。被擋就在同一個提問點當場問使用者，並印出使用者可以自己加的那條窄 allow 規則。fankeel 不寫 settings。
- 理由：
  - 官方文件說 classifier 只看 tool call 和使用者訊息。腳本內部再啟動的行程看不看得到，文件沒明說，researcher 推論是看不到。
  - 文件也說被擋時要把界線當真、另找更安全的做法；窄 allow 規則在 classifier 之前就生效；使用者在訊息裡點名該動作也會放行。這兩條才是正路。
  - fankeel 自己的參考頁已有同一立場：`docs/90-agent/reference/subagents.md:877` 寫補救是使用者同意的 allow 規則，agent 不寫 settings 檔。
  - 若 render.js 依 render.json 的字串啟動，任何改得到那個檔的 agent 就多了一條 classifier 看不到的執行管道。
  - 上次真正的代價是時機：23:54Z 被拒，交棒後 04:10Z 想問被排進收工清單，04:18Z 才獲准（判決 `:157-160`）。
- 和「長成完整一套」的方向不衝突：宣告、檢查、啟動、提問都在 fankeel 的流程裡，沒有交給外部工具，只是啟動那一步留在把關看得到的地方。
- 先例說明：fankeel 自己的 station 是由 hook 背景啟動的（`lib/serve.js:133`、`hooks/inject.js:188`），但那是使用者安裝的外掛本身，有開關，也沒被拒過。
- 檔案：`scripts/render.js`、`lib/shots.js`、`lib/pageload.js`（重用 `pollUp`）、`.fankeel/render.json`、`skills/fankeel-build/SKILL.md`、`skills/fankeel-verify/SKILL.md`、`agents/fankeel-render-reviewer.md`、`docs/90-agent/reference/subagents.md`。
- 不要動 `tests/fixtures/focus-station.js`：A 有未提交的修改。B 的 `bd169f37b` 改的是 `scripts/task.js`，沒有加連線檢查。

**第 4 項 叫醒已 handback 的 agent：b（不全擋，只擋沒有回報管道的型別）**
- 既有 hook：`.claude-plugin/plugin.json:204` 已有 SendMessage 的 PreToolUse matcher，跑 `hooks/relay-cap.js`（只量長度）。
- 會被全擋弄壞的流程，目標都已經 handback 過：
  - 判官的 `Workflow returned:`（`skills/fankeel-ask/SKILL.md:90`，答案由 `scripts/judge.js:64` 從 transcript 讀）。
  - brain 的 `Workflow returned:`（`skills/fankeel-build/SKILL.md:333`）。
  - gate 答案（`lib/stages.js:875`）。
  - commit relay（`lib/stages.js:789`）。
- 丟報告的是另一類：兩個 mockup agent 沒有檔案管道（判決 `:109`），成果只在磁碟上。
- 改法：在同一個 matcher 下加檢查。目標 transcript 有 handback（`lib/handoff.js:1057` 的 `handedBack`，可重用），且型別不是 brain 或 judge，才擋；訊息請主控改派新 agent，並附上舊 agent 的 transcript 與產出路徑。解析不出目標（`to` 是名字而不是 id）就放行。
- `docs/90-agent/todo/handback-1.md` 的完成條件接受「拒絕或改道」，但寫的是「await.js 或 stage rules」，落地時要把那句改成 hook。
- 檔案：`hooks/relay-cap.js` 或旁邊新增一個 hook、`.claude-plugin/plugin.json`、`lib/children.js`（spawn 紀錄查型別）、測試。

**第 5 項 舊 await 喊逾時：a（查證完成，重現了；安靜結束的條件要收窄）**
- reader 的結論：agent 在 mark 之後呼叫 SubagentHandback，await 約 5 秒內以 `returned` 結束（`lib/handoff.js:1104`），`tests/await-handed-back.test.js:83` 鎖住，跑過 6/6。
- 這個結論漏了一條路。我在 A 的主 transcript 查到：
  - `:4181`（04:32:11Z）await 印 `commit …build-g12-…-commit.md`，g12 brain `a93390c247a0ef130` 已交回。
  - `:4210` 主控 SendMessage 轉 commit 結果；`:4211` 開 `await.js --since <那個 commit 檔>`。
  - `:4464`（05:02:37Z）輸出是 `group 28, agent a93390c247a0ef130: timeout — nothing moved in 30 minutes: run await again. Failure handoff: …/build-g28-failed.md`。
  - `F:/ymlab/fankeel/.fankeel/build/task-20261116T163417/build-g28-failed.md` 寫著 `mode: timeout`、`agent: a93390c247a0ef130`。
  - 主控在 `:4467` 自己也說「那一組其實已經交回最後報告」。
- 成因（推論）：被叫醒後的回覆不是新的 handback，也沒有更新的報告或 commit 檔，`returned` 的條件就永遠不成立。brain 的最後一次 commit relay 都可能走到這裡。B 的 `busy` 幫不上，因為那段時間沒有任何檔在動。
- 修法：不能寫成「曾 handback 就安靜結束」，因為收到 gate 答案的 brain 也曾 handback，卻還在做事。條件應是三者同時成立才以 `returned` 類結束、不寫 failed 檔：handback 早於 mark、mark 之後又停下（`readEnds` 已在 `scripts/await.js:118` 讀到）、沒有未完的 tool／背景 shell／子 agent。
- 沒追的：輸出的「group 28」和檔名 g28 為甚麼對不上 g12；為甚麼沒有先以 `lost` 結束。
- 檔案：`scripts/await.js`、`lib/handoff.js`、`tests/await-handed-back.test.js`。要等 B。

**第 6 項 /fankeel-ask 面板：b（開輕量 ask entry，不開完整任務）**
- 現況：
  - `hooks/pane.ts:742` 沒有 active entry 就回空白面板。
  - `scripts/judge.js:210` 沒有 active entry 就拒收；它只需要 `task`、`stage`、`project`，前兩個可為空。
  - `lib/stages.js:507` 的 CLASSES 只有 spike、bounded、architectural。本 repo 的 profile 把 survey、plan、build、verify、audit 設為受控，所以開任何現成類別都會在某站被 `hooks/guard.js:220` 擋 commit。controller 這次就是這樣。
- TODO 的完成條件（`docs/90-agent/todo/entry-9.md`）要求「派出判官後」面板就展開，所以等到 record 才開太晚。
- 改法：
  - /fankeel-ask 第一步，在沒有 active entry 時開一個只有 `ask` 一站的 entry。`fanout.js` 和 brief 目錄已經在用 `ask` 這個站名。
  - 已有任務時不動作。
  - 之後這個 session 開正式任務時，由任務接手這個 entry。
- 檔案：`scripts/judge.js`（或 `scripts/task.js`，B 改過，要等 B）、`lib/stages.js`、`hooks/pane.ts`、`hooks/pane-status.ts`、`skills/fankeel-ask/SKILL.md`（`:37` 那列要改）、`tests/judge.test.js`、`tests/pane-status.test.js`。
- station 清單若要顯示這種 entry，會碰 station-ui，那部分等 A。

### 落地順序

| 順序 | 任務 | 等 B | 撞 A | 版本 |
|---|---|---|---|---|
| 0 | B 的 `claude/gracious-cohen-e90419` 進 main（0.236.0，6 個 commit，尚未合併） | — | — | — |
| ① | 第 1 項 Pane 計數 | 程式不用等，現在可在 worktree 做；bump 等 B | 否 | patch |
| ② | 第 3 項 render preflight | 只有 SKILL.md 的版本行 | 只要不碰 fixture 就否 | minor |
| ③ | 第 2＋4＋5 項（誰還在外面、誰已交報告） | 要：`scripts/await.js`、`lib/handoff.js` 與 `576fac653` 重疊 | 否 | minor |
| ④ | 第 6 項 ask entry | 若動 `scripts/task.js` 要 | station 清單顯示那部分會 | minor |

- ③ 三項合成一個任務，因為它們共用同一個判斷（某 agent 相對於 mark 的狀態：何時 handback、何時停下、最後寫入、還有誰在外面）和同一批測試檔。
- ② 和 ③ 檔案不重疊，B 進 main 後可以並行，版本號依序 bump。
- 在 B 進 main 之前，任何一項先 bump 都會和 B 的版本行（約 17 個 SKILL.md、`package.json`、`plugin.json`）衝突。

### 抽查

每個 reader 我各開了一處它引用的行，都相符：判決 `:108-109`、`:157-161`；`lib/agentends.js:17`；`hooks/pane-status.ts:551`；`lib/stages.js:824`；`scripts/await.js:289`；`scripts/render.js:475-476`；`lib/guard.js:1079-1091`；`.claude-plugin/plugin.json:204`；`lib/handoff.js:1104`；`scripts/judge.js:209-210`；`hooks/pane.ts:742`；`lib/stages.js:507`、`:875`；`lib/usage.js:229`；B 分支的 6 個 commit 與未合併狀態；research 檔的來源表與缺口段。

唯一不符的是第 5 項：reader 的「main 上不重現」被 A 的 transcript 實例推翻，見上。

### 其他要讓 controller 知道的

- 派 reader 的 heredoc 整包約 2.7 萬字，在 Git Bash 下以 `unexpected EOF` 失敗。我改成把十個項目各寫成一個檔放在 `F:/ymlab/fankeel/.fankeel/build/task-20261117T044648/scratch/100-items-01.json` 到 `-10.json`，再接給 `fanout.js write`。這些暫存檔還在。
- 已寫進 `F:/ymlab/fankeel/.fankeel/build/task-20261117T044648/context.md` 七條事實（200 筆上限、`already awaiting` 落點、SendMessage 既有 matcher 與四條流程、`returned` 的涵蓋範圍、render 的連線檢查現況、ask 的 entry 現況、第 5 項的實例）。
- 這份報告是我被 `Workflow returned:` 叫醒後的第二次 handback，正是第 4 項說的情況；`judge.js record --transcript` 會從 transcript 取最後一次 handback 的內容。
