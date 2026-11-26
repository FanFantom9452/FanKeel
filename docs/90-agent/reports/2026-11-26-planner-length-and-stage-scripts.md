# planner 少寫字能不能省、各站有沒有適合 Code Mode 的腳本串（2026-11-26）

**一句話：兩件都不值得做。**

- **叫 planner 寫短一點**：plan 短了 39–51%，花費少 17%，但品質掉得更多（總分 16.8 對 21.5）。少掉的是事實，不是廢話：漏規則、程式碼不能跑、事先寫錯判定。
- **各站的腳本呼叫**：survey、build、verify、land 的 brain 和主 session 裡，連續、可以用一段腳本一次跑完的腳本呼叫，只占各站花費的 0.6–6%，合計約 2%。survey 是 $84 裡的 $1。

## 一、planner 少寫字

### 做法

- **題目**：沿用上一份（[2026-11-26-planner-brief-map.md](2026-11-26-planner-brief-map.md)）的三個 planner 題目：F memory、H tune、D card。
- **對照**：A 是原 brief，沿用上次的 A1、A2。D 是 A 加上一段字數限制（[evidence](evidence/2026-11-26-planner-length-and-stage-scripts/)）：
  - 每一步只放新增或改動的程式碼，不貼沒改的部分、不抄既有函式或測試檔；
  - 不用散文重述 spec 和 TODO，改用 path:line 引用；
  - 每個 task 的理由最多一句；
  - 目標全文 12,000 字以內，plan 規則照舊。
- **跑法**：跟上次相同，`claude -p --agent fankeel:fankeel-planner`，opus。每題每種 2 次。
- **評分**：每題 4 份打亂成 W–Z（[blind-key.json](evidence/2026-11-26-planner-length-and-stage-scripts/blind-key.json)），由 1 個 opus reviewer 評分。這次另外請它列出每份「實作者得自己重新查的東西」和「廢話」。

D 第一次跑時，brief 沿用 A 的 plan 路徑，6 次都寫到 A 的檔案上，等於先看過一份現成的 plan。那 6 次作廢，A 的 plan 從盲評備份還原後，D 重跑。

### 結果

| 題目 | brief | 平均 $ | plan 字數 | 輸出 token | 正確 | 完整 | 可建 |
|---|---|---|---|---|---|---|---|
| card | A | 1.45 | 35.5k | 22.2k | 9.0 | 8.0 | 4.0 |
| | D | 1.20 | 21.6k | 16.7k | 8.0 | 6.5 | 3.5 |
| memory | A | 1.12 | 14.5k | 16.7k | 7.5 | 8.5 | 4.0 |
| | D | 0.81 | 9.9k | 10.9k | 5.5 | 7.0 | 4.0 |
| tune | A | 1.94 | 39.3k | 26.7k | 9.0 | 10.0 | 4.5 |
| | D | 1.75 | 19.1k | 20.6k | 6.0 | 7.0 | 3.0 |
| **平均** | A | **1.50** | | | **8.5** | **8.8** | **4.2** |
| | D | **1.25**（−17%） | | | **6.5** | **6.8** | **3.5** |

D 的 6 次裡，只有 card 的一份跟 A 差不多。另外 5 份，評分者都點出實作者得自己重新查的東西：

- **tune**：一份的 `settle` 片段在 `'\n'` 中間斷了行，照抄就是語法錯誤；另一份漏掉 `checked` 規則，done 與回滾換個順序就會吃掉已經回報完成的修改，正是 tune-11 要修的那種資料遺失。兩份都沒有寫「tier 要單獨 commit」，Task 3 的範圍會被 `suite.js:600-604` 擋下。
- **memory**：一份事先寫好的 `why` 說兩條規則「same rungs, same order」，但第 5 階並不一樣，等於替它唯一要判的那一對寫錯了判定；同一份也漏了 `dedup-1.md:35` 要求的 slimmer 執行。
- **card**：一份的 `closingLines` 改法只給片段；design 要求每條路徑都有測試，它的 `cmdLand` 路徑卻沒有。

評分者也看到 A 裡確實有廢話：重述不會變的常數、整份 `.fankeel/suite.json` 照貼、每個測試檔「整個檔案」印兩次。只是一句「寫短一點」的指示，模型刪掉的不只是這些。

### 結論

不改 planner。省下的 17% 抵不過實作者要重查、或照錯的 plan 去做的代價。如果要動，得先列出評分者點名的那幾種廢話（重述常數、整檔照貼、重複的命令列），只針對它們下指示，再重量一次。這次沒有做。

## 二、各站有沒有固定照順序跑的腳本串

### 做法

- 範圍沿用前一份掃描：440 個主 session，加上其中 `fankeel:fankeel-brain` 類型的 subagent；brain 依派工描述與第一句 prompt 歸到各站。
- 「腳本呼叫」是一次模型呼叫裡只有跑 fankeel 腳本（`node …/scripts/X.js`）或 git 狀態指令（status、log、rev-parse、add、commit 等）。
- 連續 ≥2 次的腳本呼叫，可以用一段 REPL 腳本一次跑完，第 2 次起的花費算「可收掉」。
- 腳本：[stage.js](evidence/2026-11-26-planner-length-and-stage-scripts/stage.js)；輸出：[stage-scripts.txt](evidence/2026-11-26-planner-length-and-stage-scripts/stage-scripts.txt)。

### 結果

| 站 | 次數 | 總花費 | 腳本呼叫 | 可收掉（連續 ≥2） | 最常跑的腳本 |
|---|---|---|---|---|---|
| 主 session | 438 | $1815 | $337（18.6%） | $41（2.3%） | task.js、await.js、commit.js、ledger.js |
| build brain | 554 | $530 | $75（14.2%） | $8（1.4%） | ledger.js、git status、lenses.js、suite.js |
| plan brain | 27 | $104 | $14（13.9%） | $1（0.6%） | ledger.js、task.js、map.js |
| verify brain | 228 | $99 | $15（15.0%） | $2（1.9%） | suite.js、git log、docs-check.js |
| survey brain | 168 | $84 | $11（12.7%） | $1（1.7%） | todo.js、survey.js、task.js、context.js |
| land brain | 34 | $19 | $4（21.2%） | $1（6.1%） | suite.js、record.js、task.js |
| design brain | 16 | $14 | $1（5.1%） | $0（0.9%） | gate-check.js、task.js |
| audit brain | 13 | $6 | $1（11.9%） | $0（2.5%） | docs-check.js、gate-check.js |

（sonnet 等值。）

### 為什麼收不掉

- **腳本呼叫不少，但幾乎都是單獨一次，夾在讀檔和判斷中間。** survey 的流程是：跑 `todo.js` 看 TODO、讀幾份檔、跑 `survey.js`、再讀、跑 `context.js` 記事實。每次腳本的輸出都決定下一步讀什麼，所以連著出現的很少。
- **land 的比例最高（6.1%），但金額最小（$1）。** land 的 suite、record、todo-check 是事先知道的順序，可是 land brain 一共只花 $19。
- **主 session 的腳本呼叫最貴的是 `task.js`（$112）、`await.js`（$50）、`commit.js`（$45）。** `await.js` 是派工後在背景等 agent 回來的那一步（`scripts/await.js:4-10`）。每一次都是單獨一輪，前後是 agent 的回報和使用者的回應，Code Mode 收不掉；主 session 又多半在 Desktop，本來就開不了。

### 結論

survey 和其他各站，都沒有一段固定的腳本串大到值得為 Code Mode 寫分支。三份報告加起來的結論一致：fankeel 花錢在「讀了以後判斷」，不是在「照表操課跑指令」，而照表操課的部分已經包成腳本了。

## 限制

- planner 每格 n=2，一題一個評分者；但 D 在 3 題裡有 2 題被點名為明顯較差，方向一致。
- 三個題目的工作在量之前已經 build 完，plan 內容彼此接近。
- 各站分析只算 `fankeel-brain`；主 session 自己跑的站，沒有拆到各站。
