---
judged: 2026-11-10T14:06:43.869Z
model: fable 5.2
agent: fankeel-judge
task: "審查兩段外部 prompt（隱性狀態機、session 工具呼叫計時）並與 fankeel 比對，不融合"
session: e448b7c4-aa3f-4dab-b859-a91d8f0c7134
stage: survey
human: no
---

# record: docs/90-agent/judgements/2026-11-10-state-machines-time-waste.md

## Question

record: docs/90-agent/judgements/2026-11-10-state-machines-time-waste.md

# 75 — 第二輪：使用者的兩個回答落在選項外，pick 要不要改

html: yes

## Question

第一輪判決（上面的 record）pick 是「C 的縮小版，不選 D」：Prompt 2 收成 `scripts/sessions.js --waits`，Prompt 1 不收成 lens；兩段本次只列 TODO 候選、不實作。判官問了使用者兩題，兩個回答都在選項外：

1. 「這個量測你想要常駐，還是量這一次就夠？」→ 使用者答：**「可能之後會用到? 我不太確定」**
2. 「『離開／回來』的狀態，在你的畫面上出過錯嗎？」→ 使用者答：**「最近有發生 VERIFY 回 BUILD 的時候 卻 GATE 問我 但是我前面確實用離開」**

使用者選了「帶我的回答重問判官」，沒有補充。

請回答：

- **第 1 題**：使用者不確定之後會不會用。在「量一次（B）」與「`--waits`」之間，有沒有一個讓「之後要用時很便宜」但現在不養一段程式的形狀（例如把第一輪 reader 的分類規則與算法存成 reference 或 TODO 的完成條件），還是 `--waits` 本身已經夠小？給一個 pick。
- **第 2 題**：第一輪說「找不到歸因到 away 欄位的 bug」，現在使用者給了一個實例：**任務在 verify 退回 build（stage 重入）時，使用者之前已經選了離開（away／leaving），gate 卻仍然出來問他**。請派 reader 讀程式找出原因：
  - `task.js stage` 從 verify 回 build 時，`leavingAt`、`awayAt`、`preanswer`、`stopped` 會不會被清掉或不被認得（`lib/registry.js:779-802` 的 setter 與 clearAway、`scripts/task.js:922-977` 的 stage 移動）。
  - `task.js away` 預答的是「這站起每一站」：重入一個已經走過的站（build）時，預答名單是否只看「之後的站」，因而漏掉往回走的站。
  - gate 判斷（`hooks/gate.js:174` 只讀 leavingAt、`lib/stop.js:97`、`hooks/compact.ts:171` 只讀 awayAt、`lib/handoff.js` 的 pending 讀取）在重入情形下各自的判讀。
  - 有沒有現成的測試涵蓋「away 之後 verify→build 重入」；沒有的話，說明會失敗的那個測試長什麼樣。
  - 若能從 transcript 或 registry 找到這次實際發生的紀錄（`C:/Users/user/.claude/projects/F--ymlab-fankeel/*.jsonl`、`.fankeel/sessions/*.json`，找 verify 之後 `task.js stage build` 且之前有 `task.js away` 的 session），附上 path:line。
  - 結論：這是 away 欄位分散造成的（支持第一輪的候選 5，把 away 收成一個推導函式），還是 route 重入的另一個 bug（第一輪候選 4 那一類），或兩者都是。給出可開的 TODO 標題與完成條件（含一個會失敗的測試）。

仍然**不實作、不改 code**；只判斷、找原因、寫 TODO 候選。

### Options

- **P1. 維持第一輪 pick**，只把 away 候選升為正式 TODO。
- **P2. 第 1 題改成 B（量一次，把算法存檔備用）**，away 升為正式 TODO。
- **P3. 第 2 題是 route 重入的 bug，不是 away 欄位分散**：開重入 bug 的 TODO，away 收斂仍留候選。
- 或你提出別的組合。

## Background

- 第一輪判決全文：`docs/90-agent/judgements/2026-11-10-state-machines-time-waste.md`（含實測表、狀態清點表、TODO 候選 1–5）。
- 11-04 survey 判定把 away 改成狀態機屬架構級：`docs/90-agent/records/task-20261104T200130/survey.md:59`；11-05 決定保留欄位：`docs/03-decisions/2026-11-05-away-entrance.md:8`。
- 09-02 報告的 route 問題：`docs/90-agent/reports/2026-09-02-process-state-review.md:72-92`（重入時 clock 多算等三項未修）。
- profile 說明：`gate.away` — 答「要離開，後面的站自己過」就把這站起每一站都預答（同 task.js away），硬停在人不在時被拒絕並排隊；硬停內建四類：push、delete、merge、launch。
- 本 task 的已驗證事實：`.fankeel/build/task-20261110T131634/context.md`。

## Paths to read

- `F:/ymlab/fankeel/lib/registry.js`、`scripts/task.js`、`hooks/gate.js`、`lib/stop.js`、`hooks/compact.ts`、`lib/handoff.js`、`lib/stages.js`
- `F:/ymlab/fankeel/tests/` 裡與 away、preanswer、stage 重入相關的測試
- `F:/ymlab/fankeel/docs/03-decisions/2026-11-05-away-entrance.md`
- transcripts 與 `.fankeel/sessions/*.json`（只讀）

## What counts as an answer

- 第 2 題找到原因要附 path:line，並說明是推論還是重現過（reader 可在暫存目錄跑既有 node --test，不改 repo）。
- 給一個 `pick:`，與可開的 TODO 標題、完成條件。

## Answer shape

七個欄位（`ask human:` 最後），然後 `## 白話`（600 字內，繁體中文），然後 `## Summary`。

## Answer

pick: P2 的第 1 題 + P3 的第 2 題 — `--waits` 現在不寫程式，把算法存進一筆擱置 TODO；第 2 題是「預答只認往前走」的 route 回頭 bug，開正式 TODO；away 收成推導函式維持候選。
why: 實例找到了：session cef42791（0.198.0，11-10）在 plan gate 選「全部預答」，之後 `Verify -> Build` 那題照樣開給人，等了約 552 秒（`.fankeel/sessions/cef42791-f223-4048-8318-4701aa328925.json` 的 gates[10]、gates[13-14]、waited.verify）。
原因（讀程式推論，未重現）：`isGate` 只認「選項一含下一站名」的題目，verify 的下一站是 land，`Back to Build (Recommended)` 排第一就不算這站的 gate，`preanswerFor` 回 null（hooks/gate.js:289-301、:195-196）；verify skill 的紅 gate 正是這個順序（skills/fankeel-verify/SKILL.md:81）。
不是 away 欄位分散：那次 leavingAt／awayAt／stopped 沒被寫過，「全部預答」走 `setPreanswer` 只寫 preanswer（lib/registry.js:829-835）；清點也找不到因讀哪個欄位而在重入時變樣的地方。trace reader 把「使用者打字清掉離開」排第一，紀錄不支持，改採它排第三的原因。
同類第二個洞（推論，未跑）：`awayAnswers` 只切現在這站之後，在 verify 離開就沒有 build 的預答（lib/registry.js:857-861）。
`--waits` 約 90–110 行，外加一次升版與完整 suite；TODO 內文 15–25 行、只動 .md 不必升版（lib/release.js:34-35）；使用者不確定會用。
would flip if: 使用者指的是另一次，當時 leavingAt 有寫、而他中途打過字（`clearAway` 照設計清掉離開）— 第 2 題就變成「照設計」，只需補文件。
之後一個月內真的又要量一次等待時間 — `--waits` 的 TODO 由擱置轉 ready。
unread: `.fankeel/build/task-20261110T131634/context.md`（三條已內嵌）；cef42791 的 transcript（已刪，只剩 registry 紀錄）；`stationAnswers` 內部；docs grep 約 10 行過長被略過（profile.md:70/72/76、registry.md:32 等）；hook 在重入後的實際輸出沒跑成（reader 的重現腳本被 guard 擋下）。
delegated: opus — scripts/task.js、lib/registry.js、lib/stages.js、hooks/gate.js、hooks/resume.js、hooks/inject.js；sonnet — lib/stop.js、hooks/compact.ts、lib/handoff.js、lib/guard.js、hooks/guard.js 與顯示端（grep）；opus — tests/gate-preanswer.test.js、task-away.test.js、away-leave.test.js、away-leaving.test.js、away-hold.test.js、gate.test.js、tests/tmp.js（並跑這五個 away 測試檔，36 過 0 敗）；sonnet — `C:/Users/user/.claude/projects/F--ymlab-fankeel/*.jsonl`（417 檔，grep）、`.fankeel/sessions/*.json`；sonnet — docs/90-agent/judgements/2026-11-10-state-machines-time-waste.md、docs/03-decisions/2026-11-05-away-entrance.md、docs/90-agent/reports/2026-09-02-process-state-review.md:72-92、docs/90-agent/records/task-20261104T200130/survey.md:59；sonnet — scripts/sessions.js、lib/detail.js、tests/sessions.test.js、lib/release.js、docs/01-guide/development.md:259-300、scripts/todo.js、lib/todo.js、docs/90-agent/todo/agent-1.md。
checklist: 1 task.js 的 away 與 stage — answered；2 registry 的 preanswer 存取 — answered；3 stages.js 的 route — answered；4 gate.js 的分支 — answered；5 stop.js、compact.ts — answered；6 handoff.js — answered；7 tests 有無涵蓋 — answered（沒有）；8 重現 — not answered（只跑出「欄位在 verify→build 不變」，hook 輸出沒跑成）；9 實際紀錄 — answered（registry 有，transcript 已刪）；10 away-entrance 決策 — answered（對回頭隻字未提）；11 第一輪判決 — answered；12 09-02 報告與 11-04 survey — answered；13 `--waits` 大小與存放處 — answered。
ask human: nothing

## 白話

量等待時間的功能現在不寫，只把做法記成一筆待辦；你遇到的「退回 build 還被問」是真的程式漏洞，開一筆正式待辦去修。
你遇到的事像這樣：出門前交代管家「之後每一關都照建議的走」，管家卻只認得第一行寫著「往下一關」的單子。驗收那關送來的單子第一行是「退回上一關重做（建議）」，管家就當它不是關卡單，照樣打電話問你。
紀錄裡找到了這一次：11 月 10 日「TODO 全表盤點」那個任務，你在計畫那關選了「全部預答」，後來「Verify → Build」那題還是等了你大約 9 分鐘。
這跟「離開」的幾個記號分散無關，那次那些記號根本沒被寫到，所以把記號收成一處仍只是候選。
量等待時間：你不確定會再用，寫成功能要一百行左右，還要升一次版、跑整套測試；記成待辦只要二十來行字，哪天要用照著做就行。
原因是讀程式加讀紀錄推出來的，實際重跑沒有成功。

## Summary

專案根目錄 F:/ymlab/fankeel，以下路徑都相對於它，程式行號是 HEAD ac722854a（0.200.0）。

### 一、找到的那一次

transcript 裡沒有任何一次 `task.js away` 的實際呼叫，也沒有任何一次選了「要離開，後面的站自己過」；被選過的「要離開」只有 10-19 三次壓縮題的「要離開，先壓縮」（evidence reader）。吻合使用者描述的是 registry 紀錄 `.fankeel/sessions/cef42791-f223-4048-8318-4701aa328925.json`，任務「TODO 全表盤點」，版本 0.198.0，路線 survey、plan、build、verify、land。它的 transcript 已刪，專案資料夾只剩 `cef42791-….desktop-released.json`。

這份紀錄的 `gates` 清單是我自己直接讀的（evidence reader 沒開到這一欄）。時間由紀錄的時鐘換算，是約略值。

| 約略時間 (UTC) | 站 | 發生什麼 | 紀錄欄位 |
|---|---|---|---|
| 08:14 | plan | 「預答」題選了「全部預答：每站走標 Recommended 的那一項」 | gates[10] |
| 09:08 | verify | 題目 `Verify -> Build｜…commit 守門有 $() 繞過，要回 build 修嗎？`，選項依序 `Back to Build (Recommended)`、`Stay in Verify`、`Go to Land`、`暫停`；最後答案是 `Back to Build (Recommended)` | gates[13]、gates[14] |
| 09:08–09:18 | verify | 這一站的 gate 等待累計 551,815 ms | waited.verify |
| 09:18 | build | 第二次進 build | moves[4] |
| 09:32 | build | `Build -> Verify` 被預答（Go to Verify） | preanswered.build |
| 09:37 | verify | `Verify -> Land` 被預答（Go to Land） | preanswered.verify |

- `waited.verify` 是整站累計。第二次 verify 的 gate 是被預答的（記號蓋在題目紀錄後 408 ms），所以約 551 秒屬於 `Verify -> Build` 那一題。這是推論。
- 這份紀錄沒有 `leavingAt`、`awayAt`、`stopped`，當時 profile 的 `gate.away` 與 `gate.station` 都是 off。
- 所以使用者說的「用離開」，最可能是 plan gate 上的「全部預答」（題目問的是「要在你不在的時候自己作答嗎」）。這一點無法由檔案證實。
- 同一任務在 build 還有兩題中途問題（重啟 station、週報標題）也開給了人。那不是站的 gate，照設計不預答。
- `gates` 裡每道站 gate 都記了兩筆，第一筆沒有答案；原因沒查。

### 二、原因鏈

以下每一行我都抽查過原文。

1. 「全部預答」走 `task.js preanswer`（scripts/task.js:1813-1820），`setPreanswer` 只寫 `preanswer`，不寫 `leavingAt`（lib/registry.js:829-835）。
2. `preanswerFor` 查到 `answers[verify]` 後，還要 `isGate` 承認這題是這站的 gate（hooks/gate.js:192-196）。
3. `isGate` 取 `nextStage(verify)`，在這條路線上是 land，要求選項一的標籤含 `land`（hooks/gate.js:296-300）。`Back to Build (Recommended)` 不含，回 null，`preanswerFor` 跟著回 null。
4. `emit` 沒拿到預答；`holdsForAway` 只看 `leavingAt`，那次沒寫，所以不擱置（hooks/gate.js:173-177、:225），題目照常開給人。
5. 既有測試只鎖住「Go to Land 排第一、Back to Build (Recommended) 排第二」的順序（tests/gate-preanswer.test.js:77-82、:110-112）。verify skill 寫的紅 gate 順序是 Back to Build 在前（skills/fankeel-verify/SKILL.md:81）。11-06 的 session 5d0f1b0f 用的是前一種順序，所以當時 0.5 秒就被預答。

若使用者走的是真的「要離開」（`leavingAt` 有寫），同一個 `isGate` 落空會變成 HOLD（hooks/gate.js:225-226）：題目寫成文字、回合結束、人回來再問。工作一樣停在那題，根因相同。

### 三、brief 逐項

- **stage 移動會不會清欄位**：不會。`cmdStage` 經 `stampEntry` 只寫 stage、clock、moves（scripts/task.js:943-977、lib/registry.js:611-633，trace reader 讀到）。tests reader 在暫存目錄跑出 `leavingAt` 與 `preanswer.answers` 在 verify→build 前後不變。清欄位的只有使用者打字（hooks/inject.js:372，`clearAway` 留著 preanswer）與 `task`、`down`（scripts/task.js:1115-1117、:1384-1385）。
- **預答名單**：`awayAnswers` 是 `route.slice(indexOf(stage))`，只含現在這站與之後的站（lib/registry.js:857-861）。兩個入口都帶當下的 stage（scripts/task.js:1836、hooks/resume.js:67）。在 verify 離開就沒有 build；被預答退回 build 後，build 的 gate 會被 HOLD。預答不是用過即刪，`markPreanswered` 只是加記號（lib/registry.js:840-846）。
- **各處判讀**（census reader）：
  - hooks/gate.js:174 只讀 leavingAt，決定擱置。
  - lib/stop.js:97 只讀 awayAt，放行回合結束。
  - hooks/compact.ts:170-171 只讀 awayAt，強制壓縮。
  - lib/handoff.js:78-94 以站名加圈數為鍵，第二圈是 `build-2`，不重讀前一圈。
  - 沒有任何一處因為讀哪個 away 欄位，而在第一次與第二次進 build 時行為不同。
- **測試**：沒有任何測試做「離開或預答 → verify → 回 build」。隔離方式是 tests/tmp.js:27-31 的暫存目錄，加 `--root`、`CLAUDE_CONFIG_DIR`、`CLAUDE_PROJECT_DIR`。
- **結論**：是 route 回頭那一類（與第一輪候選 4 同家族：程式假設路線只往前），不是候選 5 的欄位分散。候選 5 多一條旁證但不升格：「全部預答」與「要離開」兩個入口寫的欄位不同，使用者把兩者都叫「離開」。
- **決策文件**：docs/03-decisions/2026-11-05-away-entrance.md:8、:16、:18 只承諾「這站起每一站」，對回頭隻字未提。brief 說「保留欄位」在該頁 :8，實際出自 survey.md:59，:8 寫的是一個入口同時寫 leavingAt 與預答。09-02 報告三項（:79 clock、:84 note/next、:88 route 名）都沒提預答。

### 四、可開的 TODO

**TODO A（ready，bug）：預答認不得「Back to Build」排第一的 verify gate，退回 build 時照樣問人**
- 來源：第一節的 cef42791 紀錄。
- 會失敗的測試，放 tests/gate-preanswer.test.js，仿 :77 那則：
  - seed：stage verify，route survey、plan、build、verify、land，`preanswer.answers.verify = 'Recommended'`。
  - verify.md 的 `json gate` 題目是 `Verify -> Build | …`，選項依序 `Back to Build (Recommended)`、`Stay in Verify`、`Go to Land`、`暫停`。
  - 斷言：`permissionDecision === 'allow'`，`updatedInput.answers` 等於 `{題目: 'Back to Build (Recommended)'}`，`preanswered.verify.label` 相同。
  - 今天的結果（推論）：輸出空字串，照問。
- 開工前先定：預答自動走 Back to Build 的圈數上限。docs/90-agent/records/2026-11.md:865 記過「預答 gate 無人看著跑了五輪」。
- 完成條件：上面那則先紅後綠；五個 away 測試檔 36 則維持全綠；skills/fankeel-verify/SKILL.md:81 的紅 gate 順序與 `isGate` 認得的形狀一致。

**TODO B（decision）：在 verify 離開後被退回 build，build 的 gate 沒有預答**
- 會失敗的測試，放 tests/task-away.test.js：
  - 步驟：`start --route plan,build,verify,land`、`stage build`、`stage verify`、`away`、`stage build`，在 build-2.md 寫一道合法的 `Build -> Verify` gate 後問它。
  - 斷言：allow，答案 `Go to Verify (Recommended)`。
  - 今天的結果（推論，未跑）：deny HOLD。
- 要決定的事：「這站起每一站」要不要包含回頭會再進的站。
- 完成條件：決定寫進 2026-11-05-away-entrance.md，測試照決定鎖住。

**TODO C（decision，擱置）：sessions.js --waits，要用時再做**
內文存算法：
1. 每個 `tool_use` 記 id、工具名、指令、timestamp；以 `tool_result` 的 `tool_use_id` 配對，等待等於兩個 timestamp 相減。配法同 lib/detail.js:689-705，但另寫函式，不動 `gateWaitsOf`（它的輸出進 `spansOf`，改了會動到既有時間計算）。
2. 指令照第一輪判決 :277-291 的 11 條正規式分類，先中先算。
3. 前景呼叫封頂 15 分（判決 :193）；背景指令用 task-notification 補回，通知時間是送達時間（:235、:246）。
4. 等人（AskUserQuestion）另列；輸出時數、次數、中位、p90，首行印涵蓋起訖。
- 完成條件：假紀錄測試（三筆前景、一筆背景、一筆等人）的輸出與手算一致，仿 tests/sessions.test.js:139-191；第一輪那批 transcript 若還在，總量對得上第一輪表的量級（約 52.4 h、suite 佔 34.9%）。

### 五、第 1 題為什麼不現在做

| | 現在做 `--waits` | 存成 TODO C |
|---|---|---|
| 大小 | 程式 45–60 行、測試約 40 行、說明 5–10 行 | 內文 15–25 行 |
| 落地成本 | 非 .md 有變動就被要求升版並重跑測試（lib/release.js:34-37） | 只動 .md，不必升版（lib/release.js:34-35） |
| 之後要用 | 直接跑 | 照內文寫一次，約一個 build task |

- 量測第一輪已做過一次，表在判決 :175-244，不必再量。
- 缺的是做法：當時的腳本沒留下（判決 :171「不落地的行內腳本」），docs reader 判定單憑那頁重做不了。缺的有 id 配對與去重、背景指令怎麼認、subagent 檔怎麼走。所以要補的是 TODO C 的內文。
- 不放 reference：21 頁裡沒有合適的家，新頁是否要過 docs-check 沒驗。TODO 內文是自由文字，ready 與 decision 必須有「完成條件：」一行（scripts/todo.js:53-55）。

### 六、沒查到與要處理的

- hook 在重入後的實際輸出沒跑出來。tests reader 第一版腳本的題目格式不對，修正版與清理都被 guard 擋下。所以原因是「讀程式加紀錄的推論」，不是重現。
- 暫存目錄 `C:\Users\user\AppData\Local\Temp\fk-away-repro-4ewQnc` 還留在磁碟上。reader 的刪除被 guard 拒絕，我沒有代為刪除，請自行移除。
- 已寫進 `.fankeel/build/task-20261110T131634/context.md` 三條（第 4–6 條）：`isGate` 的往前假設、`awayAnswers` 的切法、預答測試只涵蓋一種選項順序。

```chartroom
{"chartroom":1,"title":"預答之後 Verify -> Build 為什麼還問人","root":"main"}
{"view":"main","title":"預答之後 Verify -> Build 為什麼還問人","dir":"LR"}
{"node":"n1","in":"main","label":"plan gate 選「全部預答」：只寫 preanswer，不寫 leavingAt"}
{"node":"n2","in":"main","label":"verify 送出 Verify -> Build，選項一是 Back to Build (Recommended)"}
{"node":"n3","in":"main","label":"isGate：選項一沒有下一站名 land，不算這站的 gate"}
{"node":"n4","in":"main","label":"preanswerFor 回 null；leavingAt 沒寫，不擱置"}
{"node":"n5","in":"main","label":"題目開給人，等約 552 秒"}
{"node":"n6","in":"main","label":"回 build 第二圈：Build -> Verify、Verify -> Land 都被預答"}
{"node":"fix","in":"main","label":"TODO A：讓退回的 gate 也被認得，先寫會紅的測試"}
{"edge":"e1","in":"main","from":"n1","to":"n2","label":"build 第一圈之後","arrow":"end"}
{"edge":"e2","in":"main","from":"n2","to":"n3","label":"hooks/gate.js:296-300","arrow":"end"}
{"edge":"e3","in":"main","from":"n3","to":"n4","label":"hooks/gate.js:195-196","arrow":"end"}
{"edge":"e4","in":"main","from":"n4","to":"n5","label":"hooks/gate.js:225","arrow":"end"}
{"edge":"e5","in":"main","from":"n5","to":"n6","label":"使用者選 Back to Build","arrow":"end"}
{"edge":"e6","in":"main","from":"n3","to":"fix","label":"根因","arrow":"end"}
```

相關檔案：
- F:/ymlab/fankeel/hooks/gate.js
- F:/ymlab/fankeel/lib/registry.js
- F:/ymlab/fankeel/tests/gate-preanswer.test.js
- F:/ymlab/fankeel/tests/task-away.test.js
- F:/ymlab/fankeel/skills/fankeel-verify/SKILL.md
- F:/ymlab/fankeel/.fankeel/sessions/cef42791-f223-4048-8318-4701aa328925.json
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-10-state-machines-time-waste.md
