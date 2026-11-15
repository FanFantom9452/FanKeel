---
judged: 2026-11-15T08:25:51.047Z
model: fable 5.2
agent: fankeel-judge
task: "查 away 交棒後 session 自己停下的原因與能自己跑完的機制"
session: 28e40e3d-4626-4119-834f-c28d191ed9fe
stage: survey
human: yes
---

# 95 — 設了 away／交棒之後，session 為什麼還是自己停下？怎樣讓它跑完又不掉品質

## Question

# 95 — 設了 away／交棒之後，session 為什麼還是自己停下？怎樣讓它跑完又不掉品質

## Question

使用者原話：「請你幫我查看近期的100個session有發生過 我設置away交棒後 還自己意外停止的 看看什麼原因 也看看有沒有機制可以讓他自己跑完又不失去品質」。

要回答兩件事：

1. **原因**：在最近 100 個 session 裡，找出「使用者已交棒（plan gate 答了 `交棒，之後全部走 Recommended`，或跑了 `task.js away`，或 gate.away 答了「要離開，後面的站自己過」）之後，路線還沒走完、也不是真的需要人決定的硬停，session 卻結束回合不再動」的每一次。每一次歸到一個原因類別，附 session id 與 transcript 行號（或時間戳）。
2. **機制**：fankeel 該加或改什麼，讓交棒後的 session 自己跑到路線結束（或到真的硬停），同時不降低品質（gate 照樣有報告、review／verify 不被跳過、不靠「別問了直接做」糊過去）。

「意外停止」的判準（reader 依此分類，不符的列為「不算」並說理由）：
- 交棒之後，主線（非 sidechain）有一個 assistant 回合以文字結束（沒有後續 tool_use），而 registry／route 顯示還有站沒跑完；**且**下一個 user 訊息是人回來（例如「繼續」「怎麼停了」「?」、隔了很久），不是 hook 自動接續。
- 或者回合被中斷：`interruptedByShutdown`、`[Request interrupted`、API 錯誤（`API Error`、`overloaded`、529、`rate_limit`）、用量上限（`hit your limit`、`usage limit`）、壓縮失敗、`Prompt is too long`。
- 不算：真正的硬停排隊後在 land 停下（push／merge／delete／launch，見 away-stops.md），路線本來就走完了，使用者主動中斷。

原因類別（先用這幾類，看到別的就新增）：
A. **模型自己收尾**：沒碰任何 hook，assistant 寫了總結／「接下來要不要…」就 end_turn（stop hook `idle-stage` 沒擋住或沒觸發）。
B. **在等背景事件**：等 subagent／background shell／await／wait.js／neighbour 的通知，通知沒來或來了沒喚醒（參考 `2-neighbour-wait-no-wake`、`one-await` 規則）。
C. **gate／hook 擋下要人答**：AskUserQuestion 仍送到人面前、hook 拒絕後模型放棄、wrap_up 的 ask、判官 `ask human:`。
D. **外部中斷**：app 關閉／睡眠、API 錯誤、用量上限、context 爆掉。
E. **stage agent（fankeel-brain）回傳後 controller 沒接續**：brain 寫了 handoff，controller 只印路徑就停。
F. 其他。

機制的選項（判斷該做哪些、順序，或另提）：
1. **stop hook 補強**：交棒／away 中，路線未完、沒有排隊硬停、沒有 live 背景工作時，`hooks/stop.js` 一律以 `decision: block` 叫它繼續（現在 `idle-stage` 擋幾次？有沒有上限？哪些情況放行？）。
2. **背景等待的保底喚醒**：等 subagent／background 時，用 ScheduleWakeup／Monitor 類的保底心跳，或 wait.js 帶逾時，逾時就自己去查狀態。
3. **外部中斷後自動續跑**：排程（scheduled task／cron）或監控站偵測「交棒中、路線未完、session 閒置 N 分鐘」就 send_message 叫醒它，從 ledger 接續。
4. **品質護欄**：自動續跑時，每站仍必須產出報告與 gate、review／verify 的 lint（gate-check.js、review-check.js）要過才算站完成；連續 N 次被 stop hook 推回仍沒進度就停下並記進收工清單，避免空轉。
5. 不改（停下是對的），只改提醒（手機／pane 顯示「交棒中但閒置」）。

這是開放題：請先把名詞換成動詞（「session 停下」→ 誰在什麼時候決定不再呼叫工具；「交棒」→ 誰代替人回答哪幾種問題），再從別的領域借一兩個做法當候選（例如：作業系統的 watchdog／supervisor 重啟策略、CI 的 retry with backoff、航空的 autopilot disengage 規則、工廠的 andon cord），說明借的是哪個做法，不是角色扮演。最後收斂到一個 `pick:`。

## Background — 已查到的事實（controller 讀的，請 reader 抽查）

- 這個 session 是 28e40e3d-4626-4119-834f-c28d191ed9fe（本題，不算在樣本裡）。
- 最近 100 個 session（`~/.claude/projects/*/*.jsonl` 依修改時間）：67 個 F--ymlab-fankeel、17 個 F--ymlab-SBIR-ProjectWorkspace，其餘是 eval 暫存、worktree、claude-kit、Quick-IME。
- 粗篩（grep `task.js away` 或 `要離開，後面的站自己過`，含規則文字誤中）命中的候選，命中數 檔案 最後修改：
  ```
  11 F--ymlab-fankeel/f0fcb7d0-cee6-4084-8d3c-593439307a36.jsonl 2026-11-15 16:04（仍 live，build 站）
   2 F--ymlab-fankeel/22128841-e4d6-4bbb-a1e4-d66dc4793565.jsonl 2026-11-15 16:04（仍 live，survey 站）
   8 F--ymlab-SBIR-ProjectWorkspace/e86ab464-237d-42ed-927b-7680021300ad.jsonl 2026-11-15 15:36
  44 F--ymlab-fankeel/c4ec5cd5-2782-4ea0-aa15-30dc1843420d.jsonl 2026-11-15 14:17
  14 F--ymlab-SBIR-ProjectWorkspace/a0a6c369-354f-4c01-bdb3-ff7531ae4127.jsonl 2026-11-15 08:36
  33 F--ymlab-fankeel/27ffc78a-d0f9-4068-8502-5acb1d0995ea.jsonl 2026-11-14 23:58
  25 F--ymlab-SBIR-ProjectWorkspace/2d6b7219-22c4-41a9-9d3c-9caf5ac63c29.jsonl 2026-11-14 14:26
  21 F--ymlab-SBIR-ProjectWorkspace/54c9a49d-7ad5-4487-aaa0-25a428b247c2.jsonl 2026-11-14 06:21
  16 F--ymlab-SBIR-ProjectWorkspace/ba3ce0db-997c-4775-bf0a-4827b290e76f.jsonl 2026-11-13 08:24
  30 F--ymlab-SBIR-ProjectWorkspace/8708f4c6-e540-4f7c-8ead-00e4b62c758f.jsonl 2026-11-13 00:48
   3 F--ymlab-fankeel/c2e179ad-2fcc-4044-9ba0-f4a51c7f6246.jsonl 2026-11-12 10:07
   3 F--ymlab-fankeel/0379b7d1-0e6a-43e1-b69f-e0ae256dc53f.jsonl 2026-11-12 08:57
   6 F--ymlab-SBIR-ProjectWorkspace/0d828dae-7323-433b-b26e-145f3d64b32e.jsonl 2026-11-12 07:13
   7 F--ymlab-SBIR-ProjectWorkspace/31922a3a-7e3e-485c-86a1-1613fb149331.jsonl 2026-11-11 21:11
   4 F--ymlab-SBIR-ProjectWorkspace/0a472fe9-a666-4f38-a90a-c667aae8a23d.jsonl 2026-11-11 15:14
   6 F--ymlab-SBIR-ProjectWorkspace/f2165ed0-c0c7-42fb-81b1-c5af6e269e81.jsonl 2026-11-11 12:42
   7 F--ymlab-SBIR-ProjectWorkspace/bba37f1f-5cbc-417d-acde-4a453d481b44.jsonl 2026-11-11 09:34
   3 F--ymlab-claude-kit/43239d26-8ac1-4e31-9df0-0eabf8b810ad.jsonl 2026-11-10 16:32
   2 F--ymlab-SBIR-ProjectWorkspace/6e217f8d-aca8-4fff-a028-2234b0068538.jsonl 2026-11-10 16:02
   5 F--ymlab-SBIR-ProjectWorkspace/e703b6d0-bbae-445f-a185-e5914127bab1.jsonl 2026-11-10 14:30
   5 F--ymlab-SBIR-ProjectWorkspace/979a22ea-adbe-459d-80d4-14e2556eb30f.jsonl 2026-11-10 11:13
   9 F--ymlab-SBIR-ProjectWorkspace/f1eafdab-fcb4-4b41-9b45-62fbfe68acb2.jsonl 2026-11-10 10:18
   3 F--ymlab-SBIR-ProjectWorkspace/af69b84f-d96f-46cb-84d2-aaf60d839b38.jsonl 2026-11-10 08:53
   6 F--ymlab-SBIR-ProjectWorkspace/614f0280-8433-4646-8c81-e1c8ad2cf0d6.jsonl 2026-11-10 00:00
   2 F--ymlab-fankeel/222acd71-ba8f-4c12-86af-e56b3dd6f8f6.jsonl 2026-11-08 06:25
  ```
  命中只說「規則文字或指令出現過」，不代表真的交棒；reader 要確認主線上真的有交棒作答（AskUserQuestion tool_result 選了 `交棒，之後全部走 Recommended (Recommended)`）或真的執行了 `task.js away`。也要補抓粗篩沒中、但 plan gate 答了交棒的 session（grep `交棒，之後全部走 Recommended`）。
- 已知案例：27ffc78a 在 2026-11-13 22:28Z plan gate 後卡住到 00:12Z `interruptedByShutdown`（判決 `docs/90-agent/judgements/2026-11-14-plan-gate-stuck.md`）——那次是交棒 gate 本身沒被作答，不是交棒後停下；請確認它在交棒後是否還有別的停點。
- 先前相關判決：`docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md`、`2026-11-13-trovara-session-stall.md`、`2026-11-14-plan-gate-stuck.md`。盤點頁 `docs/90-agent/reference/away-stops.md`（2026-11-13 快照，只算 2026-11-11～12）。
- profile（F:\ymlab\fankeel）：`gate.away off`、`compact.at 350000`、`stage.agents survey,plan,build,verify,audit`、`phone.hold 60`、`dispatch.inflight unlimited`。SBIR 專案的 profile 用 `node F:/ymlab/fankeel-dist/scripts/task.js profile show --project F:/ymlab/SBIR/ProjectWorkspace` 看。
- 攔截日誌：`F:/ymlab/fankeel/.fankeel/build/intercepts/<UTC 日>.jsonl` 與 `F:/ymlab/SBIR/ProjectWorkspace/.fankeel/build/intercepts/`（每列含 `mode`、`hook`、`rule`、`decision`）。`node F:/ymlab/fankeel-dist/scripts/sessions.js --intercepts --root <repo>` 出總表。
- 讀 transcript 用 `node F:/ymlab/fankeel-dist/scripts/conversation.js`（看它的 usage）或 grep 主線行，檔案很大，別整份讀。

## Paths to read

- `F:/ymlab/fankeel-dist/hooks/stop.js`（`idle-stage`：何時擋、擋幾次、交棒中怎麼處理）、`hooks/gate.js`（handover／away 作答與 `away-unanswered`）、`hooks/wrap-up.js`、`hooks/inject.js`
- `F:/ymlab/fankeel-dist/lib/stages.js`（preanswer／交棒文字）、`lib/queued.js`、`lib/guard.js`（`awayVerdict`）
- `F:/ymlab/fankeel-dist/scripts/task.js`（`away`、`preanswer`）、`scripts/wait.js`、`scripts/await.js`
- `docs/90-agent/reference/away-stops.md`、`docs/90-agent/reference/drive.md`、`docs/90-agent/records/2026-11.md:355`（2026-11-05 人離開的流程）
- 上列候選 transcript 的交棒點之後的主線
- 上列三份舊判決

## What counts as an answer

- 一張表：每個真正交棒過的 session 一列 —— session id、專案、交棒時間、之後停下幾次、每次的類別（A–F）、證據（transcript 行號或時間戳）、人回來說了什麼。附上「確認沒停過」與「不算」的 session。
- 各類別次數，以及最多的一兩類的根因到 path:line（例如 stop.js 哪個條件放行了）。
- 機制：選定的做法、改哪些檔、一句改法，以及它怎麼保住品質（哪個 lint 或 review 仍擋著），以及它會不會造成空轉或燒 token 的風險和上限。
- 需要使用者補充（例如某次是不是他自己關掉 app）才能定案時，用 `ask human:` 問一題。

## Answer shape

七欄位（`pick:` 必有，`ask human:` 最後），`## 白話` ≤600 字，`## Summary` 任意長（含上面那張表）。

## Answer

pick: 不採「stop hook 一律推著它繼續」；依序做三件：(一) 交棒那一題先核准這次任務要刪的檔；(二) 沒路可走時改成有紀錄、有通知的「大聲停」，交棒中沒有這筆紀錄 stop hook 就不放行，最多推 3 次；(三) 外部中斷先只記錄與通知。背景保底心跳不做，自動續跑排最後。
why:
- 17 個真的交棒過的 session 共停 20 次：C 類 12、D 類 3、B 類 5（全是邊緣案例）、A 類 0、E 類 0。C 類裡 7 次是刪檔被擋、又沒有別的事可做。
- 根因一：硬停被拒時只說「跳過、做不需要它的工作」（`lib/guard.js:912-919`），沒有「沒別的可做」的出口，模型就用文字請人打指令後停下。
- 根因二：`idle-stage` 每次停只推一次（`hooks/stop.js:89`）、不看交棒狀態（`lib/stop.js:95-99`），推回文字還寫「在等使用者就再結束一次」（`lib/stop.js:102`）。transcript 裡交棒中 4 次推回，0 次推得動。
- 根因三：停下後沒有東西通知人，最久等了 632 分鐘。D 類發生時 Stop hook 不會觸發，plugin 也沒註冊 StopFailure。
- 抽查：每個 reader 抽一處，原文都與回報相符。一處歸類我改了：a0a6c369 的 reader 標 F，我併入 C 的「硬停擋路」。
would flip if:
- 之後的樣本裡 A 類（模型自己收尾）或真正沒被叫醒的 B 類多過 C 類，就改成先補 stop hook 推力與背景心跳。
- 實測發現交棒中連推 3 次會讓模型想辦法繞過 guard 硬做，就把上限降到 1 次並直接自動記錄停點。
unread: brief 點名的都讀了。brief 沒點名、我也沒讀的：各 session 的 sidechain、`lib/preanswer-rules.js`、plan 的 lint（做第一件事前要先查計畫在哪裡列出要刪的檔）。
delegated: `hooks/stop.js`、`hooks/gate.js`、`hooks/wrap-up.js`、`hooks/inject.js`、`lib/stop.js`、`.claude-plugin/plugin.json`（opus）；`lib/stages.js`、`lib/queued.js`、`lib/guard.js`、`lib/registry.js`、`scripts/task.js`、`scripts/wait.js`、`scripts/await.js`（sonnet）；`away-stops.md`、`drive.md`、`records/2026-11.md`、三份舊判決、`plain-language.md`（sonnet）；兩個 repo 的 intercepts 日誌與 profile（sonnet）；最近 100 個 transcript 的補抓（sonnet）；plugin 內叫醒設施與 `docs/90-agent/todo`（sonnet）；25 個候選 transcript，分 9 個 reader（sonnet）；Claude Code 官方文件（researcher，sonnet）；ask human 的冷讀（sonnet）。
checklist:
- 1 stop.js 的 idle-stage 條件：answered
- 2 gate.js 交棒作答與 away-unanswered：answered
- 3 wrap-up.js 交棒中行為：answered
- 4 inject.js 注入內容：answered
- 5 stages.js 交棒文字：answered
- 6 queued.js 排隊：answered
- 7 guard.js awayVerdict：answered
- 8 task.js away／preanswer：answered
- 9 wait.js／await.js 逾時：answered
- 10 away-stops.md 盤點：answered
- 11 drive.md：answered（它只講 headless 的 drive.js，沒有交棒後 controller 的規則）
- 12 records 2026-11.md:355：answered
- 13 三份舊判決：answered（plan-gate-stuck 建議的修法找不到已實作的紀錄）
- 14 intercepts 與 profile：answered（日誌只記擋下，不記放行）
- 15 25 個候選 transcript：answered（17 個真交棒、8 個沒交棒；sidechain 沒讀）
- 16 補抓粗篩沒中的：answered（沒有多的）
- 17 現有叫醒設施：answered（沒有任何定時或外部叫醒）
- 18 Claude Code 官方文件：answered（背景通知是否自己開新回合，文件沒有明講）
- 19 plain-language.md：answered
- 沒做到：為什麼 a0a6c369、31922a3a、54c9a49d 那幾次 stop hook 沒擋，無法從日誌確認（放行不記錄）
- 沒做到：`context.js add` 被唯讀 hook 擋下，事實沒寫進 context.md
- cold read: 通過（依回報改了兩處用詞：token 的說明、「沒進展」的定義）
ask human:
  - q: 交棒時，要不要多一步：把這次任務會刪掉的檔案列出來，讓你在離開前先核准一次？
    option: 交棒時列出任務要刪的檔，你核准一次；你不在時只有清單上的檔，以及 git 留下的過期鎖檔，可以被刪 (assumed)
      pro: 這次查到的 20 次中途停下，有 7 次是在等你回來打一行刪檔指令（4 次是任務本身要刪的檔，3 次是 git 的過期鎖檔），這 7 次不會再停。
      con: 交棒那一題會多一份刪檔清單要看；清單若列錯，錯的檔會在你不在時被刪掉，已進 git 的檔救得回來，沒進 git 的救不回來。
    option: 不預先核准，刪檔一律等你本人 → 只做「卡住時記下原因並通知你」，session 照樣會停在刪檔那一步，但手機與側邊面板會立刻顯示要你打的那一行指令
      pro: 你不在的時候不會有任何檔案被刪。
      con: 需要刪檔的任務仍會做到一半停下來等你，上次最久等了 632 分鐘，差別只是你會早一點知道。
    option: 刪檔全部挪到收工時才做 → 不預先核准；build 先把不需要刪檔的工作做完，刪檔排進收工清單等你回來一次處理
      pro: 不用預先核准，途中也不會停下來等你。
      con: 有些工作要先刪掉舊檔才能提交或跑測試，這些會帶著沒刪的舊檔收工，收工時測試可能是紅的。
    reason: 這是你願不願意讓 session 在你不在時刪檔的取捨；專案裡只記了「刪檔要人核准」這條規則，沒有記你接不接受提前核准。
  - q: 用量上限、付款過期、程式被關掉這類外部中斷（這次查到 3 次），要不要現在就做「自己叫醒、接著跑」？
    option: 先只記錄與通知：中斷時記下原因，手機與側邊面板顯示例如「交棒中斷：用量上限，12 點重置」，等你回來按繼續 (assumed)
      pro: 不多花用量，你一看就知道是哪一種中斷、什麼時候能再跑。
      con: 你沒回來它就一直停著，像付款過期那次停了 463 分鐘。
    option: 現在就加定時叫醒 → 交棒時設一個每 30 分鐘一次的定時叫醒：路線沒走完又沒有東西在跑，就自己接著做；連續 3 次叫醒都沒進展（沒有新的提交、站別也沒前進）就停下並通知你
      pro: 用量上限重置之後，不用你回來它就會自己接著跑。
      con: 每叫醒一次都要把整段對話重讀一遍，一次大約重送二三十萬 token（計費用的字數單位）；程式整個被關掉時它也叫不醒。
    option: 另做一個電腦排程來看守 → 電腦每隔幾分鐘檢查交棒中的 session，發現停了就另開一個新的 session 接手續跑
      pro: 連程式被關掉的那種中斷也救得回來。
      con: 接手的是另一個 session，兩邊同時寫同一份對話紀錄會漏訊息，官方文件要求避免；這個做法也最花時間做。
    reason: 這是「多花用量，換你不用回來」的取捨，樣本只有 3 次，檔案答不出這 3 次對你有多困擾。

## 白話

結論：先做「出門前把要簽的先簽好」和「卡住要大聲說」，不要只叫它硬撐著繼續跑。
這像請人顧店：店員沒有偷懶，他是碰到只有老闆能開的鎖，就站在原地等，也沒打電話給你。
這次有 17 個 session 真的交棒過，中途共停 20 次。12 次卡在只有你能做的事，其中 7 次是刪檔。3 次是用量上限、付款過期、程式被關。5 次只是它在等背景工作時你先開口。模型自己收尾 0 次，背景通知沒來 0 次。
所以交棒那一題多列一份「這次會刪的檔」讓你先核准。真的沒路走時，它要記下卡在哪、要你打哪一行，並顯示在手機和面板上；沒記就不准停，最多推 3 次。
品質不變：每站的報告、gate、review 和 verify 的檢查都照舊，只有你核准過的檔可以刪。
要你決定兩件事：願不願意提前核准刪檔；外部中斷要不要自動叫醒。

## Summary

### 一、先把名詞換成動詞

- 「session 停下」是這個順序：模型這一回合只輸出文字、不再呼叫工具；Claude Code 去問 Stop hook；fankeel 的 `hooks/stop.js` 放行；之後只有背景通知或人打字能開下一回合。
- 「交棒」是 `hooks/gate.js` 代替人回答兩種題：只有一個 `(Recommended)` 的站間 gate，以及只有一個 `(Recommended)` 的單選題（`hooks/gate.js:202-237`）。guard 把 push、刪除、merge、開程式、改規則拒絕並排隊（`lib/guard.js:904-919`）。
- 交棒不代替人做那些硬停動作，也攔不到模型用一般文字問的問題。這兩個空隙就是這次停點的主要來源。

### 二、每個真的交棒過的 session

行號是各自 transcript 的 jsonl 行號，時間是 UTC。SBIR 指 `F--ymlab-SBIR-ProjectWorkspace`。

| session | 專案 | 交棒 | 停幾次 | 類別與證據 | 人回來說 |
|---|---|---|---|---|---|
| f0fcb7d0 | fankeel | 11-15 08:00 plan gate（L1211） | 0 | 仍在跑，讀到 L1549 | — |
| c4ec5cd5 | fankeel | 11-14 20:52（L937）；11-15 02:53（L2482） | 0 | L1582 等第三次全套測試 30.3 分鐘，測試本身慢，通知在人打字後 47 秒到，不算 | L1592「剛剛為甚麼會卡的感覺」 |
| 27ffc78a | fankeel | 11-14 05:01（L519） | 1 | C：L1736／L1749 06:40，verify 第二次要退回 build，gate 規定第二次不自動走，選了暫停；`idle-stage` 推一次（L1744），模型回「我在等你決定」再停 | L1754 +2.4 分「Back to Build」 |
| e86ab464 | SBIR | 11-15 04:39 `task.js away`（L424） | 0 | 11 分鐘跑到收工 | — |
| a0a6c369 | SBIR | 11-14 16:26（L1032） | 1 | C：L1063 16:27，`.git/index.lock` 過期鎖要刪，交棒後刪不了，build 沒派工；stop hook 沒擋（L1065） | L1095 +82 分，自己打刪鎖指令 |
| 2d6b7219 | SBIR | 11-14 02:23（L554） | 1 | B 邊緣：L2434 04:57，await 30 分鐘逾時（L2431），另一個 agent 還在跑 | L2446 +5.2 分「繼續，做完全部九組」；agent 回報 16 秒後到 |
| 54c9a49d | SBIR | 11-13 01:19（L527） | 5 | C×4：L702 鎖檔（+0.6 分）；L1375 鎖檔加改展示資料庫（+18.5 分）；L1547 要 cherry-pick 進主工作目錄（+8.7 分）；L1571 改資料庫日期要你決定（+2 分）。B 邊緣×1：L1914 land agent 在跑 | L1920 +3 分「都完成了嗎 我說的那些」 |
| ba3ce0db | SBIR | 11-12 22:44、23:20（L251、L384） | 0 | 跑到收工 | — |
| 8708f4c6 | SBIR | 11-12 00:05 `task.js away`（L348） | 5 | D×1：L385 週用量上限（+7 分）。C×4 都是刪檔被擋：L1556（+123 分）；L1592／L1598，controller 自己 rm 也被擋（L1579），推一次後再停（+3 分）；L2136（+11 分）；L2276，推一次（L2272）後再停（+632 分） | L1568「我授權你幫我跑 你繼續把它全部走完」；其餘是自己打刪檔指令 |
| bba37f1f | SBIR | 11-10 15:41 preanswer（L3311） | 3 | B 邊緣×2：L4021（+1.3 分）、L5086（+1.5 分），背景 agent 在跑時人先開口。C×1：L5022 PowerPoint 開著檔，重建不了（+2.3 分） | L5034「PowerPoint 關了，重建 pptx」 |
| 0d828dae | SBIR | 11-11 14:59 preanswer（L1148） | 0 | 跑到收工 | — |
| 31922a3a | SBIR | 11-11 09:13 preanswer（L814） | 1 | C：L2329 10:46，用一般文字問「等別人 commit 再重拍，還是現在照拍」，gate hook 攔不到；stop hook 沒輸出 | L2333 +105 分「你繼續走 只有你 而已 請拍照」 |
| 0a472fe9 | SBIR | 11-11 05:37 preanswer（L562） | 0 | 跑到收工 | — |
| f2165ed0 | SBIR | 11-11 02:20 preanswer（L744） | 0 | 跑到收工 | — |
| 979a22ea | SBIR | 11-10 01:26 preanswer（L527） | 0 | 14 次結束回合都被背景通知叫醒，跑到收工 | — |
| f1eafdab | SBIR | 11-09 21:11 preanswer（L1645） | 1 | B 邊緣：L3814 01:18，build agent 與 await 在跑 | L3821 +12 分「繼續」；回報 1 分鐘後到 |
| 614f0280 | SBIR | 11-08 03:46 preanswer（L809） | 2 | D×2：L1352 訂閱付款錯誤（+463 分）；L1489 背景 shell 隨前一個 Claude Code 程序結束而中斷（L1508，+187 分） | L1358「現在怎麼樣 跑的如何」；L1511「continue」 |

- **沒交棒（8 個）**：22128841、c2e179ad、0379b7d1、222acd71、43239d26、6e217f8d、e703b6d0、af69b84f。粗篩命中的都是規則文字或 skill 文字。
- **不算**：27ffc78a 在 11-13 22:28 到 00:12 那次（L371-373）是交棒那一題本身沒被作答，發生在交棒前。
- **補抓**：最近 100 個 session 沒有多出來的交棒。另有兩個 10 月的 session 答的是舊題「要離開，先壓縮」，不是交棒。

### 三、各類次數

| 類別 | 次數 | 內容 |
|---|---|---|
| C 要人做或要人答 | 12 | 刪檔被擋 7 次（任務要刪的檔 4、git 過期鎖檔 3）；cherry-pick 1；改資料庫 1；外部程式佔住檔 1；一般文字提問 1；gate 規定的暫停 1 |
| D 外部中斷 | 3 | 週用量上限、付款錯誤、程序結束 |
| B 等背景事件 | 5 | 全是邊緣：背景工作確實在跑，通知在 16 秒到 12 分鐘內就會到，是人先開口 |
| A 模型自己收尾 | 0 | — |
| E stage agent 回傳後沒接續 | 0 | fankeel 專案 3 個交棒 session 都沒有；SBIR 的 profile 沒開 stage agent |

C 類裡人等超過 80 分鐘的有 4 次：632、123、105、82 分鐘。

### 四、最多那一類（C）的根因

1. **被拒之後沒有出口。** 硬停被拒的文字是「Skip this step, carry on with the work that does not need it」（`lib/guard.js:912-919`）。剩下的工作全都需要那個刪檔時，模型只能寫一段話請人打指令，然後結束回合。刪檔也是最常見的硬停：盤點頁兩天內記了 45 次（`docs/90-agent/reference/away-stops.md:16`）。
2. **stop hook 把交棒當成人在場。**
   - `lib/stop.js:95-99` 的放行條件只看有沒有 stage、`awayAt`、背景工作，沒看 `handoverAt`、`leavingAt`、`preanswer`。
   - `hooks/stop.js:89` 用 `stop_hook_active !== true` 判斷，所以每次停只推一次。
   - 推回的文字最後一句是「If you are answering the user or waiting on them, end the turn again; this is asked once.」（`lib/stop.js:102`）。
   - 結果：交棒中 transcript 看得到 4 次推回（27ffc78a L1744；8708f4c6 L1593、L2131、L2272），4 次模型都回一句「我在等你」再停。
3. **停下之後沒人知道。** stop hook 只在手機已接上時等 `phone.hold` 秒（`hooks/stop.js:105-106`）。手機頁與 Pane 沒有「交棒中、在等你」這個狀態。
4. **gate 的規定暫停也是無聲的。** `hooks/gate.js:252-253` 規定同一站第二次 Back to 不自動走，要把暫停標成 Recommended。27ffc78a 那次就是這條，停得對，但沒通知。
5. **一般文字的提問沒有東西攔。** 31922a3a L2329 不是 AskUserQuestion，gate hook 看不到。

D 類的根因：官方文件寫 API 錯誤時不觸發 Stop，改觸發 StopFailure，而且 StopFailure 的輸出會被忽略。plugin 沒有註冊 StopFailure（`.claude-plugin/plugin.json`），所以這類中斷現在沒有任何紀錄。

### 五、借來的做法

- **起飛前檢查表**：飛行中需要人決定的事，在地面上先決定完。對應第一件事。
- **自動駕駛解除規則**：自動駕駛不會悄悄解除，解除一定有警示音。對應「停下必須有紀錄與通知」。
- **工廠的 andon 繩**：拉停是允許的，但燈會亮、主管會過來。對應 park。
- **supervisor 的重啟上限**（一段時間內重啟超過 N 次就往上報）：推回要有上限，超過就交給人。對應 3 次上限。
- **watchdog 看的是進展**：對應「進展」定義成新的 commit、站別前進或新的 handoff，不是「有呼叫工具」。

### 六、機制：改哪些檔

| 順序 | 做什麼 | 改哪裡 | 一句改法 |
|---|---|---|---|
| 1 | 交棒前核准刪檔清單 | `lib/stages.js:672`、`lib/registry.js:918-923`、`lib/guard.js:883-901` | 交棒那一題附上任務要刪的檔；作答當下由 gate 寫進 session 的 preanswer，guard 用現成的 `allowCovers`（`lib/guard.js:871-876`）只放行清單上的路徑 |
| 1 | 過期鎖檔 | 新增一支小腳本 | 只在鎖檔 0 位元組、放了幾分鐘、沒有 git 在跑時才刪 `.git/index.lock` |
| 2 | 大聲停（park） | `scripts/task.js`、`lib/guard.js:912-919`、`hooks/gate.js:252-253` | 新增 `task.js park`，記下卡在哪與要人打的那一行；硬停被拒與 gate 暫停的文字都改成「沒別的可做就 park」 |
| 2 | stop hook 分辨交棒 | `lib/stop.js:95-103`、`hooks/stop.js:89-101` | 交棒中沒有 park 紀錄就 block，文字拿掉「在等使用者就再結束」；計數存進 session 紀錄，連 3 次沒進展就自動 park 並放行 |
| 2 | 讓人看得到 | `hooks/pane.ts`、`assets/station/mobile.js`、`hooks/inject.js:278-295` | 手機與 Pane 加「交棒中，等你一行指令」；人回來時先顯示這一行 |
| 3 | 外部中斷留紀錄 | `.claude-plugin/plugin.json`、新增 `hooks/stop-failure.js` | 註冊 StopFailure，把錯誤種類寫進 session 紀錄與攔截日誌，並顯示在手機與 Pane |

**品質怎麼保住**
- park 與推回都不回答任何 gate。gate 仍要有報告、仍要恰好一個 `(Recommended)` 才過（`hooks/gate.js:251-252`）。
- review 與 verify 的 lint 一行不動。
- 預先核准只放行清單上的路徑，其他刪除照舊拒絕並排隊。交棒後改清單本身屬於 `rules` 硬停（`lib/guard.js:891-895`），模型改不了。
- 每一筆 park 都列進收工清單，不會被藏起來。
- 測試：`tests/away-sim.test.js` 已有交棒後 build 到 land 的模擬，新增的行為加在那裡。

**空轉與花費**
- 推回：每站最多 3 次沒進展就停，每次是一個短回合，快取還熱，花費小。官方文件說 Claude Code 自己的上限是連續 8 次，3 次在裡面。
- park、StopFailure 紀錄、預先核准：不多花 token。
- 定時叫醒（這次不做）：每次都要重讀整段對話，a0a6c369 閒置壓縮前是 249,257 token。

**不做與延後的理由**
- **只做選項 1（一律推）不夠，還有風險。** 主因是被硬停擋住，推得更用力只會空轉。8708f4c6 在人說「我授權你」之後 controller 就自己去 rm（L1578），被擋（L1579）。
- **選項 2（背景保底心跳）不做。** 17 個 session 裡沒有一次是通知真的沒來。
- **選項 3（外部自動續跑）延後。** 只佔 20 次裡的 3 次。既有的 TODO `away-6` 寫明五個前提成立前不要建無人值守叫醒，其中一項是無人在座時的花費上限。這仍是 fankeel 自己要長出來的方向，不是交給外部工具；第二題就是讓使用者決定要不要提前。

### 七、沒查到或沒做的

- a0a6c369 L1065、31922a3a L2330 與 54c9a49d 的幾次，stop hook 為什麼沒擋，無法確認。攔截日誌只記擋下的。可能原因是 `lib/stop.js:88-89` 把一小時內還沒回報的背景工作算成還在跑；這是推測。
- 614f0280 L1489 是不是使用者自己關了程式，查不到。通知文字只說「可能在前一個 Claude Code 程序結束時還在跑」。不影響 pick。
- 「背景工作做完會不會自己開新回合」官方文件沒有明講。transcript 裡每一次都有開，這是觀察到的行為。
- f0fcb7d0 仍在跑，L1549 之後沒讀。
- 補抓只認含「交棒」「要離開」「task.js away」「task.js preanswer」的行，換別的說法交棒的抓不到。
- 做第一件事前要先查計畫在哪裡列出要刪的檔；plan 的 lint 我沒讀。
- 舊判決 `2026-11-14-plan-gate-stuck.md` 建議的修法（SessionStart 加 resume、開著的 gate 算進「等你」）找不到已實作的紀錄。
- `context.js add` 被唯讀 hook 擋下，沒寫入。建議 controller 自己加這幾條：
  - `lib/stop.js:97-102`：idle-stage 不看交棒狀態，文字留了「在等使用者就再結束」的出口。
  - `hooks/stop.js:89`：每次停只推一次。
  - `lib/guard.js:912-919`：硬停被拒的文字沒有「沒別的可做」的出口。
  - `lib/guard.js:871-876`：`allowCovers` 可以拿來放行預先核准的路徑。
  - `.claude-plugin/plugin.json`：沒註冊 StopFailure。

研究檔在 `F:/ymlab/fankeel/.fankeel/build/research/2026-11-15-claude-code-stop-resume.md`。

## 人類的回答

answered: 2026-11-15T16:26:01.409Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 交棒時，要不要多一步：把這次任務會刪掉的檔案列出來，讓你在離開前先核准一次？ | 交棒時列出任務要刪的檔，你核准一次；你不在時只有清單上的檔，以及 git 留下的過期鎖檔，可以被刪 | 交棒時列出任務要刪的檔，你核准一次；你不在時只有清單上的檔，以及 git 留下的過期鎖檔，可以被刪 | 照 pick: |
| 用量上限、付款過期、程式被關掉這類外部中斷（這次查到 3 次），要不要現在就做「自己叫醒、接著跑」？ | 先只記錄與通知：中斷時記下原因，手機與側邊面板顯示例如「交棒中斷：用量上限，12 點重置」，等你回來按繼續 | 先只記錄與通知：中斷時記下原因，手機與側邊面板顯示例如「交棒中斷：用量上限，12 點重置」，等你回來按繼續 | 照 pick: |
decision: 照 pick:

