---
judged: 2026-11-27T12:10:31.528Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 65eead68-8aa8-4b8f-8079-af9bbf52d9cb
stage: ask
human: yes
sources: youtube.com/watch?v=YFu_EjlTk_w@2026-11-27
---

Related: [2026-11-15-all-code-is-slop-pyramid.md](2026-11-15-all-code-is-slop-pyramid.md), [2026-11-15-all-code-is-slop-rejudge.md](2026-11-15-all-code-is-slop-rejudge.md), [2026-11-25-slop-four-slogans.md](2026-11-25-slop-four-slogans.md), [2026-11-11-agent-token-cost.md](2026-11-11-agent-token-cost.md)

# 「約束下沉」影片：fankeel 還有什麼沒拿、值得拿？

## Question

sources: youtube.com/watch?v=YFu_EjlTk_w@2026-11-27
related: docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md, docs/90-agent/judgements/2026-11-15-all-code-is-slop-rejudge.md, docs/90-agent/judgements/2026-11-25-slop-four-slogans.md, docs/90-agent/judgements/2026-11-11-agent-token-cost.md

# 「約束下沉」影片：fankeel 還有什麼沒拿、值得拿？

## Question

使用者貼了一支影片（可乐AI实验室〈删掉注释！提升Vibe Coding效率，降低token消耗｜十天学会 Vibe Coding 第3期〉），
它是二手解說 Lauren Tan（前 Cursor、現 SpaceX）的工程哲學，並要求「深度分析，看看我們 FANKEEL 可以參考甚麼」。

fankeel 已經判過 Lauren Tan 原演講三次，且判決已落地（見 Background）。這題問的是：
**扣掉已判、已做的，這支影片的五個主張裡還剩哪一個（或零個）值得 fankeel 現在做？做成什麼形狀？**

這是開放題。請先把名詞換成動詞（例：「註釋」→「讓讀者花 token 讀一段程式碼已經說過的話」；「資料夾結構」→「讓 agent 不用讀 prompt 也能猜到該把檔案放哪」；「Lint 牢籠」→「讓違規在交件那一刻由程式退回」），
再從另一個領域借一兩個做法當候選（借的是做法，不是角色扮演），最後收斂成單一 `pick:`。「零個，影片沒新東西」是合法答案，但要說清楚每條主張在 fankeel 哪裡已經有了（path:line）。

## Options（候選，可改寫或另提）

- A. **禁用寫法表擴充成「高危功能」清單**：`.fankeel/suite.json` 的 `bans` 目前只擋 `writeSession(`、`renameSync(` 兩條。影片主張 1（封殺 `useEffect` 這類高危 API）對應的是讓 bans 支援被管理的專案（例：Trovara 的前端），或讓 design/plan 階段產出 bans 條目。
- B. **結構即上下文**：讓 fankeel 對被管理專案檢查/產生目錄命名規約（例：init 或 survey 驗證「每個目錄名說得出它裝什麼」，或 map 的 tree 列自動成為 implementer 的放檔規則），減少 brief 裡的說明文字。
- C. **註釋紀律下沉成檢查**：implementer 已有「只寫程式碼說不出的註解」的規則（`agents/fankeel-implementer.md:87-91`），但那是 prompt 文字、不是程式檢查。候選是把它變成 task 層的一條可失敗的檢查（例：數這次 diff 新增的註解行比例或「重述程式碼」型註解），或刻意不做。
- D. **Lint 牢籠一鍵初始化**：`fankeel-init` 為被管理專案起一份嚴格 lint/型別/bans 的 `suite.json` `task` 層（rejudge 判決已列出 Trovara 的五條檢查，但沒有「init 幫你寫好」這一步）。
- E. **什麼都不做**：影片只是原演講的二手版，前三份判決已涵蓋；把 seen 記錄好即可。

## Background

- 影片內容只有使用者貼的摘要（以下照抄重點），沒有逐字稿；不要假設影片說了摘要以外的話：
  - 核心：約束下沉（02:06）——限制 AI 的權限與上下文，把規範下沉到程式碼結構與工具裡，減少 AI 出錯的空間。
  - 1 封殺高危功能（03:50）：禁止 AI 用 React `useEffect` 等易出 bug 的功能，強制穩定架構。
  - 2 結構即上下文（04:49）：精確的資料夾命名與目錄結構提供隱式上下文，取代冗長提示詞。
  - 3 禁用 99% 註釋（05:20）：刪掉大多數冗餘註釋；註釋耗 token，AI 應從程式邏輯理解。
  - 實戰（09:41-12:04）：用 Skill 一鍵初始化嚴格 Linting 規則（Lint 牢籠），把治理協議固化到程式庫；聲稱因此降低 Grok Bot 與 Cursor 的 token 成本。
- `seen.js find youtube.com/watch?v=YFu_EjlTk_w` 印出：
  ```
  not seen: youtube.com/watch?v=YFu_EjlTk_w
  near: youtube.com/watch?v=O_zcc6Xl12g — 影片 — 2026-11-25
  near: youtube.com/watch?v=ZZ19zhYnDKY — 影片 — 2026-11-13
  ```
  O_zcc6Xl12g 就是 Lauren Tan 原演講〈All code is slop〉。
- 已判、已落地：
  - 2026-11-15 pyramid：只做「任務交件聯鎖」——`suite.json` 的 `task` 層在每任務提交後、派 reviewer 前由程式跑，紅了退回 implementer；跳過檢查註解列到 gate。
  - 2026-11-15 rejudge：定了擋/列的分級；跳過檢查註解分級；第一個試的專案 Trovara 五條檢查。
  - 2026-11-25 slop-four-slogans：只做口號 3，先用在 fankeel 自己——禁用寫法表。已落地：`scripts/ban-check.js`（commit ead75cb5b、174b01f8c），`.fankeel/suite.json` 的 `task` 層跑它，`bans` 兩條。
  - 2026-11-11 agent-token-cost：token 成本的四處改動。
- 已有的註解規則：`agents/fankeel-implementer.md:87-91`（只寫程式碼說不出的；不加註解到沒改的程式碼）、`:100-104`（不准用 disable 註解繞過檢查）。
- 使用者長期方向（memory）：fankeel 長成一整套 suite；判決若結論是「交給外部工具」要提出來。使用者偏好設計先從使用者（誰、user story、規模）出發。

## Paths to read

- `docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md`
- `docs/90-agent/judgements/2026-11-15-all-code-is-slop-rejudge.md`
- `docs/90-agent/judgements/2026-11-25-slop-four-slogans.md`（尤其它為什麼不做口號 1、2、4）
- `docs/90-agent/judgements/2026-11-11-agent-token-cost.md`
- `.fankeel/suite.json`、`F:/ymlab/fankeel-dist/scripts/ban-check.js`（或本 repo 的 `scripts/ban-check.js`）
- `agents/fankeel-implementer.md`（Comments 段與 Before you return 段）
- `skills/fankeel-init/SKILL.md`、`skills/fankeel-survey/SKILL.md`（有沒有目錄結構 / lint 初始化的步驟）
- `skills/fankeel-build/SKILL.md`（task 層怎麼跑）
- `docs/02-architecture/pipeline.md`
- `TODO.md` 或 todo 目錄（用 `node scripts/todo.js list` 或 grep）：有沒有已開的 bans 外推、init lint、註解檢查的 TODO

## What counts as an answer

- 五條主張各一行：fankeel 已有（path:line）/ 部分有（缺什麼）/ 沒有。
- 單一 `pick:`：一個候選（或改寫/新提），寫到能直接開成一個 TODO 的程度——改哪個檔、加什麼、怎樣算做完（一個會失敗的成功條件）。
- 影片的 token 節省主張：fankeel 有沒有數字可以驗（例如 station 的花費記錄），沒有就說沒有，不要估。
- 指出前三份判決「不做」的理由現在是否仍成立；若仍成立，不准因為換了一支影片就翻案。

## Answer shape

七欄，`ask human:` 最後（沒有就寫 `nothing`），然後 `## 白話`（≤600 字），然後 `## Summary`。

## Answer

pick: 只做一件——init 幫被管理專案草擬 `task` 層：`scripts/onboard.js` 從專案 `package.json` 現成的 `lint`、`typecheck`、`check:*` 指令列出候選，scout 併進既有的 `.fankeel/suite.json` 草稿，使用者核可才寫入；不產生任何 lint 規則、不寫禁用表的列；禁用表外推、目錄規約檢查、註解檢查三個候選都不做。
why: 五條主張裡只有「一鍵初始化」fankeel 沒有：scout 的草稿只有 daily｜nightly，來源只認 CI 裡的 test／pytest／e2e（`agents/fankeel-init-scout.md:34-38`、`:71-74`），兩支 onboard.js 對 suite、lint、package.json 零命中。
其餘四條的機制都在，卡在沒人宣告：聯鎖 11-16 落地至今，被管理專案零個有 task 層；Trovara 的 suite.json 只有 clean 與一條 daily，而 typecheck、check:tokens、lint 三條指令早就在它的 `frontend/package.json:9`、`:10`、`:15`。
不算翻案：init 草擬當初是因範圍被留到第一版之後（pyramid `:341`「不是這次必要」、rejudge `:203`「不在第一版」），沒有實質反對理由，第一版已落地且 fankeel 自己的 task 層在跑（`.fankeel/suite.json:8-10`）；但 11-16 的紀錄用字是「放棄了…init 自動草擬清單」（`docs/90-agent/records/2026-11.md:1854`），照實寫出。
全禁註解、寫入當下就擋、取代 linter 三項的拒絕理由都仍成立，維持不做；影片的 token 節省主張在 fankeel 沒有任何數字可驗。
抽查不符三處：todos reader 說 verify-11「Not built」，實際禁用表已落地、該條是等 12-25 檢討；others reader 把 threads-useeffect-taste `:162` 當 pick，真正在 `:69`；map reader 引的 `lib/plantasks.js:537` 是 reviewer 的派工文字，不是 planner 或 implementer 的。
would flip if: `docs/03-decisions/2026-11-16-task-check.md` 寫明 init 草擬是永久不做並附實質理由（reader 只開了 `:8`、`:18`、`:19`）→ pick 改成「零個新功能，只記 seen」。
Trovara 開了 task 層後頭幾個任務出現 rejudge `:81-82` 說的誤擋 → 先修分級，草擬功能延後。
unread: brief 點名的路徑都由 reader 開過，我自己只抽查行段。`docs/02-architecture/pipeline.md` 只由 reader grep、沒有通讀；`docs/90-agent/reference/plain-language.md` 沒讀；影片本身沒看，內容只取 brief 的摘要；`seen.js find` 沒有重跑（brief 已附輸出）。
delegated: `docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md`（sonnet）；`…/2026-11-15-all-code-is-slop-rejudge.md`（sonnet）；`…/2026-11-25-slop-four-slogans.md`（opus）；`…/2026-11-11-agent-token-cost.md`（sonnet）；`.fankeel/suite.json`、`scripts/ban-check.js`、`tests/ban-check.test.js`、`tests/ban-task-layer.test.js`、dist 的 `scripts/ban-check.js`（sonnet）；`agents/fankeel-implementer.md`、`agents/fankeel-reviewer.md`、`lib/lenses.js`、`scripts/lenses.js`（sonnet）；`skills/fankeel-init/SKILL.md`、`agents/fankeel-init-scout.md`（sonnet）；`skills/fankeel-survey/SKILL.md`、`lib/map.js`、`.fankeel/map.md`、`lib/render.js`、`lib/plantasks.js`、`scripts/docs-check.js`、`.fankeel/docs.json`（sonnet）；`skills/fankeel-build/SKILL.md`、`scripts/suite.js`、`docs/02-architecture/pipeline.md`（sonnet）；`docs/90-agent/todo/*.md` 與 `todo.js list`（sonnet）；`lib/usage.js`、`lib/session-cost.js`、`lib/detail.js`、`lib/hookusage.js`、reports 的 grep（sonnet）；Trovara 的 `.fankeel/suite.json`、`frontend/package.json`、`frontend/eslint.config.js`、`frontend/tsconfig.app.json`（sonnet）；judgements 的 grep、`2026-11-26-threads-useeffect-taste.md`、`docs/03-decisions/2026-11-16-task-check.md`、`2026-11-26-spec-kit.md`（sonnet）；冷讀（sonnet）。
checklist:
  1. pyramid 判了什麼、不做什麼 — answered
  2. rejudge 的分級、Trovara 五條、init 草擬是否被拒 — answered
  3. four-slogans 為什麼不做口號 1、2、4，禁用表外推的條件 — answered
  4. token-cost 的四處改動與實測數字 — answered
  5. suite.json 與 ban-check 現況、能不能對別的專案跑 — answered
  6. 註解規則是不是只有文字 — answered
  7. init 有沒有寫 task 層／lint／目錄職責的步驟 — answered
  8. survey 與 map 怎麼把結構交給 agent — answered（一處引文歸屬不對，結論不變）
  9. build 怎麼跑 task 層、沒宣告時怎樣 — answered
  10. pipeline.md — 部分：併給 build reader，只 grep；找不到「hook 限制 agent 工具」的專段，只有 `:400-403`、`:808`
  11. 已開的 TODO — answered（verify-11 的狀態由抽查更正）
  12. 有沒有能驗 token 主張的數字 — answered：沒有
  13. Trovara 的試跑有沒有落地 — answered：沒有
  14. 其他同題判決、context.md、seen — answered（seen 沒重跑）
  cold read: 重寫一次（冷讀者三個選項都複述正確，但看不懂「這支影片」指什麼；題目開頭補了影片脈絡，第三個選項的結果改寫）
  context.md: 新增三條事實
ask human:
  - q: 你貼的「約束下沉」影片裡，fankeel 還沒有的只剩「一鍵把檢查接進專案」這一招。Trovara 從 11-15 起就排了要開「每任務檢查」（每個任務寫完交出去時，程式自動跑 lint 這類挑寫法毛病的檢查，沒過就退回重修），到今天還沒開。這份檢查清單你想怎麼產生？
    option: 讓 fankeel 在專案設定精靈（init，第一次把專案接上 fankeel 時跑的那個步驟，可以重跑）裡，從專案現成的 lint 與型別檢查指令草擬好清單，我看過按同意才寫入 (assumed)
      pro: 你在 Trovara 重跑一次設定精靈就會看到一份列好的清單，按同意後下一個任務就開始被檢查；以後接新專案也一樣。
      con: 要先等這個草擬功能做完，Trovara 才會開始被檢查；草擬出的清單可能多列或少列，你得自己看一眼。
    option: 我自己手寫那幾行，先在 Trovara 跑幾個任務看會不會亂擋，之後再說要不要做草擬功能 → pick 變成「fankeel 這次不加新功能；先完成 Trovara 的手寫清單試跑，草擬功能記成後續待辦」
      pro: 今天就能開始，而且先知道擋得準不準，再決定要不要推廣到其他專案。
      con: 這件事已經排了十二天沒動；之後每接一個新專案都要再手寫一次。
    option: Trovara 現在先不動，因為它在等別的事 → pick 變成「你貼的這支影片，fankeel 這次不照著加任何新功能，只把影片記成看過」
      pro: 不會有任何新東西打擾你現在的工作。
      con: fankeel 管的專案仍然沒有一個會在交件時自動跑檢查，寫法問題還是要到最後才發現。
    reason: 這是你對 Trovara 這個專案的安排與偏好；檔案裡只看得到「清單還沒寫」，看不到你為什麼還沒寫，也看不到你想用哪種方式寫。

## 白話
這支影片只有一招值得 fankeel 現在拿：接專案時，把專案本來就有的檢查指令自動列成一張「每個任務交件前必跑」的清單，你看過按同意就生效。
好比新房子的煙霧警報器：fankeel 在 11-16 就把線路拉好了，但電池要屋主自己去買來裝，結果到今天 Trovara 一顆都沒裝，警報從來沒響過。影片示範的「一鍵初始化」，就是交屋時把電池一起裝好。
影片另外三招：「禁掉容易寫錯的寫法」fankeel 已有一張禁用表在跑；「用資料夾名稱帶路」fankeel 是直接在計畫裡點名每個檔放哪，比猜更準；「刪掉九成九的註解」前幾份判決都不採用，理由沒變，這次不翻案。
影片說刪註解能省 token（AI 讀寫文字的計費單位），fankeel 手上沒有任何數字能驗這句話，所以不拿來當理由。
要先講明：哪些寫法該禁（例如 React 的 useEffect）仍然交給專案自己那套挑毛病工具（lint）決定，fankeel 這次只負責讓它每個任務都真的被跑到。
下面有一題要你選：這張清單要 fankeel 幫你草擬，還是你想先自己手寫試跑。

## Summary

以下相對路徑的根是 `F:/ymlab/fankeel`；Trovara 的根是 `F:/ymlab/SBIR/ProjectWorkspace/Trovara`。標「reader」的行號是 reader 轉述、我沒有自己開；其餘我抽查過。

### 1. 名詞換成動詞

- 「約束下沉」→ 讓違規在動作當下由程式退回，不靠模型記得一句提示詞。
- 「封殺高危功能」→ 讓「這個寫法只准在這幾個檔用」在交件那一刻被程式擋下。
- 「結構即上下文」→ 讓 agent 不讀提示詞也知道檔案該放哪。
- 「禁用 99% 註釋」→ 不讓讀的人花 token 讀程式碼已經說過的話。
- 「Lint 牢籠一鍵初始化」→ 讓專案接上的那一刻就有交件檢查，不靠人記得去寫設定。

最後一條換成動詞後，問題不在「lint 規則夠不夠嚴」，而在「誰負責把檢查接上」。這正是 fankeel 的缺口。

### 2. 五條主張，fankeel 各在哪裡

| 主張 | 狀態 | 依據 |
|---|---|---|
| 核心：約束下沉 | fankeel 自己的流程已有；被管理專案的程式碼規則是機制有、沒人用 | 各 agent 的工具清單直接拿掉 Edit／Write（`agents/fankeel-reader.md:3`，reader）；task 檢查在 reviewer 之前跑、紅了退回同一個 implementer（`skills/fankeel-build/SKILL.md:451`、`:459-460`，reader）；跳過檢查的註解由程式分級（`lib/lenses.js:104-118`，reader）。缺口：63 條注入規則裡 hook 強制 7、script 強制 4、跑了才查 12、只有文字 40（`docs/90-agent/todo/verify-11.md:18`）。我這次整檔 Read 結果檔就被 hook 退回，是同一種東西。 |
| 1 封殺高危功能 | 部分：機制已有且任何專案能用，缺的是專案自己的列 | 禁用表四欄、兩列（`.fankeel/suite.json:11-24`）；`ban-check.js` 用 `--root` 或 cwd 讀該專案自己的 suite.json、認 js／jsx／ts／tsx／py、每列可設只准哪些路徑（`scripts/ban-check.js:106`、`:31`、`:25`、`:74`，reader）；retro 可以提一列（`agents/fankeel-retro.md:62-63`，reader）。逐行比對得到的寫法（例如 `useEffect(` 只准在框架目錄）今天就能寫成一列，這是我從欄位形狀推的，沒有實跑。要看語法樹的規則仍交專案的 linter（`docs/90-agent/judgements/2026-11-25-slop-four-slogans.md:360`）。Trovara 沒有 bans。沒有任何給使用者的頁教怎麼加列（reader：skills／、README 零命中）。 |
| 2 結構即上下文 | 部分，而且走的是更硬的路 | 計畫的 Files 區塊點名路徑，沒點名的檔回 blocked（`agents/fankeel-implementer.md:21`，reader）；init 第 6 步逐列核可每個目錄一句職責（`skills/fankeel-init/SKILL.md:191-195`，reader；`agents/fankeel-init-scout.md:32`、`:66`）；map.md 帶 50 列目錄職責，SubagentStart 的提示點名它（`lib/render.js:1020`，reader）；文件頁有分桶檢查（`scripts/docs-check.js:465`，reader）。缺：沒有檢查拿程式碼檔去比對目錄職責；import 邊界沒有執行者，交專案 linter（pyramid `:271`、rejudge `:127`，reader）。沒有痛點紀錄。 |
| 3 禁用 99% 註釋 | 規則已有（文字）加 reviewer 逐行讀；數量沒有程式檢查；全禁已拒 | 「只寫程式碼說不出的；不重述；不加到沒改的程式碼」（`agents/fankeel-implementer.md:89-91`）；reviewer 讀 diff 新增或改動的每一行註解，找 stale 與 unwritten，沒有「重述程式碼」這一類（`agents/fankeel-reviewer.md:294`、`:301-302`，reader）；程式只管跳過檢查的註解（`lib/lenses.js:136`，reader）。 |
| 實戰：一鍵初始化 | 沒有 | scout 只讀 CI workflow 裡名為 test、pytest、e2e 的 `run:` 行（`agents/fankeel-init-scout.md:34-38`），草稿形狀只有 `{ "daily", "nightly" }`（`:71-74`）；init 第 1 步核可才寫（`skills/fankeel-init/SKILL.md:76-77`）；`scripts/onboard.js` 與 `lib/onboard.js` 對 suite、lint、typecheck、package.json 零命中（我 grep 的）。 |

### 3. 影片的 token 節省主張

沒有數字可驗，不估。

- fankeel 記的是每次請求、每個 model 的 input／output／cache 讀寫（`lib/usage.js:31-36`，reader），鍵是 requestId，不連到哪一次 Read。
- 每次工具回傳只記字數，不是 token（`lib/detail.js:317`）。
- `docs/90-agent/reports` 沒有任何報告量過「讀原始碼佔輸入的比例」或「註解與 token」（reader grep 零行）。
- 11-11 判決的數字是 subagent 花費的組成（共 $549：cache 寫入 43%、輸出 33%、cache 讀取 24%，`:89`，reader），跟註解無關。它的 `:248`「89% 是自己的 Read／Bash 結果」是圖上一個節點的標籤，講的是單一種 agent，我不拿來用。
- 手上唯一相關的實測是註解行佔比：lib 與 scripts 共 28,375 行、註解 5,739 行、20.2%（four-slogans `:163`，reader）；這次 reader 重數是 249 檔 68,539 行、14,966 行、21.84%。兩個數字的檔案範圍不同，我沒有對帳。這是行數，不是 token，更不是成本。
- 影片說的 Grok Bot 與 Cursor 成本下降，在 fankeel 無從驗。

### 4. 前判「不做」的理由現在還成不成立

- **全禁註解**：理由是「與本 repo 註解寫為什麼的慣例相反」，11-13 判定後 pyramid `:272`、rejudge `:129`、four-slogans `:228`、verify-11 `:29` 都維持。`agents/fankeel-implementer.md:89` 今天仍是這條慣例。影片唯一的新論點是 token，而 token 沒有數字。仍成立，不翻。
- **寫入當下就擋**：理由是「等於用 regex 重寫一個較差的 linter，而且 guard 出錯就放行」（pyramid `:150`，reader），11-16 已放棄（`docs/90-agent/records/2026-11.md:1854`），four-slogans `:334` 維持。交件時擋已在跑。仍成立。
- **不取代 linter**：要看語法樹的規則交專案自己的 linter（four-slogans `:337`、`:360`）；11-26 的 threads-useeffect-taste `:73` 也判「React 專屬寫法歸 lint」，它的 `:75` 寫「帶的專案有 React 且宣告了 lint 或 task 層 → 把三條 lint 規則加進那個專案，仍不進 fankeel 核心」。仍成立。依長期方向點明：這仍是一個「交給外部工具」的判定。這次的 pick 把「確保它每個任務都被跑」收進 fankeel，「規則內容」仍留在外面。
- **不替 Trovara 寫列**（four-slogans `:336`）：仍成立。pick 只草擬，核可才寫。
- **task 層不跑測試**（rejudge `:237`，reader；`records/2026-11.md:1854`）：仍成立。候選排除 test 與 build。
- **init 自動草擬**：pyramid `:341` 寫「init scout 之後可以從 package.json 草擬，不是這次必要」，rejudge `:203` 寫「不在第一版」，`records/2026-11.md:1854` 把它列在「放棄了」那一串。理由是範圍，不是實質反對。同一串裡的「retro 出口改道」九天後已被 four-slogans `:330` 以窄版取回，「寫入當下就擋」則因有實質理由一直維持。第一版 11-16 落地，fankeel 自己的 task 層已在跑。條件已過，這次取它不是因為換了影片。
- **禁用表 30 天檢討**（four-slogans `:346`；verify-11 `:5-8`，blocked，12-25）：照舊，不受這次影響。現在兩列，三列的門檻還沒到。
- 口號 2（七成 token 驗證）與口號 4（TLA／Lean）：這支影片沒碰。

### 5. 為什麼是這一個

決定性的事實有三個。

1. 聯鎖 11-16 落地（`docs/90-agent/todo/verify-11.md:15`），到今天 12 天，被管理專案零個宣告 task 層。沒宣告時 `suite.js` 只印 `task-check: no task tier` 就以 0 結束（`scripts/suite.js:497`），build 照常派 reviewer（`skills/fankeel-build/SKILL.md:458-459`，reader），沒有任何提醒。
2. Trovara 的 `.fankeel/suite.json` 整份只有 `clean: false` 與一條 daily vitest（`:1-6`）。rejudge 在 11-15 就把五條檢查逐字寫好了（`:207-219`，reader），其中三條的指令就在 `frontend/package.json:9`（typecheck）、`:10`（check:tokens）、`:15`（lint）。
3. 這件事是 11-16 那個任務留下的唯一一條「使用者親手做」：`h1. task-check group F (Trovara suite.json task tier, success condition 7 (a) live acceptance) — Dispatch: user`（`docs/90-agent/records/2026-11.md:1857`），同一筆紀錄寫明條件 7 沒驗過（`:1855`）。

也就是說，影片四招的地基（有一個被管理專案真的在交件時跑檢查）一直沒打。three 份前判的 would flip 都指向同一個前提：four-slogans `:118`、threads-useeffect-taste `:75`、rejudge `:81-82`。

借的做法兩個（借做法，不是角色扮演）：

- **退休金自動加入**：要員工自己填表才參加時參加率低，改成預設加入、不要的才退出，參加率就上去。借的是「把要自己動手才有，改成預設列好、不要的才劃掉」。對應：清單由程式草擬，使用者只按同意。
- **交屋的機電驗收**：消防設備不是住戶入住後自己接，而是交屋清單的一項，沒測過不交屋。借的是「把它變成接專案那一步的固定一列」。對應：onboarding 的草稿多一種 task 列。

其他候選為什麼不取：

- **禁用表擴成高危清單**：流程已判定——表任何專案能用（four-slogans `:328`）、第三列起由設計階段從歷史找且每列要有事故依據（`:329`）、retro 可提列（`:330`）。再多做就是替專案寫沒有事故依據的列，違反 `:329`。
- **結構即上下文**：fankeel 用 Files 區塊點名，比「猜」硬；沒有痛點紀錄；邊界檢查已判給專案 linter。
- **註解檢查**：比例是 regex 級指標，判不出「重述」；該判斷已由 reviewer 逐行讀。唯一小缺口是 reviewer 沒有「重述程式碼」這一類發現，但那是文字規則，也沒有證據它造成成本。刻意不做。
- **什麼都不做**：使用者在 ask human 選第三個選項時就是這個。

### 6. 可以直接開成 TODO 的形狀

標題：init 草擬 task 層｜接專案時把現成的 lint 與型別檢查列成每任務檢查

使用者與規模：就是你，在把專案接上 fankeel 或重跑 init 時；今天有 lint 的被管理專案是 Trovara 一個，之後每接一個都用到。

改哪裡：

1. `lib/onboard.js` 與 `scripts/onboard.js`：讀 `<root>/package.json` 與下一層 `<root>/*/package.json` 的 `scripts`，名稱等於 `lint`、`typecheck` 或以 `check:` 開頭的，各印一行 `suite task <dir> — npm run <name> — <path:line>`。名稱是 test、build 或含 format、fix 的不列。專案已有非空 `task` 時不印。
2. `agents/fankeel-init-scout.md:71-74`：drafts 多一種 `suite task …`，照抄 onboard.js 的行（同 `:57-58` 對 docs.json、tree 的做法）；草稿形狀多 `"task": [...]`。
3. `skills/fankeel-init/SKILL.md:76-77`：有 task 草稿時用一句話說核可後會怎樣；`.fankeel/suite.json` 已存在時只併入 `task` 一鍵，其他鍵不動。
4. 使用者文件補一段（rejudge `:199` 指 `docs/01-guide/development.md:40-47` 是 suite 的段落，我沒開）。

不做：不產生或修改 eslint、tsconfig、ruff 的設定；不寫 bans 列。Python 那兩條（`uv run --extra dev ruff check src`、`uv run --extra dev mypy src`）的指令形狀無法從設定檔確定，第一版要不要列成「找到設定、指令請填」由設計階段定。

成功條件（都能失敗）：

1. 暫存專案：`frontend/package.json` 有 lint、typecheck、check:tokens、test、build，`.fankeel/suite.json` 只有 daily → onboard.js 剛好印三行 `suite task frontend — …`，沒有 test 與 build。今天印零行，所以這條現在是紅的。
2. 同一專案核可寫入後，`suite.js --task-baseline` 不再印 `task-check: no task tier`，原有的 daily 一字不變。
3. 已有非空 task 的專案（fankeel 自己）印零行候選。
4. 真實驗收：在 Trovara 重跑 init，草稿含 `npm run lint`、`npm run typecheck`、`npm run check:tokens`；核可後 Trovara 下一個 build 任務的紀錄有 task 檢查判定。這同時補上 11-16 沒驗過的條件 7。

### 7. 抽查

每個 reader 我各開一處，結果：

- pyramid `:341`、rejudge `:203`、four-slogans `:111-118` 與 `:326-360`、`.fankeel/suite.json:1-25`、implementer `:87-91`、init-scout `:30-75`、init SKILL `:72-79`、`scripts/suite.js:497`、`lib/detail.js:317`、Trovara 的 suite.json 與 `frontend/package.json:5-20`：都與 reader 說的一致。
- todos reader 說 verify-11 的禁用表「Not built」。不對：`verify-11.md:5-8` 是 blocked、group「禁用寫法表 30 天檢討」、timing 12-25；表與腳本已在 `.fankeel/suite.json:8-24`。
- others reader 把 `2026-11-26-threads-useeffect-taste.md:162`（製造業防呆那句）標成 pick。真正的 pick 在 `:69`，跟這題有關的是 `:73` 與 `:75`。
- map reader 用 `lib/plantasks.js:537` 的 `THE MAP:` 說明地圖怎麼到 planner 或 implementer。那一段是 reviewer 的派工文字（`:536` THE BRIEF、`:538` THE IMPLEMENTER RETURNED）。「只點名、不貼內容」的結論不變。
- token-cost reader 引的 `:248` 是圖的節點標籤，見第 3 節。

### 8. brief 的 related: 之外的同題頁

brief 的 `related:` 列了四頁。reader 另外找到三頁同題的：`docs/90-agent/judgements/2026-11-26-threads-useeffect-taste.md`（React 寫法歸 lint，直接對應影片的 useEffect 例子）、`docs/03-decisions/2026-11-16-task-check.md`（task 層的決定頁）、`docs/90-agent/judgements/2026-11-26-spec-kit.md`（`:236` 提到 ban-check）。brief 帶有 `related:` 行，所以照規則這次不記漏列行；但第一頁對這題是直接相關的，值得讓出題的那一端知道。reader 的 grep 另外命中約一百頁只是順帶提到關鍵字，沒有逐頁開。

### 9. 沒查到或沒查的

- `scripts/onboard.js` 的參數與它怎麼走目錄，我只 grep、沒讀；TODO 第 1 點的落點要設計階段確認。
- init 對已經有 suite.json 的專案重跑時，會不會再顯示 suite 草稿，沒查。
- verify 的「Always run: build, test and lint」只讀專案根目錄的 `./package.json`（`skills/fankeel-verify/SKILL.md:75-81`）。Trovara 的 lint 在 `frontend/` 底下，verify 找不找得到沒查。若找不到，Trovara 的 lint 今天在 fankeel 底下完全沒被跑，這會讓 pick 更有理由，但這是未驗證的。
- Trovara 的 git status、後端 lint 設定沒查。
- 兩次註解行數的檔案範圍沒對帳。
- 第一次寫 workflow 時，指令在約八千字處被截斷而失敗兩次（沒有寫出任何東西）；改短提示後成功，代價是 pipeline.md 併給 build reader、seen.js 沒重跑。

### 相關檔案（絕對路徑）

- F:/ymlab/fankeel/agents/fankeel-init-scout.md
- F:/ymlab/fankeel/skills/fankeel-init/SKILL.md
- F:/ymlab/fankeel/scripts/onboard.js
- F:/ymlab/fankeel/lib/onboard.js
- F:/ymlab/fankeel/scripts/suite.js
- F:/ymlab/fankeel/.fankeel/suite.json
- F:/ymlab/fankeel/docs/90-agent/records/2026-11.md
- F:/ymlab/fankeel/docs/90-agent/todo/verify-11.md
- F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-26-threads-useeffect-taste.md
- F:/ymlab/SBIR/ProjectWorkspace/Trovara/.fankeel/suite.json
- F:/ymlab/SBIR/ProjectWorkspace/Trovara/frontend/package.json
- F:/ymlab/fankeel/.fankeel/build/task-20261127T114818/context.md
- F:/ymlab/fankeel/.fankeel/build/ask/125-constraint-sink-video-workflow-result.txt

## 人類的回答

answered: 2026-11-27T12:11:19.721Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你貼的「約束下沉」影片裡，fankeel 還沒有的只剩「一鍵把檢查接進專案」這一招。Trovara 從 11-15 起就排了要開「每任務檢查」（每個任務寫完交出去時，程式自動跑 lint 這類挑寫法毛病的檢查，沒過就退回重修），到今天還沒開。這份檢查清單你想怎麼產生？ | 讓 fankeel 在專案設定精靈（init，第一次把專案接上 fankeel 時跑的那個步驟，可以重跑）裡，從專案現成的 lint 與型別檢查指令草擬好清單，我看過按同意才寫入 | 讓 fankeel 在專案設定精靈（init，第一次把專案接上 fankeel 時跑的那個步驟，可以重跑）裡，從專案現成的 lint 與型別檢查指令草擬好清單，我看過按同意才寫入 | 照 pick: |
decision: 照 pick:

