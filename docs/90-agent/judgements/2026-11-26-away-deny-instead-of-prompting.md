---
judged: 2026-11-26T17:50:45.696Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: fa24b020-292b-4f21-bb92-111eca26a5e4
stage: ask
human: no
---

# 離開時，會跳權限詢問的工具呼叫要不要改成「直接拒絕、這一輪繼續」

## Question

# 離開時，會跳權限詢問的工具呼叫要不要改成「直接拒絕、這一輪繼續」

## Question

使用者離開（`task.js away`，或 plan／design gate 的交棒）時，一個會跳權限詢問的工具呼叫現在會卡在詢問，或被 `hooks/gate.js` 與 `lib/guard.js` 擋下、排進收工清單。Claude Code 2.1.319 加了 `permissions.denyInsteadOfPrompting`：會等權限詢問的呼叫直接被拒，這一輪繼續做（terminal session、subagent、teammate 都適用）。這是一個靜態設定。fankeel 要不要用它，要的話怎麼做到「只在人離開時生效、人回來就還原」？

使用者把這條交給判官決定（2026-11-27，原話「讓 判官決定嗎」）。

## Options

- A：不用。現有的 gate.away、guard 的排隊與收工清單已經涵蓋，寫進 away-stops.md 說明為什麼不用。
- B：用。`task.js away`／交棒時寫進 `.claude/settings.local.json`（或另一個只在 away 期間存在的設定來源），人回來（`spokeAt`、`task.js down`、新任務）時還原；附開啟與還原兩步的測試。
- C：用，但不改設定檔，改用啟動參數（例如 `--settings`），只對 away 期間另開的 session 或 subagent 生效。
- 其他做法也可以，要說明。

## Background

- TODO 內文：docs/90-agent/todo/away-15.md（完成條件：決定寫進 docs/90-agent/reference/away-stops.md；若做，tests 涵蓋開啟與還原兩步，且人在場時不生效）。
- 來源判決：docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md:118（changelog :1835 已抽查）。判決的邊界（TODO 內文列出的行號）不重開。
- 相關條目：away-5（auto mode 硬停沒實測紀錄）、away-14（離開時 MCP 伺服器詢問沒人接）。
- 這台機器的 Claude Code 主要在 Desktop（Code tab）上用，也有 terminal；判決表寫的適用範圍是「terminal sessions, subagents and teammates」——Desktop 主 session 是否適用，要查清楚，不要猜。
- 人在場時絕不能生效：拒絕一個使用者本來會點同意的呼叫，就是把使用者鎖在外面。

## Paths to read

- docs/90-agent/todo/away-15.md
- docs/90-agent/reference/away-stops.md
- docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md（:118 那列及表頭）
- hooks/gate.js（gate.away 一帶，:445 附近；awayInForce、spokeSinceHandover）
- lib/guard.js（awayInForce）
- lib/context.js:199
- scripts/task.js 的 `away` 指令
- docs/90-agent/todo/away-5.md、docs/90-agent/todo/away-14.md

## What counts as an answer

一個 `pick:`（A、B、C 或另一個具名做法）。如果選要做：說出設定寫在哪裡、由誰開、由誰還原、人在場時怎麼保證不生效，以及 Desktop 主 session 適不適用（查得到就給出處，查不到就說查不到）。如果選不做：說清楚現有機制哪一段已經涵蓋，寫進 away-stops.md 的那一句要怎麼寫。

## Answer shape

照 fankeel-judge 的七個欄位，`ask human:` 放最後；接著 `## 白話`（600 字以內）、`## Summary`。

## Answer

pick: 其他（D）— 不開 `permissions.denyInsteadOfPrompting`；改註冊一支 PermissionRequest hook，只在本 session 離開生效時回 deny（不 interrupt）、附理由並排進收工清單，人一開口就不出聲
why: 這個設定綁不到「一個離開中的 session」：文件寫範圍是 user、managed 或 `--settings`，「A repository can't set it for you」；B 點名的 settings.local.json 不在範圍內，改寫使用者層則整台機器每個 session 一起生效，而離開是每個 session 各自的紀錄，人在場的鄰居 session 會被拒。
  設定開著時 Claude Code 會拿掉 AskUserQuestion，交棒後「自動走 Recommended」正是靠這個工具作答（away-stops.md:30-31），開了反而拆掉現有的離開流程。
  C 只碰得到 fankeel 自己啟動的 session，那些全是 `-p`，本來就沒人可問、已經是拒絕；Desktop 主 session 與它的子 agent 不是 fankeel 啟動的。
  A 的前提不成立：沒有任何 fankeel hook 接得到 Claude Code 自己要跳的詢問（hooks/guard.js:289 只在硬停命中時輸出；plugin.json 沒有 PermissionRequest），away-stops.md 也沒列這種停點。
  抽查：away-15.md 與 away-13.md 的行號 reader 各偏一到三行、內文相符；reader 把 away-13 當成未結，實際 state: done（away-13.md:5），那次 3.25 小時的卡住是照 fankeel 硬停在問修掉的，不是 Claude Code 詢問的實證。
would flip if: 實測發現 PermissionRequest hook 在 Desktop 的主 session 或子 agent 不觸發，或 deny 會結束這一輪 → A（缺口寫進 away-stops.md 的「未解」，設定仍不採用）。
  Claude Code 之後讓這個設定能按 session 即時開關、而且不拿掉 AskUserQuestion → 重看 B。
unread: 判決 2026-11-26-cc-2-1-317-332.md 的表頭列（reader 只找到 :1-12 與 :118）；判決的邊界行照 brief 不重開；網頁原文我沒有自己開（researcher 開了 13 頁、4 頁沒開，Desktop 頁只讀 100k/231k 字、permissions 頁只讀前言），我只核對了它寫下的研究檔；preanswerHit 與 commitVerdict 的內部沒人讀；使用者層 autoMode 的內容與各 worktree 有沒有自己的 settings.local.json 沒查。
delegated: docs/90-agent/todo/away-15.md、away-5.md、away-14.md、docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md、C:/Users/user/.claude/cache/changelog.md:1820-1850（sonnet）；hooks/gate.js、hooks/guard.js、lib/guard.js、lib/context.js:180-220、.claude-plugin/plugin.json、lib/registry.js（opus）；scripts/task.js、lib/registry.js、hooks/inject.js、hooks/resume.js、lib/stop.js（sonnet）；docs/90-agent/reference/away-stops.md（sonnet）；hooks/hooks.json、hooks/mod.ts、scripts/render.js、scripts/eval.js、scripts/drive.js、lib/bench.js、lib/drift.js、docs/90-agent/reference/subagents.md（sonnet）；.claude/settings.local.json、C:/Users/user/.claude/settings.json（只報指定的鍵）、.fankeel/profile.json、.gitignore、`claude --version`（sonnet）；docs/90-agent/judgements/2026-11-20-neighbour-build-slow.md、docs/90-agent/todo/away-13.md、docs/03-decisions/2026-11-06-away-queue.md、docs/90-agent/records/2026-11.md、tests/*away*（sonnet）；官方文件與 changelog 13 頁 → .fankeel/build/task-20261126T172956/scratch/research-deny.md（researcher，opus）
checklist: 1 away-15 完成條件與邊界 — answered；2 判決 :118 與 changelog :1835 原句 — answered（表頭列沒找到）；3 away-5、away-14 是否重疊 — answered（不重疊）；4 gate.js／guard.js／context.js:199 現在接不接得到 Claude Code 自己的詢問 — answered（接不到）；5 task.js away 寫什麼、誰清、是 session 還是 checkout — answered（每個 session 一份）；6 away-stops.md 現況與落點 — answered；7 有沒有 PermissionRequest hook、有沒有寫設定檔的前例 — answered（都沒有）；8 版本、預設權限模式、settings.local.json 是否共用 — answered（2.1.332；defaultMode 沒設；共用且被 git 忽略）；9 有沒有實際卡在 Claude Code 詢問的紀錄、現有 away 測試 — answered（沒有查實的紀錄）；10 設定的文件語意、Desktop、熱重載、PermissionRequest、--settings — answered（Desktop 上 hook 會不會觸發只有使用者回報，not answered by 官方文件）；cold read: 不適用（ask human: nothing，沒有題目可讀）
ask human: nothing

## 白話

不開那個新設定；改由 fankeel 自己加一個小關卡：只有「這個 session 被標成離開」時，把會跳出來等人按的權限詢問直接回絕、讓它繼續做別的，並記進收工清單。
那個設定像整棟樓的總開關：一開，這台電腦上每個 session 都不再問你，包括你正坐在前面用的那一個；可是「離開」是每個 session 各自的事。
它開著時，連「向你提問」的工具也會被拿掉，交棒後自動選推薦選項那一套就不能用了。
新做法像每間房各自的門鈴：你不在的那間自動回「現在沒人，先做別的」，你在的那間照常響；你一開口，那間就恢復照常問，沒有「還原」這一步，也就不會忘了還原把你鎖在外面。
還沒驗證的一點：這個關卡在 Desktop 上會不會觸發，官方文件沒明講，只有一則使用者回報說會；動工先實測，測不過就只在文件記下這個缺口。
另外查到：之前卡 3 小時多那次已在 11-21 修掉，是照「fankeel 自己的硬停在問」處理的；Claude Code 自己的詢問卡住離開中的 session，目前沒有查實的紀錄，這次是先把洞補起來。

## Summary

### 題目與結論

題目是 away-15：Claude Code 2.1.319 的 `permissions.denyInsteadOfPrompting` 要不要用，要的話怎麼只在人離開時生效。結論是「設定本身不用，效果用 hook 做」。A、B、C 三個選項各有一個站不住的地方，下面逐一說明，最後是 D 的做法、要寫進 away-stops.md 的句子、測試，以及沒驗證的部分。

### 各 reader 查到什麼

**TODO、判決、changelog（sonnet）**
- 完成條件原文：「決定寫進 away-stops.md；若做，tests 涵蓋開啟與還原兩步，且不在人在場時生效。」實際在 `docs/90-agent/todo/away-15.md:10`（reader 報 :11，偏一行）。
- 判決列 `docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md:118`：「評估：離開時用『拒絕後繼續』代替卡在詢問」，並註明「它是靜態設定，怎麼只在離開時生效要設計。away-stops.md 沒讀」。
- changelog `C:/Users/user/.claude/cache/changelog.md:1835`（`## 2.1.319` 在 :1829）只列 terminal sessions、subagents、teammates，沒提 Desktop。
- away-5（auto mode 硬停沒實測）與 away-14（MCP 伺服器詢問沒人接）都是 watch，和權限詢問不是同一件事。

**gate／guard（opus）**
- 離開是否生效：`lib/guard.js:1150-1153` 的 `awayInForce(data)`，要有預答，再加 `leavingAt` 或非空的 `handoverAt`。
- 離開中被拒並排隊的只有 fankeel 自己的停點：AskUserQuestion（`hooks/gate.js:408`）、shell 硬停 push／delete／merge／launch／rules（`hooks/guard.js:287` `const decision = away ? 'deny' : 'ask';`）、claim（`lib/guard.js:1159-1169`）。
- 決定性的一點：`hooks/guard.js:289` `if (!emitted && stop)` 只在硬停命中時才輸出；沒命中就什麼都不寫，交回 Claude Code 自己的權限流程。`.claude-plugin/plugin.json` 的 PreToolUse matcher 是 AskUserQuestion、Edit|Write|NotebookEdit、Bash|PowerShell、Agent|Task、SendMessage、wrap_up（:138–:224），沒有 WebFetch、沒有一般 MCP 工具，也沒有 PermissionRequest。allow 清單外的 Bash、WebFetch、MCP 工具在離開中仍會跳詢問。
- `lib/context.js:199` 是 `awayLine`，只是「離開超過一小時先 /compact」的提示，和權限無關。

**task.js away（sonnet）**
- `scripts/task.js:2363` cmdAway → `lib/registry.js:928` `leave`，在 session 紀錄寫 `leavingAt` 與 `preanswer`。
- 清除：使用者下一次開口 `hooks/inject.js:411` `registry.clearAway`（刪 `leavingAt`），`:419` 寫 `spokeAt`；`task.js down`（`scripts/task.js:1769`）與新任務（`scripts/task.js:1394`）連 `handoverAt`、`preanswer` 一起刪。
- `handoverAt` 不會被開口清掉（`lib/registry.js:938-940`）。
- 狀態是每個 session 一份；整條路徑不碰任何 Claude 設定檔或啟動參數。

**away-stops.md（sonnet）**
- 51 行，盤點表 :13–:37，「未解」在 :45。全頁沒有 Claude Code 自己的權限詢問、auto mode、MCP 詢問這幾種停點。

**hook 與設定檔前例（sonnet）**
- 沒有 PermissionRequest、permission_prompt、Elicitation 的註冊；`denyInsteadOfPrompting`、`dontAsk` 在程式與參考頁零命中。
- fankeel 的程式只讀設定檔，沒有任何一支會寫。`docs/90-agent/reference/subagents.md:914-915` 明寫「No stage agent and no implementer is to write any settings file」。
- fankeel 自己啟動的 claude 全是 `-p`：`scripts/drive.js:90`（`--permission-mode acceptEdits --allowedTools …`）、`scripts/eval.js:176-178`、`lib/bench.js:150`。

**這台機器（sonnet）**
- `claude --version` 是 2.1.332。
- `permissions.defaultMode` 在每個檔都沒設；專案的 `.claude/settings.local.json` 有 47 條 allow；使用者層有 `autoMode` 鍵（內容沒讀）。
- `.claude/settings.local.json` 被 git 忽略（`.gitignore:6`），根 checkout 只有一份，所有在這個 checkout 的 session 共用。`git worktree list` 有 16 個 worktree。

**紀錄與測試（sonnet）**
- `docs/90-agent/judgements/2026-11-20-neighbour-build-slow.md:74`：「三個 Bash 呼叫停在權限詢問 75、78、42 分鐘（使用者 Away）」。
- tests 有 17 支 away 相關測試，沒有一支寫入再還原真正的 Claude 設定檔。
- 沒有任何先前判決談過 dontAsk 或離開時改使用者設定。

**網路（researcher，opus；研究檔 `F:/ymlab/fankeel/.fankeel/build/task-20261126T172956/scratch/research-deny.md`）**
- 設定的範圍（:34）：「**Scope**: `User or managed`, and `--settings`. A repository can't set it for you.」
- `false` 等同沒設（:35）。
- 適用面（:36）：「The key applies in `-p` runs, interactive terminal sessions, the VS Code extension, local sessions in the Desktop app, subagents, and agent teams.」
- 開著時（:38）：「Claude Code leaves out `AskUserQuestion`, `EnterPlanMode`, and `ExitPlanMode`」。
- 設定檔修改會即時套用，包含 `permissions`（:44）；但沒有任何一頁明說「這個鍵」中途切換會生效（:68、:81）。
- PermissionRequest hook（:51、:53）：在 Claude Code 要問權限前執行，可回 `behavior: deny` 加 `message`；`interrupt: true` 才會停下 Claude。和宿主（Desktop、VS Code 的同意卡）並行，「whichever decides first applies」。
- 出處網址：https://code.claude.com/docs/en/settings-reference#permissions-denyinsteadofprompting 與 https://code.claude.com/docs/en/hooks#permissionrequest

### 抽查結果

- `away-15.md`：內文逐字相符，行號 reader 全部多報一行（完成條件在 :10、邊界在 :11、補記在 :13）。
- `hooks/guard.js:287`、`:289`、`lib/guard.js:1150-1152`、`hooks/inject.js:411`、`:419`、`away-stops.md:15-47`、`subagents.md:909-915`、`.gitignore:6`、`neighbour-build-slow.md:74`：都和 reader 說的一致。
- `away-13.md`：reader 引 :30 說「哪一層發的沒查出來」，那句實際在 :27；更重要的是 reader 把它當成未結，實際 `away-13.md:5` 是 `state: done`（2026-11-21，sha 19a34bb82）。`hooks/guard.js:113-121` 的註解把那三次 42–78 分鐘的卡住歸因於「使用者開口清掉 leavingAt 之後，子 agent 的硬停又開始問」，已用 `childAway`（`hooks/guard.js:122-128`）修掉。所以那 3.25 小時不能當成「Claude Code 自己的詢問卡住離開中 session」的證據；其中 `cp … .bak` 那一次是不是 Claude Code 的詢問，沒有查實。
- hooks/hooks.json 只有 `{"modules":["mod.ts"]}`，傳統 hook 的註冊在 `.claude-plugin/plugin.json`；我 grep 過，那裡確實沒有 PermissionRequest。
- 研究檔：:34、:36、:38、:44、:51、:74 的內容和 researcher 回報的一致。網頁本身我沒開，以上引文是 researcher 的記錄。

### 為什麼不是 A、B、C

**A（不用，說現有機制已涵蓋）**：現有機制只涵蓋 fankeel 自己的停點。Claude Code 自己要跳的詢問沒有任何 hook 接，away-stops.md 也沒列。這個洞目前沒有查實的發生紀錄，但一發生就是以小時計，而且現在連「發生過幾次」都量不到。

**B（離開時寫設定檔、回來還原）**有三個問題：
1. brief 點名的 `.claude/settings.local.json` 不在文件列的範圍（user、managed、`--settings`）。「local 這一層不算」是我從範圍列推的，文件沒有逐字寫 local 無效。
2. 改寫 `C:/Users/user/.claude/settings.json` 的話，整台機器每個專案、每個 session 都生效。離開是每個 session 各自的紀錄，這裡又常態並行（16 個 worktree），人在場的那個 session 會被一起拒絕，直接違反 brief 的硬條件。
3. 設定開著時 AskUserQuestion 會被拿掉。交棒後的 gate 是靠模型呼叫 AskUserQuestion、由 `hooks/gate.js:455` 代答 Recommended（away-stops.md:30-31 記了 13 與 4 次），拿掉就沒得代答。
另外還原要靠「刪掉鍵」，session 當掉或 hook 沒跑到就會把人鎖在外面；fankeel 至今沒有任何寫設定檔的程式，還原步驟也沒有前例。

**C（`--settings` 啟動參數）**：只對 fankeel 自己啟動的 session 有效，而那些全是 `-p`。文件說 `-p` 沒有宿主時，會跳詢問的呼叫本來就被拒。真正會卡的是 Desktop 主 session 與它的子 agent，啟動參數碰不到。

### D 的做法（brief 要求回答的幾項）

- **設定寫在哪裡**：不寫任何設定檔。在 `F:/ymlab/fankeel/.claude-plugin/plugin.json` 的 hooks 加一個 `PermissionRequest` 事件，指到一支新 hook。
- **由誰開**：沒有新的開關。`task.js away`（寫 `leavingAt` 與預答）或 gate 的交棒（`lib/registry.js:944`，寫 `handoverAt` 與預答）已經把狀態寫在 session 紀錄裡，hook 每次被叫到時用 `awayInForce` 讀它。
- **由誰還原**：沒有還原步驟。使用者一開口，`hooks/inject.js:411` 清掉 `leavingAt`、`:419` 記 `spokeAt`；`task.js down` 與新任務清掉其餘欄位。狀態沒了，hook 就不輸出，Claude Code 照常跳詢問。
- **人在場時怎麼保證不生效**：
  1. 主線只在「`awayInForce` 為真，而且使用者自離開記號之後沒再開口」時回 deny。交棒那條路的 `handoverAt` 不會被開口清掉，所以 hook 要另外比 `spokeAt > handoverAt`（`hooks/gate.js:297-299` 已有這個比較），成立就不出聲。這比硬停的規則嚴：硬停在交棒後即使人開口仍排隊，權限詢問則是人一開口就還給人按。
  2. 預設輸出是空的；讀紀錄出錯也輸出空的，寧可照常跳詢問。
  3. 讀的是這個 session 自己的紀錄，鄰居 session 不受影響。
  4. 子 agent 沿用 `childAway`（`hooks/guard.js:122-128`）的讀法，和硬停一致。這是唯一一處「人已開口」與「回 deny」可能同時成立的地方，理由和 away-13 相同：開口的人在主線，看不到背景子 agent 的詢問視窗；它到 `task.js down` 或新任務為止。這一點是我替設計定的預設，設計階段若認為要更嚴（子 agent 也看 spokeAt），pick 不變。
- **deny 的形狀**：`{"hookSpecificOutput":{"hookEventName":"PermissionRequest","decision":{"behavior":"deny","message":"…","interrupt":false}}}`（研究檔 :74）。訊息沿用排隊的句型（`lib/guard.js:1131-1133`，「did not run … Skip this step, carry on」）；照 `hooks/guard.js:291-297` 的作法寫一列攔截日誌並以 `queued: true` 記進收工清單，這樣回來時看得到被拒了什麼，日誌也第一次量得到這種停點的次數。
- **Desktop 主 session 適不適用**：
  - 設定本身：查得到，適用。settings-reference 寫「local sessions in the Desktop app」，比判決引用的 changelog 那句寬（出處如上，我讀的是研究檔 :36）。
  - 改用的 hook：官方只說 hook 和宿主並行、先決定的算數（研究檔 :51），沒有一頁點名 Desktop；直接證據只有 GitHub issue #99887 的一則使用者回報（2.1.319，Desktop Code tab，子 agent 的詢問觸發了 PermissionRequest hook，`interrupt:false` 的 deny 讓子 agent 收到訊息繼續），沒有維護者回覆。這一項算查不到正式說法，要實測。

### 要寫進 away-stops.md 的句子

盤點表在 :37 之後加一列：

`| cc | Claude Code 自己的權限詢問（allow 清單外的呼叫） | — | — | 2026-11-27 判決（away-15）：交棒/away 中由 PermissionRequest hook 回 deny（不 interrupt）、附理由並排進收工清單；人在場或人已開口時 hook 不出聲，照常跳詢問。不採用 permissions.denyInsteadOfPrompting（CC 2.1.319）：它只能設在使用者層、managed 或 --settings，一開整台機器每個 session 都生效，而且會拿掉 AskUserQuestion，交棒的自動作答就沒了 |`

「未解」（:45）加一行，實測通過後刪掉：

`- PermissionRequest hook 在 Desktop 主 session 與子 agent 會不會觸發，官方文件沒明講，只有 issue #99887 的使用者回報；以攔截日誌第一次真的離開後的列數為準。`

### 測試（對應 TODO 的完成條件）

- 開啟：`task.js away` 之後，hook 的輸出是 deny，沒有 `interrupt: true`，並留下排隊紀錄與攔截列。
- 還原：經過一次使用者輸入（`leavingAt` 被清、`spokeAt` 被寫）後，主線的同一個呼叫輸出為空；`task.js down` 之後，子 agent 的呼叫輸出也為空。
- 人在場：從沒離開過的 session 輸出為空；交棒後開過口的主線輸出為空。
- 一次真跑：用 `scripts/eval.js` 的 `claude -p` 跑一個 allow 清單外的呼叫，確認 deny 的訊息到了模型、這一輪繼續。
- Desktop：第一次真的離開後看攔截日誌有沒有這支 hook 的列；沒有就照「would flip if」退回 A。

### 相關條目

- away-14（MCP 伺服器詢問）不被這支 hook 涵蓋。研究檔 :74 提到那個設定會取消 elicitation 而 hook 不會；away-14 維持 watch，走自己的 Elicitation hook 路線。
- away-5（auto mode 硬停）不受影響。auto mode 到拒絕上限後會退回詢問（issue #108277），那種詢問這支 hook 也會接到。

### 沒驗證的部分

- 網頁原文我沒有自己開；researcher 有 4 頁沒開、兩頁只讀了一部分。
- PermissionRequest hook 在 Desktop 主 session 是否觸發、不帶 interrupt 的 deny 是否讓這一輪繼續：官方文件沒有逐字說，只有一則使用者回報。
- 這個鍵中途切換是否即時生效：文件只說 `permissions` 類的修改會重載，沒點名這個鍵。這只影響 B，不影響 D。
- Desktop 上這台機器實際用哪個權限模式：設定檔裡查不到（`defaultMode` 沒設），所以離開時詢問多常出現不知道。
- 判決表頭列沒找到；`preanswerHit`、`commitVerdict` 的內部沒讀。reader 推測離開中 commit 掃描的 ask 可能仍會出來，沒查實。

### 已記進 context.md

`F:/ymlab/fankeel/.fankeel/build/task-20261126T172956/context.md` 加了三條：設定的範圍與副作用、離開中沒有 hook 接 Claude Code 自己的詢問、away-13 已結且那次卡住的歸因。
