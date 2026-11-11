---
judged: 2026-11-11T14:06:44.577Z
model: fable 5.2
agent: fankeel-judge
task: "離開後工作流強化：攔截盤點與預答規則（away-9、gate-29）"
session: d3c73efb-00cc-47de-a80c-7fb2898fa905
stage: survey
human: yes
---

# 判官 brief：攔截盤點與「plan 後全部預答」的工作流

## Question

# 判官 brief：攔截盤點與「plan 後全部預答」的工作流

task: task-20261111T131810（離開後工作流強化：攔截盤點與預答規則）
相關 TODO：「離開後自動工作流不被誤攔截」（away-9，ready）、「預答與 gate 要程式強制」（gate-29，decision）

## Question

使用者要的工作流：survey 與 design 兩站人在場、進入心流快速定義問題；plan 站看一下任務沒問題，之後 build → verify → land 全部走預答的 (Recommended) 選項，人不在也不被 hook／mod 攔截卡住。

要判的是兩件事，收斂成一個 pick：

1. **攔截盤點（事實）**：走過 `C:\Users\user\.claude\projects\` 底下真實專案的 session transcript（主要是 `F--ymlab-fankeel`（162 個 .jsonl）與 `F--ymlab-SBIR-ProjectWorkspace`（92 個），連同各自的 `<session>/subagents/*.jsonl`；略過 `*Temp*`、`*bench*`、`C--ils-blind-*` 這類測試目錄），找出每一次被 fankeel 的 hook 攔下的 tool call：PreToolUse 回 deny、ask（硬停）、Stop hook 的 block、gate.js 拒絕 AskUserQuestion、gate-write 拒寫等。分類：哪個 hook、哪條規則（lib/guard.js 的規則名或 reason 字首）、真陽性還是誤攔、在場或 away/預答期間、等了多久（ask 到下一個 tool_result 的秒數）。mod 的攔截也查（hooks/mod.ts），若 mod 實際沒載入就寫「無」。
   2026-11-10 已掃過 6 個 session 31 次硬停（away-7），之後修了 docker --rm、.exe、merge-base、引號內 push 四種誤判（commit 563a0809c、332ed2303）——以那次之後的資料判斷誤判還剩多少。
2. **規則與工作流設計**：依盤點結果，選定讓上面那個工作流成立的做法。

## Options

- **A. 只修誤判樣式**：依盤點把剩下的誤攔規則一條條修掉，預答與 gate 流程不動。
- **B. plan 關卡就是交出方向盤的點**：plan 關卡選項一改成「Go to Build — 之後全部走 Recommended」，把預答題併進關卡（gate-29 待決問題）；build 起所有站的關卡與站內題（hands 題）都取 Recommended；不可逆的 push／刪除／merge／launch 一律排進收工腳本佇列（沿用 away 的 queued.sh，docs/03-decisions/2026-11-06-away-queue.md），人在不在都不停；加上程式強制換站順序（gate-29）；外加 A 的誤判修正。
- **C. B 再加持續的攔截日誌**：guard／gate／stop 每次 deny、ask、block 都 append 一行到 `.fankeel/build/intercepts/<date>.jsonl`（仿 hooks-2 的 timing 檔：at、session、stage、hook、rule、指令摘要前 200 字、decision、preanswer/away 狀態），station 或 stop.js 摘要誤攔；以後不用再請判官翻 transcript。
- 判官可以提出別的組合，但要收斂成一個。

## Background

- 現況查到的（controller 已讀）：`.fankeel/build/timing/*.jsonl` 只有 {at, session, hook, ms, activeSessions, registryEntries}，不記決定也不記指令；離開期間 registry 的 stopped 清單記硬停，回來變 queued.sh；mod 路線在 mod-1 決定不往下做（rollout 旗標）。
- gate-29 記的實際錯誤：預答題問錯時機（剛進 plan 就問）；使用者以為全部預答就沒有關卡，但 plan 關卡與 build 的 hands 站內題照問；gate.js 讀不到同則訊息裡 tool call 前印的 plain 四行而拒絕；換站步驟全靠模型記。
- 已有決定頁：docs/03-decisions/2026-11-03-preanswered-gate.md、2026-11-05-away-entrance.md、2026-11-06-away-queue.md、2026-10-19-no-unattended-gate.md（曾決定不做無人值守代答，之後 away 又做了——判官要看兩者現在是否矛盾）。
- 判決：docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md、2026-11-10-state-machines-time-waste-rejudge.md。
- 使用者另外要決定的兩題（判官給建議即可，放進 ask human 也可）：預答期間 hands 類站內題是否也直接取 Recommended；人在但沒盯著時，硬停是排隊還是照問。

## Paths to read

- lib/guard.js、hooks/guard.js、hooks/gate.js、hooks/gate-write.js、hooks/stop.js、hooks/mod.ts、lib/registry.js（leave/awayAnswers/setStopped）、lib/timing 相關（grep `timing/`）
- skills/fankeel/SKILL.md 的受控站與預答段、skills/fankeel-plan/SKILL.md 的關卡段
- docs/90-agent/todo/away-7.md、away-9.md、gate-29.md、gate-22.md、gate-13.md
- 上面列的決定頁與判決
- transcript：上面兩個專案目錄。讀法：可用 `node scripts/conversation.js` 或直接 grep jsonl 裡 `permissionDecision`、`"deny"`、`"ask"`、`decision":"block"`、hook 的 reason 字樣（例如「預答」「硬停」「已排隊」「does not match」「plain」）。

## What counts as an answer

- 一張攔截表（可寫成檔案，路徑放進 Summary）：每列 session 前 8 碼、日期、hook、rule、指令摘要、真陽性／誤攔、在場／away、等待秒數；外加依 rule 彙總的計數與誤攔率，並分出 11-10 修正前後。
- 盤點涵蓋多少 session（實際讀了幾個、略過幾個及原因）——不要宣稱 200 而只讀 20。
- pick 選一個選項，說明哪個數字決定了它；列出要改的檔案與每個改動的完成條件（可失敗的測試敘述）。
- 指出 2026-10-19-no-unattended-gate 與 away／預答設計是否需要更新決定頁。

## Answer shape

七個欄位（`ask human:` 最後），再 `## 白話`（≤600 字，繁體中文），再 `## Summary`（任意長度，含攔截表或其路徑、彙總、改動清單）。

inflight: unlimited

## Answer

pick: 第三個選項——在 plan 關卡交出方向盤（之後各站關卡與站內題走 Recommended、收不回來的動作不分在場一律排進收工佇列、換站順序由程式擋），加上修掉剩下的 11 種誤判樣式，再加每次攔截記一行的日誌。落地順序：日誌 → 誤判 → 交棒。
why: 修正後 37 小時內仍有 282 次攔截、88 次誤攔（獨立複算 192 次、77 次）；硬停詢問 40 次裡 31 次誤攔（複算 32 裡 26），誤攔率從修正前 29/58 升到 31/40，修正當天新加的 rules 規則 4 次全誤攔，只修樣式追不完。
  現存紀錄 127 次詢問全被核准、0 次拒絕；最久一次等 35,951 秒（約 10 小時），那條指令只是含 Start-Sleep 的誤判。問人沒擋下過任何事，只換來等待，所以交棒後改排隊。
  預答後仍有 55 題等人（build 關卡 14、verify 關卡 8、build 站內 16、land 站內 5），合計約 6 小時；14 個預答 session 有 4 個把預答題問在 plan 關卡之前。所以預答併進 plan 關卡、站序由程式擋。
  要日誌的理由：fankeel 專案有 120 個 session 的 transcript 已被釋出刪除，盤點途中又少一個（ad5edafe），11-09 排隊的 6 條指令只剩 queued.sh 可查；兩位讀者同一批檔案數出 88 與 77，其中一位回報「離開排隊 0 次」與 queued.sh 不符。
  10-19 決定頁第 8 行「宣告離開時 gate 仍然要問人」字面上已被 11-05 的 away 推翻，只靠 11-03 第 24 行的區別維持一致；不論選哪個都要補狀態，選這個還要新開一頁並修訂 11-03、11-06。
would flip if: 找到任何一次使用者拒絕硬停詢問的紀錄（現在 0／127），人在場時就該照問，排隊只限無人。
  若 host 之後會保留 transcript，或日誌讓 hook 單次超過 lib/timing.js 的 2 秒慢線，日誌那一塊拿掉，退成第二個選項。
unread: 具名路徑都由讀者讀過。讀不到的：fankeel 專案 120 個只剩釋出標記的 session；盤點後才消失的 ad5edafe（引用它的行無法複核）；lib/render.js 的關卡標籤沒有讀者讀。
delegated: 兩個專案 transcript 目錄全部 .jsonl 含 subagents 與 7 個 worktree 目錄（opus，全表）；同一批 transcript 的修正後視窗與重放（opus）；同一批 transcript 的提問等待與 scripts/sessions.js（sonnet）；lib/guard.js、hooks/guard.js、tests/guard*.test.js（sonnet）；hooks/gate.js、hooks/gate-write.js、hooks/stop.js、lib/hook.js（sonnet）；hooks/mod.ts、hooks/hooks.json、.claude-plugin/plugin.json、lib/registry.js、lib/timing.js、lib/station.js（sonnet）；skills/fankeel/SKILL.md、skills/fankeel-plan/SKILL.md、skills/fankeel-build/SKILL.md、skills/fankeel-verify/SKILL.md、skills/fankeel-land/SKILL.md、lib/stages.js（sonnet）；docs/90-agent/todo/ 的 away-7、away-9、gate-29、gate-22、gate-13、speed-7、speed-8、speed-9、hooks-2、mod-1 與 reports/2026-11-11-build-parallelism.md（sonnet）；docs/03-decisions/ 四頁與 docs/90-agent/judgements/ 兩頁（sonnet）；ask human 冷讀（sonnet）。
checklist: 1 全表盤點——answered（表已產出，但沒寫到指定路徑，見 Summary）；2 修正後獨立複算與重放——answered；3 預答後仍被問的題數與等待——answered（ad5edafe 那幾行無法複核）；4 guard 規則與修正 commit——answered；5 gate、gate-write、stop——answered；6 mod、registry、timing——answered（mod 是否在執行期載入未驗證，攔截紀錄為無）；7 skills 的關卡、預答、hands——answered（關卡標籤在 lib/render.js，未讀）；8 TODO 五頁——answered；9 決定頁與判決——answered；cold read: 重寫一次。
ask human:
  - q: 你在 plan 關卡選了「開始 build，之後都照建議項走」之後，build 中途冒出來的問題（例如「這一步要你親手操作，現在做還是晚點做」）要不要也由它自己選建議的那一項？
    option: 中途的問題也自己選建議項；要你親手做的事一律記到收工清單（工作結束時列給你一次勾選的待辦），最後一起做 (assumed)
      pro: 你離開後 build 不會再停在某一題等你回來。
      con: 要你親手做的事會全部堆到最後；中間若有步驟得等它，那一步會先跳過並記在清單上。
    option: 中途的問題照舊停下來問你，只有一站做完換下一站的那一題自己過 → 一樣在 plan 關卡交出去、收不回來的動作一樣記清單、一樣加攔截紀錄，但中途問題不自動作答
      pro: 計畫沒寫到的做法，每一個你都親眼看過才放行。
      con: 你不在時 build 仍會停下來等；過去預答後 build 中途這樣停了 16 次，每次約等一分多鐘，最久近十分鐘。
    option: 只把「要你親手做的事」移到最後，其餘中途問題照問 → 一樣在 plan 關卡交出去，但中途只有「親手做」那一種問題不再停
      pro: 最常見的那種停頓消失，其他沒料到的狀況仍由你決定。
      con: 遇到計畫沒寫到的狀況，它還是會停下來等你回來。
    reason: 紀錄只能告訴我它停了幾次、等了多久；你願意放手到哪一步，沒有任何檔案寫著。
  - q: 在 plan 關卡交出去之後，如果你其實還坐在電腦前，遇到收不回來的動作（推送到遠端、刪檔、合併分支、開啟外部程式）要當場跳出來問你，還是照樣記到收工清單、最後一次看？
    option: 不管你在不在都記到收工清單，收工時一次勾選要執行哪些 (assumed)
      pro: 工作不會因為等你按一下核准而整段停住。
      con: 你就算在場也不會被當場詢問，要到收工才看到這些動作；需要它們的步驟會先繞過去。
    option: 你最近五分鐘內有打字就當場問，否則記到清單 → 做法相同，另外加一條「五分鐘內有輸入就當場問」的判斷
      pro: 你盯著的時候可以當場放行，不必等到收工。
      con: 你打完字就起身的話，接下來五分鐘內跳出的詢問會一直等到你回來；過去有一次這樣的詢問等了將近十小時。
    option: 只有你明講「我要離開」才記清單，其餘時候當場問（今天的規則就是這樣） → 做法相同，但記清單要靠你每次離開前先講一聲
      pro: 和今天的行為一樣，不用重新適應。
      con: 現存紀錄裡，預答之後這類詢問有 98 次是停下來等你按核准；改記清單只在 11 月 9 日的兩件工作發生過，共 6 條。
    reason: 紀錄裡看得到的 127 次這類詢問你全部按了核准、沒有拒絕過，但想不想在場時被打斷是你的習慣，紀錄看不出來。

## 白話

建議：在 plan 關卡多一個「開始 build，之後都照建議項走」的選項，按下去之後就不再等你；同時把剩下的誤判修掉，並讓它每攔一次就記一行帳。
好比請人代看店：現在的規矩是每次要開收銀機都打電話問你。過去 127 通你全部說「好」；有一通你沒接，店就空等了十個小時，而那次店員只是想「等十秒再看一下」，被誤認成要開外部程式。
所以交代完之後，收不回來的事（推送、刪檔、合併、開程式）改記在一張清單上，你回來一次勾選；其他照建議走。
光修誤判不夠：上次修了四種，之後 40 次這類詢問還是有 31 次是誤判。
要記帳，是因為這次翻了九千多個對話檔才湊出數字，而且有 120 個對話檔早就被清掉、查不到了。
有兩件事要你決定：中途問題要不要也自己選、你在場時要不要照樣問；我先假設都交給它。

## Summary

### 0. 先講沒做到的

- **攔截表沒有寫到指定路徑。** 全表讀者的寫入被 guard 的唯讀 agent 規則拒絕；它要我代為複製，我沒有做（判官不改檔，而且代被拒的 agent 寫入等於繞過那條規則）。全表在：
  `C:\Users\user\AppData\Local\Temp\claude\7dd3b0b6717570b4\d3c73efb-00cc-47de-a80c-7fb2898fa905\tasks\bglll5qyx.output`
  2,378 行、796 KB，四段：Coverage、By hook + rule、By mode、Every intercept by time。我開過確認存在，第 1 到 78 行與讀者回報一致。這是系統暫存檔，請 controller 盡快自己複製到 `F:\ymlab\fankeel\.fankeel\build\ask\1-intercept-ledger-flow-table.md`。
- **context.md 沒寫入。** 我照判官流程跑 `node scripts/context.js add …`，被同一條唯讀規則拒絕（`fankeel: this is a subagent call … read-only agent_type fankeel:fankeel-judge, and this command writes to disk`），沒有重試。要記的九條列在第 8 節。
- **這次判決本身就被攔了 4 次**：三位 transcript 讀者都寫不了 SubagentStart 指定的 scratch 目錄，加上我這一次。hook 文字叫 subagent 把暫存檔放 scratch，guard 卻拒絕唯讀 agent 寫任何地方。

### 1. 盤點涵蓋範圍

| 目錄 | 頂層 .jsonl | 全部 .jsonl | 狀態 |
|---|---|---|---|
| F--ymlab-fankeel | 162 | 4,353 | 全掃 |
| F--ymlab-SBIR-ProjectWorkspace | 92 | 5,429 | 全掃 |
| fankeel 的 7 個 worktree／變體目錄 | 9 | 30 | 全掃 |
| 其他 5 個專案（claude-kit、Quick-IME、Jussay-ASR、pdm、SynologyDriveClientBlacklist） | 4 | 14 | 略過：別的專案 |
| 4,690 個測試目錄（`*Temp*`、`*bench*`、`C--ils-blind-*`） | 4,744 | 4,990 | 略過：測試 |

- 掃了 9,812 檔，讀取錯誤 0；1,325 檔至少有一次攔截；時間範圍 2026-10-11 到 2026-11-11 21:47。
- 去重後 2,292 次攔截（丟掉 72 筆複本）。
- **讀不到的**：fankeel 專案目錄有 128 個 `.desktop-released.json` 釋出標記，其中 120 個已經沒有 transcript。ad5edafe 在讀者掃描時還在，我複核時只剩標記，頂層檔數從 162 變 161。所以「162 個 session」是掃描當下還活著的，不是全部歷史。
- 有紀錄但不算攔截的：gate.js 的 systemMessage 提示 1,194、gate-write 的 invalid-block 提示 158、被取消的 PreToolUse hook 231（結果不明）。
- **mod：無。** `hooks/mod.ts:56-63` 只把某些 ask 標成 `decider:'person'`，自己不發決定；9,812 檔裡帶 decider 欄位的 hook 紀錄是 0。執行期是否載入沒有驗證。

### 2. 依 hook + rule 彙總（修正前後以 332ed2303 的 2026-11-10 08:41 為界）

| hook | rule | 決定 | 次數 | 誤攔 | 誤攔率 | 修正前 次/誤 | 修正後 次/誤 |
|---|---|---|---|---|---|---|---|
| guard | read-only-agent | deny | 1383 | 676 | 49% | 1310/632 | 73/44 |
| guard | preanswer:delete | ask | 63 | 31 | 49% | 40/15 | 23/16 |
| guard | preanswer:launch | ask | 20 | 16 | 80% | 10/8 | 10/8 |
| guard | preanswer:merge | ask | 10 | 8 | 80% | 7/5 | 3/3 |
| guard | preanswer:push | ask | 1 | 1 | 100% | 1/1 | 0/0 |
| guard | preanswer:rules | ask | 4 | 4 | 100% | 0/0 | 4/4 |
| guard | controlled-stage-shell | deny | 82 | 0 | 0% | 72/0 | 10/0 |
| guard | controlled-stage-edit | deny | 63 | 0 | 0% | 59/0 | 4/0 |
| guard | one-await | deny | 64 | 0 | 0% | 31/0 | 33/0 |
| guard | claim | ask+deny | 34 | 0 | 0% | 34/0 | 0/0 |
| guard | stage-agents | deny | 8 | 0 | 0% | 8/0 | 0/0 |
| gate | not-word-for-word | deny | 138 | 0 | 0% | 137/0 | 1/0 |
| gate | report-check | deny | 58 | 0 | 0% | 58/0 | 0/0 |
| gate | plain-unprinted | deny | 57 | 5 | 9% | 2/0 | 55/5 |
| gate | gate19-format | deny | 19 | 0 | 0% | 9/0 | 10/0 |
| gate | no-report | deny | 7 | 0 | 0% | 5/0 | 2/0 |
| gate | unchanged | deny | 6 | 0 | 0% | 6/0 | 0/0 |
| gate | 其他三條（judgement-mismatch、plain-shape、CJK 字元） | deny | 3 | 0 | 0% | 2/0 | 1/0 |
| stop | idle-stage | block | 71 | 71 | 100% | 63/63 | 8/8 |
| stop | judgement-reply | block | 1 | 0 | 0% | 0/0 | 1/0 |
| agent-end | return-cap、bg-shell-running | block | 94 | 0 | 0% | 83/0 | 11/0 |
| budget | children-held、judge-read、return-cap | deny | 53 | 0 | 0% | 24/0 | 29/0 |
| dispatch-gate | inflight | ask | 23 | 0 | 0% | 22/0 | 1/0 |
| relay-cap | relay-cap | deny | 16 | 0 | 0% | 13/0 | 3/0 |
| wrap-up | wrap-up-decision | deny | 14 | 0 | 0% | 14/0 | 0/0 |
| **全部** | | | **2292** | **812** | **35%** | **2010/724** | **282/88** |

讀這張表要知道的三件事：
- **stop idle-stage 的 71 次「誤攔」是推測**（模型被擋後又結束一次就算誤攔）。另一位讀者把修正後的 9 次 Stop 標成真陽性。這一列應視為未分類；扣掉後修正後誤攔是 80。
- **controlled-stage、one-await、claim 和 gate 的多數規則是預設標籤，沒有逐筆看。** 另一位讀者在修正後的 9 次 controlled-stage-shell 裡找到 6 次誤攔，重放找到 81 條裡 23 條。所以 812 是下限。
- **依模式**：away 0 次；預答 351 次（誤攔 107，其中詢問 98 次全核准）；在場 1,941 次（誤攔 705，詢問 29 次全核准）。預答模式下，攔截發生時距離上一句人類輸入的中位數是 5,222 秒，169 次超過 30 分鐘；「在場」那一類也有 695 次超過 30 分鐘。也就是「人在但沒盯著」才是常態。

### 3. 修正後還剩多少誤判（兩位讀者各自算）

| | 全表讀者 | 獨立複算 |
|---|---|---|
| 切點 | 332ed2303 commit 時間 08:41 | 0.194.0 發行 10:14 |
| 修正後攔截 | 282 | 192（另排除 38 次長度／讀取額度拒絕） |
| 誤攔 | 88（扣 Stop 推測後 80） | 77 |
| 硬停詢問 | 40，誤攔 31（78%） | 32，誤攔 26（81%），等待共 16,101 秒、中位約 220 秒、最長 3,290 秒 |
| 唯讀 agent 拒寫 | 73，誤攔 44 | 59，誤攔 40 |
| gate plain 未印 | 55，誤攔 5 | 46，誤攔 4 |

兩邊差在切點與排除項，結論一致：修正後硬停詢問約八成是誤判。修正前是 29/58（五成，和 away-7 當時估的「約半」相符）。

**用今天的 `lib/guard.js` 重放歷史指令**：1,548 條被攔過的不重複指令裡，1,457 條今天仍會被攔，只有 91 條放行。硬停類約 77 條中 54 條是誤判；唯讀類 1,299 條中約 632 條是誤判。

**還在發生的 11 種誤判**（獨立複算讀者列出；我複核了第 2 條）：
1. `rm` 暫存／scratch／`.bak`，前面有 `cd`、`npx` 或路徑走 `$S`、`$TEMP` 變數時仍當 delete（約 39）。
2. `Start-Sleep` 被 launch 的 `start\b` 打中。
3. node／python 程式碼裡把 `start` 當名字。
4. `.exe` 路徑傳給 `ls`。
5. `todo.js` 引號文字裡含反引號時，內文的 merge、delete 字樣被打中。
6. 只是讀到 `profile.json` 名字（`grep "a\|b"`、路徑變數）觸發 rules。
7. 唯讀：`sed -n` 後面同一行有 `-i`（例如 `grep -i`）被當成寫入（約 458）。
8. 唯讀：heredoc、程式碼、grep 樣式裡的 `>` 被當成重導向（約 105）。
9. 唯讀：`tee /dev/stderr`。
10. 受控站：controller 自己的 `commit.js > log` 與 scratch 寫入被拒。
11. gate plain：四行都已印出仍被拒一次（推測是 transcript 尚未寫入磁碟）。

另加第 12 種（本次實測）：唯讀 agent 寫自己 task 的 scratch 目錄、判官跑 `context.js add`，都被拒。

### 4. 預答之後還問了什麼（視窗 2026-11-03 起，46 個頂層檔，14 個有預答）

- 預答後仍等人的提問 55 題（等待 3 秒以上才算；另有 42 題 3 秒內由 hook 代答）。中位 111 秒，合計約 6 小時。
- 分布：build 關卡 14、verify 關卡 8、plan 關卡 4、survey 關卡 3、design 2、audit 2；站內題 build 16（中位 77 秒）、land 5、verify 1。survey／design 那幾題多半是同一 session 的新 task。
- 預答題問在 plan 關卡之前的有 4 個 session（ad5edafe、bba37f1f、f1eafdab、362bd65c），之後的 6 個，design 無 plan 的 3 個。
- gate hook 拒絕 AskUserQuestion 126 次：55 次「使用者沒看過 plain 說明」、35 次「與 json gate 不符」，重試中位 1 次、最多 4 次。
- 對照組（32 個沒預答的 session）：build＋verify＋land 共 141 題，中位 70 秒。
- 這位讀者的限制：每個 session 只取第一次預答，後面的題可能屬於別的 task；用 3 秒規則區分人答與 hook 答。
- 另外，away 的排隊確實發生過：`F:\ymlab\fankeel\.fankeel\build\task-20261108T231815\queued.sh`（1 條）與 `task-20261108T235318\queued.sh`（5 條），都在 11-09 18:00 前後。我看到的三條都像誤判（對 tap 檔 `grep` 被當 merge；在 task 自己的 build 目錄 `sed -i`、`node -e` 被當 delete）。是哪條路徑設了 `leavingAt` 沒查到，`hooks/leave.js` 裡沒有相關字樣。

### 5. 程式與規則現況（讀者回報，括號內是我自己開過的行）

- 硬停清單 push／delete／merge／launch／rules 在 `lib/guard.js:432-440`，只在 task 有預答時才檢查。
- `hooks/guard.js:220-221`（已複核）：`away = Boolean(stop) && Number.isFinite(mine.leavingAt)`，away 才 deny 並排隊，否則 ask 等人。沒有「人在但沒盯著」的狀態。
- `hooks/gate.js:190-211`（已複核）：預答只答單題、且是站關卡（isGate 或 backGate）、且標籤與報告的 json gate 相同並恰好一個 `(Recommended)`。站內題永遠不會被預答。
- `lib/stages.js:642-647`（已複核）：預答是 plan 關卡核可後的另一題，預設選項是「不預答」；643 寫站內題 never pre-answered；647 是 away 規則。
- 換站順序沒有任何程式擋：`scripts/task.js:927` cmdStage 只檢查站名有效與在路線上。
- plain 四行：`hooks/gate.js:331-362` 讀 transcript 尾端 256KB，同一則訊息的文字可能還沒落盤，所以每段文字先拒一次。
- 沒有任何 hook 記錄自己的決定。`lib/timing.js:22-34` 只記耗時（兩天 28,713 行）。deny 的共同出口是 `lib/hook.js:84` refuse()（已複核）；guard 另在 `hooks/guard.js:108、224、288、339` 直接寫 stdout。
- hands 題只在 build（`skills/fankeel-build/SKILL.md:183-194`），沒有 `(Recommended)` 選項。
- 2026-11-10 判決記的洞：verify 的 `Back to Build (Recommended)` 過不了 isGate（`hooks/gate.js:296-300`），是否已修沒有查到。

### 6. 決定頁是否矛盾

- `docs/03-decisions/2026-10-19-no-unattended-gate.md:8`（已複核）：「使用者宣告離開時，gate 仍然要問人」。`lib/stages.js:647` 現在寫的是離開時每個關卡取 Recommended。前半句字面上已不成立；後半句（不加 profile 常備答案）仍成立。
- 11-03 第 12 行引用 10-19 第 29 行的「有具體案例再重議」，第 24 行給出區別：答案是使用者在同一個 task 的 plan 關卡、看過 plan 後親口給的。所以是「靠一個講明的區別才一致」，不是互相矛盾。
- 10-19 頁第 2 行 status 仍是 decision，沒有「被修訂」標記，只有第 30 行一個後續連結。**不論選哪個選項都該補**：哪半句被 11-03、11-05、11-06 改掉，哪半句還在。
- 選本做法要另外改：11-03 第 17 行（預答是另一題）、第 18 行（只限單題站關卡）、第 20 行（站內題不預答，已複核）；11-06 第 8、14、16 行（排隊只限 `leavingAt`，人在場照 ask，已複核）。建議新開一頁（例如 `docs/03-decisions/2026-11-11-plan-handover.md`）寫明：交棒仍是人在 plan 關卡看過 plan 後給的，只限這個 task，報告照寫，profile 常備答案仍拒絕。
- 11-03 第 26 行記的 10-21 事故（controller 代答後開了 Word 119 次）在本做法下反而更安全：launch 類不再是「等人按核准」（127 次全核准），而是直接拒絕並記清單。

### 7. 要改的檔案與完成條件（可失敗的測試）

**第一步：攔截日誌**
- 新檔 `lib/intercepts.js`（仿 `lib/timing.js:22-34`），寫 `.fankeel/build/intercepts/<UTC 日期>.jsonl`。欄位：at、session、agent、stage、hook、rule、decision（deny／ask／block／queued／answered／approved）、digest（前 200 字、單行）、mode。
- 掛點：`lib/hook.js:84`、`hooks/guard.js:108、224、288、339`、`hooks/gate.js` 的 emit（約 221-250）、`hooks/stop.js:96、116`、`hooks/budget.js`（核准後清 stopped 的地方）。
- 測試（新檔 `tests/intercepts.test.js`）：
  - guard 收到會中 delete 的指令後，日誌恰好多一行，hook 是 guard、rule 是 delete、decision 是 ask。
  - 放行的指令不多任何一行。
  - digest 不超過 200 字且沒有換行。
  - 沒有 `.fankeel` 目錄或寫入失敗時，hook 的 stdout 與今天逐位元相同、exit 0。
  - 同一個 tool_use 的 PostToolUse 之後多一行 approved，帶等待毫秒。
- `scripts/sessions.js` 加 `--intercepts`（與 `--waits` 並列）：固定輸入列出固定表格，空輸入印「沒有攔截」。`lib/station.js:866` gateSummary 可加一列當日摘要。

**第二步：誤判**（`lib/guard.js:432-440`、`lib/guard.js:312、407`、`hooks/guard.js:200、259`；測試加在 `tests/guard-false-positives.test.js`，寫法同該檔 10-24 行）
- `Start-Sleep -Seconds 10; Get-CimInstance Win32_Process` 回 null；`Start-Process notepad` 仍回 launch。
- `node -e "const start = 1"` 回 null；`ls "…/tool.exe"` 回 null；直接執行非主控台 `.exe` 仍回 launch。
- `cd build && rm -f "$S/a.tmp"`（S 在 task scratch 下）回 null；`rm -rf src` 仍回 delete。
- `todo.js new` 的引號內文含 merge 與反引號回 null；`git merge --no-ff x` 仍回 merge。
- `grep -n "profile.json\|x" a.md` 回 null；Edit 到 profile.json 仍回 rules。
- 唯讀 agent：`sed -n 1,5p a; grep -i x b`、heredoc 內的 `a > b`、`tee /dev/stderr` 都不算寫入；`sed -i`、`echo x > a.txt` 仍算。
- 唯讀 agent 寫自己 task 的 scratch 目錄放行，別處仍拒。判官跑 `context.js add` 放行（否則把這一步從判官流程拿掉，二選一）。
- 驗收沿用 away-7 的條件：把歷史上被 ask 的約 77 條不重複指令重放，人工標為無害的全部回 null，真該停的全部仍回原類別。
- gate plain（`hooks/gate.js:331-362`，測試加在 `tests/gate-plain.test.js`）：帶四行的 assistant 訊息在 hook 啟動後 200 毫秒才寫入 transcript，第一次問就通過。上線後日誌裡 plain-unprinted 應接近 0（現在修正後 55 次）。

**第三步：plan 關卡交棒**
- `lib/stages.js:642`：拿掉獨立的預答題；plan 關卡（無 plan 時是 design 關卡）選項一改成「Go to Build — 之後全部走 Recommended」，另留一項「Go to Build — 每站照問」。標籤實際出自 `lib/render.js`，要先讀。
- `hooks/resume.js:67` 附近：plan 關卡答選項一時，一次寫入後面每一站的預答與新欄位 `handoverAt`。測試（`tests/gate-preanswer.test.js`）：答選項一後兩者都在；答「每站照問」兩者都沒有；進站文字不再要求問 header 為「預答」的題。
- `hooks/guard.js:220`：`handoverAt` 有值也走 deny 並排隊（第二題選 assumed 時）。測試（`tests/guard-split.test.js:105-106` 旁）：只有 `handoverAt`、沒有 `leavingAt` 時，`git push origin main` 回 deny、reason 以 `fankeel: queued` 開頭、stopped 條目帶 `queued:true`。
- `hooks/inject.js:282-300`：到 land 關卡時也寫 queued.sh，不只等使用者下一句話。測試：stopped 有 2 條 queued、沒有 `leavingAt`、進 land 後 queued.sh 存在且有 2 條註解掉的指令。
- `scripts/task.js:927` cmdStage：目前這站的關卡沒有作答紀錄就拒絕換站。測試（新檔 `tests/task-stage-order.test.js`）：`stage plan` 後直接 `stage build`，exit 非 0、stage 不變；關卡有答案後 exit 0。這就是 gate-29 第 19 行的完成條件。
- `hooks/gate.js:194-196`（第一題選 assumed 時）：交棒後，單題且恰好一個 `(Recommended)` 的站內題由 hook 代答；零個或多個照舊留給人。hands 題（`skills/fankeel-build/SKILL.md:183-194`、`scripts/task.js:829`）加一項「晚點做，記到收工清單 (Recommended)」。測試：交棒＋hands 題回 allow 並帶該標籤，日誌多一行 answered。
- verify 的 `Back to Build (Recommended)` 在交棒後也要被代答，每站最多一次（`hooks/gate.js:209` 的上限）。測試用選項一就是 Back to 的順序。
- 規則頁：`docs/90-agent/reference/` 下寫明固定順序（gate-29 第 15 行）與交棒範圍；`lib/stages.js:643、647` 的文字同步改。

**對兩個使用者問題的建議**（都已放進 ask human，assumed 即建議）
- hands 與站內題：交棒後取 Recommended，親手做的事記清單。依據是預答後 build 站內仍停 16 次。
- 人在但沒盯著：一律排隊。依據是 127 次全核准、0 拒絕，以及攔截發生時超過 30 分鐘沒人輸入的有 864 次。

### 8. 抽查結果與未驗證的地方

- 全表讀者：輸出檔存在，第 1 到 78 行與回報相符。`F--ymlab-SBIR-ProjectWorkspace/0a472fe9-a666-4f38-a90a-c667aae8a23d.jsonl:1281-1282` 確實是 `Start-Sleep -Seconds 10; Get-CimInstance …` 被 launch 規則 ask。`614f0280-8433-4646-8c81-e1c8ad2cf0d6.jsonl:1895-1897` 確實 2026-11-09 00:00:57Z 問、10:00:07Z 才有結果（35,950 秒），指令是 `Stop-Process …; Start-Sleep 2; …`。**但它說「away 佇列從未觸發」不對**：兩個 queued.sh 共 6 條。我用 hook 輸出字樣搜兩個專案也是 0 筆，所以那些事件的 transcript 應該已不在。
- 獨立複算讀者：`0a472fe9…jsonl:1218` 確實是 rules 規則的 ask。它的誤判分類來自自己寫的規則式，沒有逐筆人工看。
- 提問等待讀者：`bba37f1f…jsonl:3296` 是預答題（15:40Z），`:3472` 是 Plan→Build 關卡（16:16Z），預答確實早了 35 分鐘。`614f0280…jsonl:2186-2187` 的 Build→Verify 關卡等了 8,665 秒，相符。**它引用的 ad5edafe 第 733、831 行無法複核**，檔案已消失。
- 程式與文件讀者：`hooks/guard.js:220-221`、`hooks/gate.js:190-211`、`lib/registry.js:860-878`、`lib/stages.js:642-647`、`lib/hook.js:84`、gate-29 第 9-19 行、三張決定頁的引用行，全部相符。
- 未驗證：mod 執行期是否載入；`lib/render.js` 的關卡標籤；11-09 是哪條路徑進入 away；預答後 build／verify 關卡為什麼仍被問（可能是 Back to 的洞、標籤不符或屬於另一個 task）；被取消的 231 次 PreToolUse hook 的結果。

**請 controller 代記到 context.md 的九條**（我被拒寫）：
1. `hooks/guard.js:220`：硬停只有 leavingAt 有值才 deny 並排隊，否則 ask 等人。
2. `hooks/gate.js:194`：預答只答單題的站關卡，站內題與 hands 題不會被預答。
3. `lib/hook.js:84`：refuse() 是 deny 的共同出口；guard 硬停另在 `hooks/guard.js:224` 直接寫 stdout。
4. `lib/stages.js:642`：預答題文字與三個選項；643 寫站內題 never pre-answered；647 是 away 規則。
5. `docs/03-decisions/2026-11-06-away-queue.md:14`：排隊只限 leavingAt，人在場照 ask。
6. `docs/03-decisions/2026-11-03-preanswered-gate.md:20`：站內題不預答、不做機械檢查。
7. `docs/03-decisions/2026-10-19-no-unattended-gate.md:2`：status 仍是 decision，未標被修訂。
8. `docs/90-agent/todo/gate-29.md:19`：完成條件是錯序換站被程式拒絕且有測試、同則訊息印 plain 一次過。
9. `.fankeel/build/ask/1-intercept-ledger-flow-brief.md:41`：攔截全表還在上面那個系統暫存路徑，尚未複製到 ask 目錄。

## 人類的回答

answered: 2026-11-11T14:07:49.532Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你在 plan 關卡選了「開始 build，之後都照建議項走」之後，build 中途冒出來的問題（例如「這一步要你親手操作，現在做還是晚點做」）要不要也由它自己選建議的那一項？ | 中途的問題也自己選建議項；要你親手做的事一律記到收工清單（工作結束時列給你一次勾選的待辦），最後一起做 | 中途的問題也自己選建議項；要你親手做的事一律記到收工清單（工作結束時列給你一次勾選的待辦），最後一起做 | 照 pick: |
| 在 plan 關卡交出去之後，如果你其實還坐在電腦前，遇到收不回來的動作（推送到遠端、刪檔、合併分支、開啟外部程式）要當場跳出來問你，還是照樣記到收工清單、最後一次看？ | 不管你在不在都記到收工清單，收工時一次勾選要執行哪些 | 不管你在不在都記到收工清單，收工時一次勾選要執行哪些 | 照 pick: |
decision: 照 pick:

