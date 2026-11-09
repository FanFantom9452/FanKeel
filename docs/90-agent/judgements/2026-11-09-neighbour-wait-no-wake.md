---
judged: 2026-11-09T21:59:00.712Z
model: fable
agent: fankeel-judge
task: "判斷：近期並行 session 互撞、變卡與自動通知缺口"
session: ff47dfbc-1d1b-4b32-9eea-4ad171b5b7c9
stage: survey
human: yes
---

# 2 — 等鄰居的 session 為什麼沒人叫醒，fankeel 該怎麼讓它自己接著跑

## Question

# 2 — 等鄰居的 session 為什麼沒人叫醒，fankeel 該怎麼讓它自己接著跑

html: yes

record: docs/90-agent/judgements/2026-11-09-parallel-session-contention.md

## Question

上一份判決（上面的 record）把「卡」當成速度問題，結論是先補通知和計時。使用者回答時說，真正的問題不是那個：

> 介面上是正常的，我只是說今天同時有 5 個 session，一次開 5 個 FanKeel 任務的時候，他們會因為撞到互相需要修改的檔案然後就卡住，他就停下來說欸等其他鄰居做完之後他才繼續做，但是其他鄰居做完之後卻沒有回來通知，或甚至某一個是完全卡住的這樣子。所以導致我們原本設計的全部都要自動化，但現在卻不能全部自動化了。

同一份判決的第三題，使用者答「有跑完整測試套件，而且不只一個」（全套約 7 分鐘、63 個 worker、`lib/suitelock.js` 一次只讓一個 suite 跑）。

請回答：**一個 fankeel session 因為鄰居佔了檔案（或佔了 suite 鎖）而停下來等，鄰居做完後，現在有沒有任何機制會叫醒它？如果沒有，fankeel 應該先做哪一件事，才能讓等待的 session 不靠人就接著做？**另外，「完全卡住」的那一個最可能是哪種情況？

## Options（起點，可以推翻）

- A. 鄰居放手時主動喚醒等待者：在 land、`task.js down`、release 或 SessionEnd 時，找出等它的 session，經 `SendMessage` 或 Desktop 的 session 訊息叫醒它。
- B. 等待者自己等：停下來時改成用 `await.js` 一類的背景等待，等到鄰居的 claim 消失或條目不再 active 才返回，喚醒靠 harness 的 task-notification。
- C. 不等：撞到檔案時改成排進佇列、改走自己的 worktree（profile `worktree: bounded`），或先做別的任務，最後再合併。
- D. 預防：起任務時（`task.js intends`），宣告會改的檔案若和鄰居重疊就排序，或從一開始就分開。
- E. suite 鎖是另一條等待路徑，要分開處理（例如鎖等待改成排隊並在輪到時返回）。

## 背景（請驗證，不要直接相信）

- registry：`F:\ymlab\fankeel\.fankeel\sessions\*.json`，有 claims、intends、notes、active、stage。11-09 本地時間同時有 5 個 land session：79968ebf、4df33301、080f4536、c472c2a7、24014473。之後的 84f2054f（TODO 全表盤點）與 74139e7c（目前在 land）也要看。這些 session 多半已被 Desktop 刪除，逐字稿不在（`C:\Users\user\.claude\projects\F--ymlab-fankeel\<id>.desktop-released.json`）。74139e7c 的 `.jsonl` 還在，可以從裡面找有沒有等鄰居的段落。
- guard：`F:/ymlab/fankeel-dist/hooks/guard.js`，profile `guard: ask`（別的 session 佔了檔案時會問）。請確認「問」之後實際發生什麼：是 hook 的 ask 由誰回答，是模型自己決定停下來「等鄰居做完」，還是有任何規則教它這樣做。
- 等待相關：`scripts/await.js`、`lib/handoff.js`（`liveAwait`）、`hooks/stop.js`、`hooks/leave.js`、`lib/live.js`、`lib/registry.js`、`scripts/task.js` 的 take、release、clear、down、intends。`docs/03-decisions/2026-11-05-away-entrance.md`、`docs/90-agent/todo/await-*.md`、`away-*.md`。
- suite 鎖：`lib/suitelock.js`、`scripts/suite.js`，以及等鎖的時候印出什麼、會不會自己重試。
- 上一份判決已經確認：11-08 bae6cf91 撞過客戶端「同時 20 個 subagent」的上限（`sessions/bae6cf91…json:227`）；Desktop 刪 session 時不跑 SessionEnd（`2026-10-12-deleted-desktop-session.md:86`）。後者可能讓「鄰居做完」從來沒被記錄。
- 記憶 `fankeel-shared-checkout-branches`：並行 session 共用一個 checkout。
- Desktop 有 session 之間傳訊的工具（`mcp__ccd_session_mgmt__send_message`、`SendMessage` 對 `local_…` id），喚醒可能用得到。請確認 fankeel 現在有沒有用。

## 作答方式（開放式題目）

先把名詞換成動詞：不要問「guard 是什麼」，改問「誰在等誰、等的東西何時消失、消失時誰知道、誰去叫」。再從別的領域借一兩個做法當候選並註明出處，例如作業系統的 condition variable 與 lost wakeup、資料庫的 lock wait queue 與 deadlock detection、鐵路的 token block。借的是做法，不是角色扮演。最後收斂成單一 `pick:`。

## 什麼算答案

- 走一遍等待的完整路徑：撞檔、guard 回應、session 停下來、鄰居放手，每一步附路徑:行號，並指出斷在哪裡（lost wakeup 發生在哪）。
- 說明「完全卡住」最可能的原因（死結、等一個已被刪的 session、suite 鎖、或 subagent 上限），各給 有證據／證據不足／已排除。
- 一個 `pick:`，範圍小到能單獨落地，而且要讓 5 個任務同時跑時不需要人介入。
- 和上一份判決的 pick（suite 減半 worker、gate 瀏覽器通知）怎麼排先後。
- 這個判斷被什麼量測或案例推翻。

## 回答形式

判官的七個欄位，`ask human:` 最後，接 `## 白話`（600 字內，繁體中文），接 `## Summary`（繁體中文，可以長；等待路徑可以用 ```chartroom fence 畫成流程或時間軸）。

## Answer

pick: B — 等待者自己在背景等：加一個 `await.js --path <rel> --session <me>`（或 `task.js wait`）模式，在背景 Bash 裡每 2–5 秒跑 guard 同一個 `blockers()` 判定（live、active、hook 寫的 claim 蓋到該路徑），空了就印一行退出，由 harness 的 task-notification 叫醒模型；guard 撞檔的 ask 原文把「Wait for that task」換成印這條命令與 run_in_background 指示，並給上限（預設 30 分鐘 → 印 `still held` 讓模型走 `clear --force` 或問人）。
why: 等待路徑斷在最後一步：touch.js:45 寫 claim → hooks/guard.js:280-292 → lib/guard.js:130-143（同樹、pid 活、hook 寫的 claim）→ reasonFor lib/guard.js:171「Wait for that task, or ask that session to move off the file」→ 模型照字面說要等、結束回合 → lib/stop.js:100 只擋一次就放行 → 之後沒有任何東西會再碰它。
鄰居放手那端是空的：`task.js land` 只寫 d.land（task.js:1745）、`down` 留 claims（:1382-1384）、leave.js:7-10 明寫 active 不在此處改、stop.js 不碰 claims；claim 停止擋人只靠 pid 死（isLive）或 active=false，grep `blockedBy|waitingOn|notifyNeighbour` 0 命中——沒有 wait queue 的 condition variable，signal 根本不存在，lost wakeup 是 100%。
唯一實錄：79968ebf.json:283 next「鄰座收好未追蹤的 station、quota、判決頁後，重跑完整套件」→ 16:14Z 結束 → 人另開 84f2054f 接手。
已驗證的喚醒通道只有「背景 Bash 結束 → task-notification」（todo/await-18 實測；74139e7c.jsonl:842 基準 suite 3m13s 後喚醒），B 直接用它；A 需要的 release 事件與跨 session 訊息都不存在（relay-cap.js:4-8 還在限 0.65M tokens 的成本）；C 的 worktree 已是 `bounded` 但五個 land session 無 class、重疊的檔是 README／版本檔這種 land 必改的，衝突只是移到 merge；D 的 intends「只比對只印、不擋」（registry.js:1162）。
完全卡住最可能是 suite 鎖排隊：5 個全套各 7 分鐘被 suitelock 串成一列、`for(;;)` 無上限（suitelock.js:150-170）、land SKILL.md:63 前景跑、拿到鎖不印字；第 5 個等 28 分鐘，超過前景 Bash 最長 10 分鐘。
would flip if: 卡住的那個畫面最後是等人按的權限對話框（Desktop 非 auto 模式）→ 先改 mod.ts 把 Edit/Write 的 guard ask 標 decider:person 並接 gate 通知，B 退居第二；下一批並跑的逐字稿顯示 suite 鎖等待皆 <10 分鐘且 B 上線後仍有 session 停住 → 完全卡住改查死結（兩檔反向 claimedFirst）。
unread: `docs/03-decisions/2026-11-07-worktree-bounded.md`（存在、未開）；`hooks/touch.js` 全文（只讀 :4、:45）；`lib/stop.js` pendingWork :81-93；`scripts/task.js` clearEntry 區段；Desktop 對 Edit 的 PreToolUse ask 在 auto／非 auto 模式各怎麼呈現（無程式可讀）；74139e7c.jsonl :866 之後；mobile.js。
delegated: opus — hooks/guard.js、lib/guard.js、lib/live.js、lib/registry.js:205、hooks/mod.ts、.claude-plugin/plugin.json、lib/render.js:609、skills/**/SKILL.md 鄰居規則 grep、`task.js profile show`；sonnet — scripts/await.js、lib/handoff.js、lib/live.js、docs/03-decisions/2026-11-05-away-entrance.md、docs/90-agent/todo/await-*.md、away-*.md、全域 wait/wake grep；sonnet — lib/registry.js、scripts/task.js（take/release/clear/down/intends/land）、hooks/stop.js、hooks/leave.js、SendMessage／ccd_session_mgmt grep、task-notification grep；sonnet — lib/suitelock.js、scripts/suite.js、lib/suite.js、skills/fankeel-land/SKILL.md、fankeel-build/SKILL.md:537-541、judgements/2026-11-03-suite-parallel.md；opus — .fankeel/sessions/*.json（7 個目標 + 24 個 11-08 後的 notes grep + 全表 active 檢查 + desktop-released 對照）；opus — C:/Users/user/.claude/projects/F--ymlab-fankeel/74139e7c-….jsonl；sonnet — lib/profile.js、scripts/task.js worktree 與 intends、hooks/dispatch-gate.js、hooks/budget.js、lib/render.js 鄰居區塊、skills/** worktree grep
checklist: 1 guard 偵測／回傳／原文 — answered（claims only、ask、「Wait for that task」）；2 skills 中「等鄰居」規則 — answered（無；build/plan 說「blocks nothing、宣告即可」）；3 await/handoff/live 等什麼 — answered（只等自己的 stage agent）；4 away/await 設計文件 — answered（無鄰居等待項，away-6 watch）；5 registry/task 放手路徑 — answered（無 release、無通知）；6 stop/leave — answered（不放 claim、不通知）；7 跨 session 傳訊 — answered（只有 relay-cap 限制，無使用）；8 suite 鎖 — answered（阻塞輪詢、無上限、前景）；9 registry 重疊與 stale — answered（重疊 14 檔、全部已 ended、無 stale active）；10 74139e7c 逐字稿 — answered（0 次鄰居撞檔、喚醒全來自自己的 task-notification）；11 dispatch-gate／worktree／intends — answered（bounded 已開、intends 只印）
ask human:
  - q: 那個「完全卡住」的 session，畫面上最後停在什麼？
    option: 一個等你按「允許」的權限對話框 → pick 前加一條：mod.ts 把 guard 對 Edit/Write 的 ask 標 decider:person 並接進 gate 通知，B 照做排第二
      pro: 直接對準「ask 沒人答」這條斷點，一行改動。
      con: 若其實是 auto 模式已自動答過，這條改了沒用。
    option: 說了「等其他鄰居做完」之後就沒再動 (assumed)
      pro: 與 guard 原文、stop.js 只擋一次、79968ebf 的 next 註記完全吻合。
      con: 和 suite 排隊在畫面上長得像，分不出哪個。
    option: 最後一行是 `suite: waiting — pid …` 或 Bash 逾時 → pick 不變，但 land 的 suite 改成背景 + `--wait` 與 B 同一批落地
      pro: suite 鎖那條路徑就是本判決認定最可能的卡點，同批修掉。
      con: 多一個 SKILL 改動，落地範圍變大。
    option: 不記得／視窗已關 → 照 pick
      pro: 不用回想。
      con: 「完全卡住」只能停在推測。
    reason: 最後一行只在使用者的 Desktop 視窗上；那批 session 的逐字稿已被 Desktop 刪掉，registry 不記 ask 對話框，hook 也不知道 ask 是誰答的。

## 白話

先做「等的人自己定時回頭看」：session 撞到鄰居佔用的檔案時，不再只說一句「我等鄰居」就睡著，而是開一個背景小程式盯著登記簿，鄰居一放手它就結束，系統自動把 session 叫醒接著做。
現在的狀況像在候診室沒抽號碼牌：你坐下來等，櫃台卻沒有你的名字，診間空了也沒人叫號。鄰居做完時不會放掉檔案登記，也沒有任何通知，等的 session 只能靠人再敲一句話，前兩天那個等鄰居收檔的任務就是人重開一個新 session 才接下去的。
「完全卡住」那個最可能是測試排隊：五個任務各跑七分鐘的全套測試，機器一次只准一個跑，排最後的要等近半小時，而它是在前景乾等，超過工具上限就斷掉。
順序：先做自動回頭看，再把 land 的測試改成背景排隊，然後才是上次說的測試減半人力與瀏覽器提醒。

## Summary

### 0. 證據邊界

- 11-09 五個 land session（79968ebf、4df33301、080f4536、c472c2a7、24014473）的逐字稿已被 Desktop 刪除，只剩 registry；它們全部正常 ended（gate「Land→收工」答「Wrap up — 收工」，active:false，無 gateAt）。所以「誰在哪一秒等了誰」仍重建不出來，能講的是：程式碼上等待路徑長什麼樣、哪一步沒有人接，以及 registry 留下的唯一一筆等鄰居註記。
- 74139e7c 的逐字稿（866 行，仍在跑）裡沒有任何一次 guard 鄰居撞檔或 suite 鎖等待；它所有的喚醒都來自自己的 subagent 或背景命令的 task-notification（:115、:248-412、:546、:572、:676、:681、:842）。所以它證明的是「背景命令結束會叫醒」，不是「鄰居撞檔會怎樣」。
- 上一份判決已確認的（20 個 subagent 上限、Desktop 刪 session 不跑 SessionEnd、inject.js 成本）不重做。

### 1. 等待的完整路徑：撞檔 → 停下 → 鄰居放手 → 沒人叫

```chartroom
{"type":"board","title":"一個 session 撞到鄰居佔用的檔案之後，每一步誰在做什麼、斷在哪"}
{"type":"row","cells":["步驟","誰","發生什麼","證據","有沒有接到下一步"]}
{"type":"row","cells":["0 鄰居 A 先改了檔","hooks/touch.js","PostToolUse Edit|Write 把 rel 寫進 A 的 claims","touch.js:4、:45 registry.addClaim","—"]}
{"type":"row","cells":["1 B 要 Edit 同一檔","hooks/guard.js","PreToolUse（plugin.json:124-134，timeout 5）readActive 過濾 active===true（registry.js:205）→ readLive → decide","guard.js:280-292","接到 2"]}
{"type":"row","cells":["2 判定誰擋","lib/guard.js blockers","只算 pid 活著的鄰居（:130-131；liveness 讀不到時全算活，live.js:149-158）、同一棵樹（:137）、hook 寫的 claim（:142）、雙方都持有時老的贏（:143）；intends 完全不看","lib/guard.js:128-147","接到 3"]}
{"type":"row","cells":["3 回覆 ask","lib/guard.js reasonFor","permissionDecision=ask（profile guard: ask），原文「<rel> is claimed by another live session … Wait for that task, or ask that session to move off the file」，附 clear --force 命令","lib/guard.js:159-183","接到 4，但是誰答 ask 不確定：mod.ts:20-33 只把 Agent/Bash/PowerShell 的 GATE/STOP 前綴標 decider:person，Edit 的 ask 交給宿主預設（auto 模式可能由分類器答）"]}
{"type":"row","cells":["4 B 停下來說「等鄰居」","模型","照 hook 原文行事；skills 裡沒有任何「停下來等鄰居」規則（build SKILL.md:49、plan SKILL.md:404-406 反而說 blocks nothing、宣告即可）","lib/guard.js:171 是唯一來源","接到 5"]}
{"type":"row","cells":["5 B 結束回合","hooks/stop.js → lib/stop.js","stage 開著且沒有背景工作時擋一次：「nothing in the background will wake this session … If you are … waiting on them, end the turn again; this is asked once」→ 第二次放行","lib/stop.js:95-103；74139e7c.jsonl:580-583 同文","斷：B 沒有在任何 wait queue 上，也沒有背景程序"]}
{"type":"row","cells":["6 A 做完","task.js land / down / leave.js / stop.js","land 只寫 d.land（task.js:1745）；down 設 active=false 但留 claims（:1382-1384）；leave.js 不寫 active 只記 ended（:7-10）；stop.js 不碰 claims；沒有 release 事件，沒有任何輸出給別的 session","reader 3 grep `blockedBy|waitingOn|notifyNeighbour|neighbour.*release` 0 命中","斷：沒有 signal"]}
{"type":"row","cells":["7 claim 什麼時候不擋了","lib/guard.js / live.js","A 的 pid 死（Desktop 關掉、刪掉）或 A 的 active=false（down／clear）；B 下一次 Edit 才會重新判定","guard.js:130-131、registry.js:205","斷：B 沒有下一次 Edit，因為沒人給它下一個 prompt"]}
{"type":"row","cells":["8 誰叫 B","—","無。inject.js 的鄰居區塊只在 B 有新 prompt 時才會印「<< overlaps … let them decide」（render.js:74）","79968ebf.json:283 next「鄰座收好…後重跑完整套件」→ 16:14Z 結束 → 人另開 84f2054f（16:55Z）","lost wakeup 發生在這裡：等待者不在任何佇列，放手者不發任何訊號"]}
```

一句話：這不是「訊號漏接」，是「根本沒有訊號、也沒有佇列」。B 的「等」只存在模型的一句話裡，hook、registry、live 檔三處都沒有「B 在等 A」的紀錄（reader 1 項 1e：none found）。

### 2. suite 鎖那條等待路徑

- `lib/suitelock.js:147-172`：`acquire` 是 `for (;;)`，`wx` 建檔失敗就 `sleepMs(2000)` 再試，**沒有最長等待**；holder pid 死、`at` 壞掉、或 `max(at,out)` 超過 60 分鐘才算 stale 清掉；Windows 拒絕 rename 時印 stuck 繼續等。
- 印什麼：等待開始印一次 `suite: waiting — pid <pid> (session <id>) has run the suite in <tree> since <HH:MM>; …`（scripts/suite.js:85），**拿到鎖時什麼都不印**（reader 4 項 c）；沒有 give-up 訊息因為沒有 give-up 路徑。
- 誰呼叫：land 在前景跑 `node <plugin>/scripts/suite.js --session <id>`（fankeel-land/SKILL.md:63），SKILL.md:68-75 告訴模型「that is a queue, not a hang」。build 則是背景 `--fast` + 前景 `--wait`（build SKILL.md:537-541），`--wait` 最多 8.5 分鐘印 `still running @ <sha8> … run the same --wait again`（suite.js:58、:155），註解寫「a background shell does not reliably wake it (2026-11-04)」（suite.js:62）——這與 todo/await-18「實測背景 Bash 結束會自己喚醒主對話」及 74139e7c.jsonl:842（背景基準 suite 3m13s 後喚醒）相左；兩者都是實測，判讀是：會醒，但 11-04 那次沒醒過一回，所以 build 用了「背景跑 + 前景有上限地等 + 再等一次」的雙保險。
- 釋放：`try/finally` 正常釋放（suite.js:100-104）；無 SIGINT/SIGTERM/exit handler；程序被殺則鎖檔留著，下一個等待者 2 秒內以 pid 死判 stale 清掉。
- 把使用者的回答套上去：5 個 land session 都跑全套（7 分鐘）→ 鎖把它們串成一列 → 第 2 到第 5 個分別等 7、14、21、28 分鐘 → 在前景 Bash 裡等（工具上限 10 分鐘，預設 2 分鐘）→ 逾時後模型要再跑一次，再排一次隊；畫面上就是一行 `suite: waiting` 然後很久沒動。這是現有證據下「完全卡住」最說得通的一條。

### 3. 「完全卡住」的候選

| 候選 | 判定 | 依據 |
|---|---|---|
| suite 鎖排隊 + 前景等待逾時 | **有證據**（機制全部確認 + 使用者證詞「有跑全套、不只一個」；缺逐字稿） | suitelock.js:150-170 無上限；suite.js:85 只印一次、成功不印；land SKILL.md:63 前景；2026-11-03-suite-parallel.md:62 全套 7 分鐘 |
| guard 的 ask 變成等人按的權限對話框 | **證據不足** → ask human | mod.ts:20-33 Edit/Write 不是 person-decided；auto 模式與否只在使用者的 Desktop 上 |
| 等一個已被 Desktop 刪掉的 session | **傾向排除** | 刪掉 = pid 死 → isLive 過濾掉（lib/guard.js:130-131），claim 不再擋；只有 liveness 讀不到時「every active claim blocks」（lib/guard.js:126-127、live.js:149-158）；今天 registry 只有 74139e7c 與 ff47dfbc 兩個 active:true，都沒有 desktop-released 檔；19 個被刪的都已 active:false |
| 死結（A 等 B 的檔、B 等 A 的檔） | **證據不足** | 雙方都持有時「先 claim 的贏」（lib/guard.js:143），成環要兩個檔反向；但現在的「等」是模型說的，沒有 wait-for graph 可檢查，有沒有發生過無從得知 |
| 同時 20 個 subagent 上限 | **已排除**（對 land 階段） | 兩例都在 11-08 的 survey/build（bae6cf91:227、06b0ac9b:251「F 撞 20 上限待重派」）且都重送了；land 階段派不到 20 個 |

### 4. 借的做法

- **作業系統 condition variable 與 lost wakeup（Lampson & Redell 1980, Mesa monitors）**：等待者必須先掛在 wait queue 上、醒來後重新檢查 predicate；沒有 queue 的 wait 等於 sleep，任何 signal 都漏。fankeel 現在連 signal 都沒有，所以不該先做 signal（選項 A），該先讓等待者自己 `while (!pred) wait(timeout)`——predicate 就是 guard 已經寫好的 `blockers()`。
- **資料庫 lock wait + lock timeout（PostgreSQL `lock_timeout`、InnoDB `innodb_lock_wait_timeout` 預設 50 秒 + wait-for graph 死結偵測）**：等待有上限，逾時回報持有者是誰，讓上層決定重試、改路或放棄。對應 pick 的 `--max` 與「still held by <task> → clear --force 或問人」那一行；也是未來查死結的入口（有了 wait 紀錄才有 wait-for graph）。
- **鐵路單線 token block（英式電氣令牌制）**：持有令牌才能進區間，令牌交回才放行下一列。suitelock 已經是令牌；缺的是等待的列車有個司機在前景盯著、而他的班只能站 10 分鐘。把司機換成號誌（背景程序 + task-notification）就好，令牌本身不用動。

### 5. 五個選項怎麼收斂

- **A 鄰居放手時主動喚醒**：要先有 release 事件（現在 land/down/leave 都沒有）、要有等待者名單（現在沒有）、要有跨 session 通道（SendMessage 被 relay-cap.js:4-10 以成本理由設限、fankeel 自己從未送過）；而且 Desktop 刪 session 不跑 SessionEnd，發訊者可能永遠不會跑——又是 lost wakeup。三件新東西，且最後一件不可靠。排第二梯隊。
- **B 等待者自己等**（pick）：只動三處——(1) `scripts/await.js` 加 `--path <rel>` 模式（或新 `task.js wait`）：讀自己的 entry、`registry.readActive` 去掉自己、`live.readLive`，呼叫 `lib/guard.js blockers(mine, others, rel, liveState)`，空了印一行 `wait: <rel> is free — <holder task> is <down|ended|gone>` 退出 0；每 2–5 秒一次，可同時 fs.watch `.fankeel/sessions/`；`--max`（預設 30 分鐘）到了印 `wait: <rel> still held by <task> @ <stage> after <n> min — node task.js clear <id> --force --session <me>, or ask the user` 退出 3；用 `.await` 同款 marker 防重複（handoff.js:1148-1167 的 liveAwait 可直接複用）。(2) `lib/guard.js:171-173` 原文改成印這條命令並指示 run_in_background 後結束回合。(3) 測試：兩個假 entry，一個 active 翻 false 或 live 消失，等待者在下一輪退出。lib/stop.js:76 已把 `run_in_background: true` 的 Bash 算成 pendingWork，所以 Stop hook 不會再擋。喚醒通道是已實測的 task-notification。5 個任務並跑時，等待者在鄰居按下 收工（down → active=false）或關掉視窗（pid 死）那一刻自動接著做，中間不需要人。
- **C 改走 worktree／排佇列／先做別的**：profile 已經是 `worktree: bounded`（`task.js profile show`），74139e7c 真的在 `.fankeel/worktrees/74139e7c` 裡；但五個 land session 只有 4df33301 有 class（bounded），其餘無 class → 不開 worktree。而且它們重疊的 14 個檔（docs/README.md、scripts/judge.js、lib/render.js、tests/skill-size.test.js、assets/station/float.js…）多是 land 必改的索引、版本、共用模組——換到 worktree 只是把撞檔移到 `land.js merge` 的 `conflict <paths> … nothing merged`（land SKILL.md:388-396），模型在那裡一樣要等或要人。C 不是錯，但不是第一步。
- **D 起任務時用 intends 排序**：`task.js intends` 一次性比對、只印 warn/note、「blocks nothing」（task.js:1835-1839、registry.js:1162）；guard 與 inject 都不讀 intends（lib/guard.js:226-228 只用 claims+seen）。要排序得先有排程器，且 land 共用檔每個任務都碰，真排序就是全部串列。留作 B 之後的量測對象（有了 wait 紀錄才知道哪些檔最常被等）。
- **E suite 鎖分開處理**：鎖本身是對的（它就是令牌），要改的只有 land SKILL.md:63 那一行——照 build 的寫法「背景跑 + 前景 `--wait` + `still running` 就再等」，程式碼不用動。和 B 是同一個「等待者在背景等、靠 task-notification 醒」的模式，所以放第二步、可與 B 同批。

### 6. 和上一份 pick 的先後

1. **B**：撞檔等待的背景等待器 + guard 原文改成命令（本判決）。
2. **E-lite**：land 的 suite 改背景 + `--wait`（只改 SKILL 文字）。
3. 上一份判決經人類回答加上的前置：suite 偵測到別的活躍 session 時 worker 減半——它縮短的是別人的 hook 時間，對「卡住不動」沒有直接作用，所以排在 1、2 之後；suite-parallel 判決說 7 分鐘是單一最長測試檔，減半 worker 對牆鐘幾乎無害。
4. gate 瀏覽器通知——只幫「要人答」的停點；本題的停點是「不該要人答卻停了」，先把機器能接的接起來，人要答的再通知。

### 7. 什麼會推翻

- 使用者回答卡住的畫面是權限對話框 → mod.ts 的 decider:person 先做（見 ask human）。
- B 上線後再開 5 個任務，仍有 session 停住且 wait 紀錄顯示互相等 → 是死結，要加 wait-for graph 檢查（DB 做法）。
- 實測 land 的 suite 排隊都在 10 分鐘內、且撞檔等待全部有人工介入紀錄 → 完全卡住不是 suite，重查。
- 背景 Bash 結束在 ≥2 次實測中沒有喚醒主對話 → B 改成 suite.js `--wait` 的雙保險寫法（背景跑 + 前景有上限等 + 再等一次）。

### 8. 抽查結果（每個 reader 一處，全部相符）

- lib/guard.js:128-147 `blockers` 與 :157-185 `reasonFor`：原文「Wait for that task, or ask that session to move off the file」確在 :171。
- hooks/guard.js:167-177：`liveAwait` 只用來擋「已在等同一個 agent」的第二個 await，與鄰居無關。
- hooks/leave.js:7-10：「`active` is never written here」確為原文。
- lib/suitelock.js:143-172：`for (;;)`、`sleepMs(pollMs)`、無上限，與 reader 所述一致。
- hooks/mod.ts:16-34：`PERSON_TOOLS = ['Agent','Bash','PowerShell']`，只對 GATE/STOP 前綴標 person。
- lib/stop.js:95-103：Stop 擋一次的原文確如所述；:58-80 `pendingWork` 把 `run_in_background: true` 的 Bash/PowerShell 計入。
- lib/render.js:73-74：「<< overlaps … let them decide」確為原文。
- 79968ebf.json:283 確為「鄰座收好未追蹤的 station、quota、判決頁後，重跑完整套件，綠了才發版收工」。
- 74139e7c.jsonl:580-583 五次「nothing in the background will wake」、:840「其他 session 的 7 列索引仍維持未提交」皆命中。
- scripts/suite.js:58、:62、:85、:155 四行原文皆命中。
- fankeel-land/SKILL.md:63-75：前景 `suite.js --session <id>`、「that is a queue, not a hang」確在。
- 補查：七個目標 session 只有 74139e7c:10 與 4df33301:144 有 `"class": "bounded"`，其餘無 class；hooks/touch.js:4、:45 確為 PostToolUse Edit|Write 寫 addClaim；relay-cap.js:4-10 確引 0.65M tokens。

### 9. 已寫入 context.md（task-20261109T211811，第 8–12 條）

guard ask 原文與 decider:person 範圍；放手端無 release 無通知；await.js 只等自己的 agent、背景 Bash 會喚醒；suitelock 無上限且成功不印；11-09 五個 land session 皆正常 ended、唯一等鄰居紀錄在 79968ebf:283。

### 10. 本判決說不出口的

- 那個完全卡住的 session 畫面上最後一行是什麼（逐字稿已刪，見 ask human）。
- Desktop 在 auto／非 auto 模式下，Edit 的 PreToolUse ask 各由誰答（無程式可讀）。
- 11-09 五個 land session 的 suite 實際各等了幾分鐘（鎖檔用完即刪）。
- `2026-11-07-worktree-bounded.md` 為什麼選 bounded（未開；不影響 pick，因為五個 session 本來就沒開 worktree）。
- 背景 Bash 喚醒的可靠度：11-04 一次沒醒 vs await-18 與 74139e7c:842 兩次有醒，樣本太少。

## 人類的回答

answered: 2026-11-09T22:08:17.090Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 那個「完全卡住」的 session，畫面上最後停在什麼？ | 說了「等其他鄰居做完」之後就沒再動 | 說了「等其他鄰居做完」之後就沒再動 | 照 pick: |
decision: 照 pick:

