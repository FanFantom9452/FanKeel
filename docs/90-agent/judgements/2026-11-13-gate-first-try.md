---
judged: 2026-11-13T01:15:17.624Z
model: fable 5.2
agent: fankeel-judge
task: "TODO 條目改寫：標題用「對象｜狀態」，敘述用三段式（現在／缺什麼／不補會怎樣）讓人看懂缺口"
session: e84bab35-c56c-4a07-a29e-8775325da6c6
stage: survey
human: yes
---

# 判官 brief 1：為什麼 gate 的 AskUserQuestion 還是被退，怎樣讓 model 一次寫對

## Question

# 判官 brief 1：為什麼 gate 的 AskUserQuestion 還是被退，怎樣讓 model 一次寫對

## Question

使用者原話：「為甚麼 ASK 還會錯？有沒有方法可以讓 MODEL 盡量一次就寫對？」

這裡的「ASK」指每個 stage 結尾的 gate，也就是 `AskUserQuestion`。`hooks/gate.js` 在 PreToolUse 擋下格式不合的 gate，model 改完再問。每被擋一次，使用者就看到一行紅字 `Failed`，多花一輪，也覺得工具不可靠。

要回答兩件事：
1. 下面幾次被退，根因各是什麼？是規則寫得不清楚、注入給 model 的文字有誤導、hook 的判斷太嚴，還是 model 本身沒照做？
2. 要改什麼，才能讓 gate 盡量第一次就通過？挑一個做法，並說出完成後怎麼量。

## 這幾天實際被退的例子

A. Trovara session（registry root 是 F:/ymlab/SBIR/ProjectWorkspace，task-20261113T002603，design stage，使用者附的截圖）連續兩次被退：
   1. `this gate cannot go out — F:/ymlab/SBIR/ProjectWorkspace/.fankeel/build/task-20261113T002603/design.md holds no json gate block. Write this stage's report there, ending in a json gate block holding these questions (the station's gate page reads it), then ask again.`。model 先直接呼叫 AskUserQuestion，之後才補寫 json gate 區塊。
   2. `questions[0].options[0].label: option one "Go to plan (Recommended)" must read "Go to Plan" or "Back to <a stage earlier than Design>". Rewrite it in the gate-19 format and ask again.`。這次問題句寫的是 `Design -> Plan`，大寫正確，但 label 寫成小寫的 `plan`。要查注入的規則文字（`lib/stages.js` 的 `{{NEXT}}`，由 `lib/render.js` 代入）印出來的是 `plan` 還是 `Plan`。SKILL.md 寫「only its first letter capital」，但 model 實際讀到的是注入那一行。
   第三次才通過。
B. 本 session（e84bab35，task-20261113T004522，survey gate）：controller 把四行 `plain`（做了什麼／結果／要你決定／還沒驗過或有風險）印在**同一則**訊息裡，接著才呼叫 AskUserQuestion，hook 卻回 `the user has not seen this gate's plain explanation`。controller 把一字不差的同樣四行在**下一則**訊息再印一次就通過了。所以這很可能是 `hooks/gate.js` 的 `plainUnprinted` 讀 transcript 時機的問題（2026-11-11 加了每 100ms 重讀、最多 300ms 的 `waitForPlain`），不是 model 寫錯。請確認。
C. 本 session 開頭的 /fankeel init 問題沒被 hook 擋，但使用者不滿意：問任務之前沒有列出所有 TODO 標題。orient 有印，controller 卻只轉述了 Ready 兩條。這是「內容該印卻沒印」，算同一類問題的另一種形狀，看要不要一起解。

如果能從 transcript 或紀錄找到被退次數的實際分佈（例如用 `scripts/conversation.js`，或查 gate 退件的 log），就數出來：哪一種退件最常見。

## 候選做法（不只這些）

1. 由腳本產生 gate：例如 `gate.js draft --session <id>` 依 route 印出可以直接貼上的 `questions` JSON，label、header、問題句的前半段都由程式填好，model 只填 description 和決定句。
2. 把注入的規則從樣板改成字面值：直接印出 `Go to Plan`，不印 `Go to <Next>` 或小寫的 stage 名。
3. hook 遇到 casing、`(Recommended)` 位置這類機械性的格式差異時，自動改正（或用 updatedInput 改寫）後放行，不退件；只有內容缺漏才退件。
4. 在 AskUserQuestion 之前加一個 model 必須先跑的預檢指令（像 `gate-check.js`），把退件挪到使用者看不到的地方。
5. 修 B 的時機問題（拉長等待、改讀其他來源，或改成 plain 由 hook 自己印）。
6. 維持現狀，只補規則文字。

這是開放式問題：先把名詞換成動詞（gate → 「把一個決定交給人」、退件 → 「在送出前校正」），再從別的領域借一兩個做法當候選，並寫出借的是哪個做法（例如表單的 input mask／autocomplete、編譯器的 auto-fix、印刷的 preflight）。最後仍然只收斂到一個 `pick:`。

## 要讀的路徑

- hooks/gate.js（`plainUnprinted`、`waitForPlain`、gate 的退件路徑）
- lib/handoff.js（`gateProblem`、`ruleProblem`、`formatProblems`、option one 名稱的檢查）
- lib/plain.js、lib/stages.js（`{{NEXT}}`、注入給 controller 的 gate 規則）、lib/render.js（`nextStage`、`endOfRoute`）
- scripts/gate-check.js（如果存在）
- skills/fankeel/SKILL.md 的 gate 段落、docs/90-agent/reference/enforcement.md
- docs/90-agent/judgements/2026-10-29-gate-question-custom.md（之前針對 gate 格式的判決）
- F:/ymlab/SBIR/ProjectWorkspace/.fankeel/build/task-20261113T002603/design.md（A 的現場）
- 本 session 的 transcript 可以用 `node F:/ymlab/fankeel-dist/scripts/conversation.js` 讀，session id 是 e84bab35-c56c-4a07-a29e-8775325da6c6

## 怎樣才算回答

- 對 A1、A2、B、C 各給一行根因，並附 path:line 證據。
- 只給一個 `pick:`：要做的改動、動到哪些檔案，以及一個會失敗的成功標準（例如「之後 N 次 gate 首次通過率 ≥ X%」，並說明用什麼量）。
- 寫出這個 pick 不會解決的情況。
- `ask human:` 只在真的要使用者做產品決定時才用。

## 回答格式

照 fankeel-judge 的七個欄位，`ask human:` 放最後，接著是 `## 白話`（≤600 字，繁體中文，給使用者看），最後是 `## Summary`。

## Answer

pick: 候選 3＋5 合成一條規則「報告檔的 json gate 是唯一原稿，程式代送，不叫 model 重打」，改 hooks/gate.js、lib/handoff.js、lib/stages.js:125 與對應規則頁：(1) 四行白話由 hook 自己印（systemMessage），不再翻 transcript 退件；(2) 大小寫這類機械差異、以及 controller 抄走樣的題目，hook 用正確寫法或檔案原文經 updatedInput 改好再送；(3) 非退不可時一次列出全部問題。成功標準：上線後連續 30 個 stage gate 首次通過 ≥24 個（現況 11-10 起 16/100），且 plain-unprinted、not-word-for-word 兩類退件為 0；用 intercepts 紀錄加一筆「放行」後由 `sessions.js --intercepts` 量。
why: 近 14 天 313 個 stage gate 只有 189 個一次過，11-10 起是 16/100；退件約 264 次，36% 是 controller 抄檔案抄走樣，31% 是「沒看到四行白話」，gate-19 格式只佔 10%。
  白話類 77 次：65 次 transcript 沒有任何 text 區塊，8 次是同則訊息 hook 讀不到（官方文件寫明 transcript 非同步寫入）；退完後 0 次補印，全靠 hooks/gate.js:423「每段文字只退一次」放行。
  B 與 brief 的假設不符：e84bab35 的 L270-272、L280-282 兩次問之前都只有 thinking，四行沒有印成文字，不是 300ms 來不及。
  A2：注入的規則印小寫 stage id（lib/stages.js:125、lib/render.js:167），檢查卻要大寫（lib/handoff.js:340）；A1＋A2 本可一次退完，hooks/gate.js:544-549 先 return 才多一輪。
  「hook 代換題目」在 2026-09-24 被拿掉（66641c65b），理由只是「controller 會自己逐字抄」，不是主機限制；94 次抄錯否定了這個前提。
would flip if: 現行主機實測 systemMessage 不會跟著問題顯示，或 updatedInput 改題目被丟掉／auto 權限模式被拒 → (1) 改成只保證關卡網頁有四行，(2) 退回候選 2（注入字面 `Go to Plan`）。
  兩類歸零後首次通過仍 <80% → 剩下是內容類（說明裡寫 TODO 編號、過長），改推候選 4 預檢。
unread: nothing（查不到的事列在 Summary 最後）
delegated: lib/stages.js、lib/render.js（含 dist 對照、tests/brief.test.js、tests/render-approval.test.js）— opus；hooks/gate.js、lib/plain.js、lib/hook.js、tests/gate-plain.test.js — sonnet；lib/handoff.js、tests/gate-format.test.js — sonnet；skills/fankeel/SKILL.md、docs/90-agent/reference/enforcement.md、plain-language.md、scripts/gate-check.js — sonnet；docs/90-agent/judgements/2026-10-29-gate-question-custom.md、2026-11-05-gate-json-by-script.md、docs/03-decisions/、docs/90-agent/todo/gate-*.md、git log、hooks/gate-write.js、hooks/title.js、lib/intercepts.js、scripts/sessions.js — sonnet；SBIR design.md 與 transcript 54c9a49d — sonnet；transcript e84bab35 — sonnet；C:/Users/user/.claude/projects/ 兩次全量掃描 — sonnet；scripts/orient.js、init 規則 — sonnet；官方 hooks 文件與 5 個 GitHub issue（researcher）— sonnet
checklist: 1 注入的 label 大小寫 — answered；2 plainUnprinted／no json gate block／退件順序／紀錄 — answered；3 handoff.js 哪些規則是機械的 — answered；4 規則文字的順序、有沒有預檢 — answered；5 先前判決與限制 — answered（首輪漏掉 2026-11-05 那份，次輪補讀）；6 Trovara 現場 — answered（GATE_REPORT_RULE 那一行有沒有進該 transcript，未確認）；7 本 session 的 B、C — answered；8 退件分佈與首次通過率 — answered（掃描腳本未存檔，我只抽查樣本）；9 init 的 TODO 規則 — answered；10 主機能力（網路）— answered，其中「改題目後視窗仍顯示」「systemMessage 的位置」官方未寫；cold read: 重寫一次
ask human:
  - q: 關卡（每一站結束時問你要不要往下走的那個選擇題）跳出來之前，畫面上應該先有四行白話說明：做了什麼／結果／要你決定／還沒驗過或有風險。現在是 AI 自己打這四行，程式再翻對話紀錄檢查，翻不到就把問題退回去。紀錄顯示近 14 天這樣退了 77 次，退完之後 AI 沒有一次真的補印，第二次都是直接放行。pick 假設改成「程式自己把這四行印在問題上方」，印出來會是外掛提示（外掛程式自己加在畫面上的一行字，不是 AI 打的），可能是灰色小字，也可能要按一下才展開。這種外掛提示，在你的終端機上看得清楚嗎？
    option: 看得清楚，四行就由程式印 (assumed)
      pro: 四行每次都會出現，你不會再因為這件事看到紅字 Failed、多等一輪。
      con: AI 自己也有印的那幾次，你會看到同樣的四行出現兩遍。
    option: 看不清楚，或要按一下才展開 → pick 的第 (1) 項改成：程式不印、也不再為這四行退件；四行只保證出現在關卡網頁（每個關卡前印給你的那個本機網址），聊天裡有沒有就看 AI 有沒有印
      pro: 你不會再因為這四行被退件，聊天畫面也不會多一塊灰色訊息。
      con: AI 沒印的那幾次，你要點開關卡網頁才看得到這四行。
    option: 四行一定要是 AI 打在聊天裡的一般文字 → pick 的第 (1) 項改成：保留退件，並規定 AI 照「先印四行，再跑一次格式檢查指令（一個檢查關卡寫法的小程式，由 AI 自己跑），最後才問」的順序做，讓程式來得及翻到那四行
      pro: 四行有印出來的時候，會是最好讀的一般聊天文字。
      con: 你仍然會看到這類紅字 Failed；而且紀錄裡 AI 被退 77 次都沒補印，這條規定不一定有用。
    reason: 外掛提示在你的螢幕上是明顯、灰色還是摺疊，只有你自己看得到；官方文件只寫「會顯示給使用者」，沒寫位置和樣子，讀程式或跑指令都查不出來。

## 白話

建議：關卡的內容只寫一次（寫在報告檔），四行白話和格式由程式帶到你面前，不再叫 AI 重打、打錯就退。
就像寄掛號信：現在櫃台要你把同一份內容抄三遍，抄錯一個字就整份退回，而且一次只講一個錯。應該是你寫一份，櫃台自己影印、順手把大小寫改好，真的缺東西才一次講完。
查紀錄的結果：最近四天 100 個關卡只有 16 個一次過，八成卡在「四行白話沒印」。紀錄顯示 AI 在問之前沒有打出任何聊天文字（只有思考），所以你和程式都看不到那四行；被退 77 次沒有一次補印，第二次都是直接放行，這個檢查只是白白多一輪。
Trovara 那兩次：一次是報告檔還沒寫關卡區塊，一次是程式給 AI 的提示把下一站寫成小寫、檢查卻要大寫 Plan。兩個錯第一次就都在，本來可以一次講完。
開頭沒列 TODO 是同一個毛病（AI 沒把清單打成文字），但不歸關卡程式管，建議另記一條，用同一招解。
成功標準：之後 30 個關卡至少 24 個一次過，用程式自己的攔截紀錄數。

## Summary

### 先把名詞換成動詞

gate 是「把一個決定交給人」，退件是「送出前校正」。這樣看，現在的做法要 model 把同一份內容交三次：報告檔的 `json gate` 區塊、AskUserQuestion 的輸入、聊天裡的四行白話。hook 逐項比對，不合就退，而且一次只講一個錯。

借來的三個做法：

- **郵件合併／表單帶入**：內容只有一份原稿，其他地方由程式帶出，不重打。這是 pick 的 (1) 和 (2) 後半。
- **gofmt 式自動修正**：機械格式由工具改，不退給作者改。這是 (2) 前半。
- **印刷 preflight**：送印前一次列出全部問題，不是印一張退一張。這是 (3)。

### 四個例子的根因

**A1（design.md 沒有 json gate 區塊）：規則放的位置不對，加上 hook 一次只講一個錯。**

- 「報告要以 json gate 區塊結尾」只在進站時印一次，不在常駐規則裡，註解自己也承認壓縮後會掉：`lib/stages.js:621-625`。
- 常駐載入的 gate 表格完全沒提報告檔：`skills/fankeel/SKILL.md:176-190`。
- design 站另有一句「Before the gate, Write the approved output shape to design.md」（SBIR transcript 第 190 行），model 用一份純文字的 design.md 滿足了它（第 257 行）。
- 第一次問時 label 已經是 `Go to plan (Recommended)`（第 263 行），但 `hooks/gate.js:544-549` 報完「沒有區塊」就 return，格式檢查在 `:556-561` 才跑，所以同一個 gate 被退兩輪。
- model 用 Bash `cat >>` 補區塊（第 273 行）。`hooks/gate-write.js` 只管 Write|Edit，而且只管 stage agent 的檔案（`:45-68`），這一步沒有任何預檢。
- 沒確認：`GATE_REPORT_RULE` 那一行有沒有出現在該 transcript 的 `task.js stage` 輸出裡。

**A2（`Go to plan`）：注入的文字誤導，檢查又對機械差異太嚴。**

- 樣板是 `Option one is the approval: {{NEXT}} — \`Go to\` it`（`lib/stages.js:125`），`{{NEXT}}` 代入的是小寫 stage id（`lib/render.js:167`）。
- 檢查是 `label.startsWith('Go to ' + stageWord(next))`，分大小寫：`lib/handoff.js:340`。
- 唯一寫「首字大寫」的地方是樣板 `Go to <Next>`：`skills/fankeel/SKILL.md:187`。給 stage agent 的 brief 反而有字面的 `Go to Plan`：`lib/render.js:719`。
- 那個 session 還多一層：注入時路線沒有 plan，第 190 行寫的是 `approval: build`。第 254 行 `task.js route "survey,design,plan,build,verify,land"` 才插入 plan，之後沒有重新注入。所以候選 2（注入字面值）在這個現場也會是過期的，只有在問的當下由程式計算才不會錯。

**B（沒看到四行白話）：不是 300ms 來不及；紀錄裡那四行沒有印成文字。**

- 被退那次：L270、L271 都是 thinking，L272 是 tool_use，沒有 text 區塊。通過那次：L280、L281 是 thinking，L282 是 tool_use，同樣沒有 text。檔案：`C:/Users/user/.claude/projects/F--ymlab-fankeel/e84bab35-c56c-4a07-a29e-8775325da6c6.jsonl`。
- `saidThisTurn` 只收 `type === 'text'`：`hooks/gate.js:390`。
- 第二次通過是因為同一段 plain 只退一次（`hooks/gate.js:423`），不是因為看到了四行。
- brief 說 controller「把四行印在同一則訊息」，紀錄不支持；我的推測是那四行寫進了 thinking。
- 全量分類（77 次，去重後）：65 次整輪沒有 text；8 次 text 在同一則訊息但 hook 沒看到；3 次用字不同；1 次在更早的訊息。退件後補印的是 0 次。
- 同則訊息讀不到是主機的既定行為。官方 hooks 文件：transcript「written asynchronously and may lag」。
- 規則頁卻叫 model「printed in the same message」：`docs/90-agent/reference/enforcement.md:96`。
- gate-29 在 11-12 標成完成，完成條件是「同一則訊息印出就一次通過」。但 11-12 是 1/11、11-13 是 0/14 一次過，條件沒達到。

**C（init 沒列全部 TODO）：同一個毛病，換個位置。**

- orient 給了 model 37 條（L46）。
- 注入的規則是「Run orient.js, show its output」（L13）。
- controller 在問之前沒有任何 text 區塊（L58-60：thinking、thinking、AskUserQuestion）。
- 沒有 hook 管這一題：沒有進行中的任務時 `hooks/gate.js:460` 直接 return。
- `skills/fankeel/SKILL.md:382` 的「before the question」是在描述 orient 區塊，不是命令。

### 退件分佈

近 14 天，約 264 次退件（未去重）：

| 類別 | 次數 | 佔比 | 誰的問題 |
|---|---|---|---|
| 問的題目與檔案的 json gate 不是逐字相同 | 95 | 36% | controller 重打時改寫；94 次裡 85 次改了說明，只差空白的約 0 次 |
| 沒看到四行白話 | 83 | 31% | 檢查方式本身（見 B） |
| 檔案裡的 gate 不能問（stage agent 寫的） | 40 | 15% | 內容：說明裡寫 `station-39` 這類編號 16 次、過長、報告漏列 TODO |
| gate-19 格式 | 27 | 10% | option one 9、option two 7、說明 6、問題句 3、header 2 |
| 沒有 json gate 區塊等 | 12 | 5% | A1 |
| 其他 | 7 | 3% | |

首次通過率，只算 stage gate：

| 期間 | gate 數 | 一次過 |
|---|---|---|
| 近 14 天 | 313 | 189（60%） |
| 11-10 | 34 | 10 |
| 11-11 | 41 | 5 |
| 11-12 | 11 | 1 |
| 11-13 | 14 | 0 |

11-10 到 11-13 合計 16/100。fankeel 這個 repo 的攔截紀錄（11-11 到 11-13）是：plain-unprinted 29、gate19-format 4、no-report 2、unchanged 1。現在的退件八成是白話這一類。

### 為什麼是這個 pick

- **(1) 白話由程式印**：這個檢查現在兩頭落空。65/77 次 model 沒印，8/77 次印了也讀不到，0/77 次退完補印。明確寫著「Print these lines in your reply」的退件訊息都沒用，所以候選 6（只補規則文字）對這一類無效。`systemMessage` 在 gate 路徑上已有先例：`hooks/gate.js:308`、`:504`、`:590`。
- **(2) 機械差異與抄錯由 hook 改**：大小寫、header 由 stage 和 route 就能算出（`stageWord` 在 `lib/handoff.js:292`，`gateHeader` 在 `:306`）。「看起來是在抄這個 gate」的判斷已經有了（`hooks/gate.js:635-636`），把那裡的 refuse 換成用檔案的 `questions` 送出即可。`updatedInput` 不帶 permissionDecision 改題目有先例（`hooks/gate.js:309-314`）；2026-09-20 的實測記錄是「題目確實被換掉，而使用者仍然自己選」（`docs/03-decisions/2026-09-20-survey-brain.md:24`）。
- **(3) 一次講完**：gate-23 已在 11-07 標成完成，但主 session 的路徑仍只回第一個錯（`hooks/gate.js:557`，`lib/handoff.js:361-363`），而且「沒有區塊」與格式檢查分兩段 return。
- **量法**：`lib/intercepts.js:130-147` 已有 plain-unprinted、not-word-for-word、gate19-format、no-report 等規則名，但沒有分母。gate 放行時補寫一筆，`node scripts/sessions.js --intercepts` 就能印首次通過率，不必掃 transcript。
- **先做 (1)**：它不靠 `updatedInput`，風險最低，單獨就該把數字從 16% 拉到八成上下。

會動到的檔案：

- `F:/ymlab/fankeel/hooks/gate.js`（`:415-431`、`:544-582`、`:637-641`、`:682` 附近）
- `F:/ymlab/fankeel/lib/handoff.js`（`:337-363`）
- `F:/ymlab/fankeel/lib/stages.js`（`:125`）
- `F:/ymlab/fankeel/lib/intercepts.js`、`F:/ymlab/fankeel/scripts/sessions.js`
- `F:/ymlab/fankeel/skills/fankeel/SKILL.md`（`:187`、`:461`）
- `F:/ymlab/fankeel/docs/90-agent/reference/enforcement.md`（`:96`）、`plain-language.md`
- `F:/ymlab/fankeel/tests/gate-plain.test.js`、`F:/ymlab/fankeel/tests/gate-format.test.js`

### 沒選的候選

- **候選 1（腳本產生 JSON）**：model 還是要把 JSON 貼進 tool call，而「從檔案照抄」正是失敗 94 次的動作。2026-11-05 的判決（`docs/90-agent/judgements/2026-11-05-gate-json-by-script.md:55-57`）量到機械錯只佔約 13%，選的是不做產生器。
- **候選 2（注入字面值）**：只救大小寫，約 5–7%。A2 現場路線中途改過，注入的值會過期。它留作 `updatedInput` 不可用時的退路。
- **候選 4（預檢指令）**：`scripts/gate-check.js` 已存在，但只查檔案，不查「白話有沒有印」和「問的與檔案是否相同」。它也靠 model 記得跑，Bash 非零結束同樣是紅字。
- **候選 6（維持現狀）**：見 (1)。

### 這個 pick 不解決的

- 內容類退件：說明裡寫 TODO 編號而不是標題、說明過長、報告漏列 TODO。近 14 天約 35–40 次，是 model 自己的用字，仍會退，只是變成一次列完。
- A1 那種完全沒寫區塊的情況：仍會退一次，hook 不能代寫報告。兩輪變一輪。
- C：不在 gate.js 範圍。建議另記一條 TODO，用同一招（開場時由程式印 orient 清單或 station 網址）。使用者自己也提過「乾脆印出 URL」。
- auto 權限模式：官方文件說沒有 permissionDecision 的改寫可能被拒，`hooks/title.js` 因此在 auto 模式不送 `updatedInput`。(2) 在 auto 模式要退回成「退件並一次列完」。
- 兩個 PreToolUse hook 同時回 `updatedInput` 不會合併（`docs/90-agent/todo/station-6.md:31`）。現在 AskUserQuestion 上只有 gate.js，之後不能再加第二個。
- 使用者改路線（`task.js route`）後，規則文字不會重新注入。

### 抽查結果

對得上的：

- `lib/stages.js:125`、`lib/render.js:167`、`lib/handoff.js:340-343`、`:361-363`
- `hooks/gate.js:382-431`、`:544-561`、`:637-641`
- `skills/fankeel/SKILL.md:187`、`enforcement.md:96`、`gate-29.md`、`gate-23.md`
- 樣本 `00e02e3b…jsonl:803`
- e84bab35 的 L266-284、SBIR transcript 的 262／263／279／285

對不上或要補充的：

- Trovara reader 說第 190 行的注入「沒有 stage 名、143／163 行有同樣文字」。實際上第 190 行寫的是 `approval: build`，143／163 行沒有那句。第二輪 reader 查出是第 254 行改了路線。
- 第一輪分佈 reader 說 9 次 option one 退件只有 2 次純大小寫。它把 `(Recommended)` 後綴也算成差異；照檢查的 `startsWith` 規則，`Go to plan (Recommended)` 實質上就是只差大小寫。9 次我沒有逐一驗。
- 判決 reader 首輪漏了 2026-11-05 那份，是我從 `gate-23.md:13` 看到後請第二輪補讀的。

### 沒查到或沒驗的

- 現行主機上，PreToolUse 的 `systemMessage` 會不會顯示在問題視窗上方、長什麼樣。官方未寫，所以放進 `ask human:`。
- `updatedInput` 改寫 questions 後視窗是否照樣顯示。只有 2026-09-20 的實測和 gate.away 的現行程式碼，沒有測試。建議 build 第一步先實測。
- 77／65／8／0 與 16/100 兩組數字來自 reader 的行內腳本，沒有存檔，我只抽查了樣本。日界線是 reader 假設的 UTC+8。
- 關卡網頁是否真的畫出四行。只看到 `hooks/gate.js:564` 的註解「from the same report the station reads」。
- 四行是否真的寫在 thinking 裡。紀錄裡的 thinking 是摘要，只能確定沒有 text 區塊。
- 沒有加進 context.md：這題是插問，與本任務（TODO 改寫）後面幾站無關。

網路查證的來源表在 `F:/ymlab/fankeel/.fankeel/build/task-20261113T004522/scratch/research-hook-capabilities.md`。

## 人類的回答

answered: 2026-11-13T01:19:22.414Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 關卡（每一站結束時問你要不要往下走的那個選擇題）跳出來之前，畫面上應該先有四行白話說明：做了什麼／結果／要你決定／還沒驗過或有風險。現在是 AI 自己打這四行，程式再翻對話紀錄檢查，翻不到就把問題退回去。紀錄顯示近 14 天這樣退了 77 次，退完之後 AI 沒有一次真的補印，第二次都是直接放行。pick 假設改成「程式自己把這四行印在問題上方」，印出來會是外掛提示（外掛程式自己加在畫面上的一行字，不是 AI 打的），可能是灰色小字，也可能要按一下才展開。這種外掛提示，在你的終端機上看得清楚嗎？ | 看得清楚，四行就由程式印 | 看得清楚，四行就由程式印 | 照 pick: |
decision: 照 pick:

